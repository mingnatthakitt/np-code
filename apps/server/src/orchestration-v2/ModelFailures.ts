import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { OrchestrationV2Run } from "@t3tools/contracts/orchestrationV2";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Stream from "effect/Stream";

import { forkParked } from "../serverActivation.ts";
import * as EventSink from "./EventSink.ts";

/** Custom Orchestration skips a model once it has failed more than this many runs in a row. */
export const MAX_MODEL_FAILURES = 3;
/** A skipped model cannot succeed and clear itself, so it gets another try after this long. */
const MODEL_FAILURE_COOL_OFF = Duration.hours(1);

export interface ModelFailing {
  readonly kind: "failing";
  readonly failures: number;
}

const key = (selection: ModelSelection) => `${selection.instanceId}\u0000${selection.model}`;

/** Failed runs in a row per model, kept in memory: a server restart starts every model afresh. */
export class ModelFailures extends Context.Service<
  ModelFailures,
  {
    /** Counts a finished run for its model; any other run state is ignored. */
    readonly record: (run: OrchestrationV2Run) => Effect.Effect<void>;
    /** Judges which models are being skipped as of now. */
    readonly current: Effect.Effect<(selection: ModelSelection) => ModelFailing | null>;
  }
>()("t3/orchestration-v2/ModelFailures") {}

export const make = Effect.gen(function* () {
  const state = yield* Ref.make(
    new Map<string, { readonly failures: number; readonly finishedAt: number }>(),
  );

  const record: ModelFailures["Service"]["record"] = (run) => {
    const { completedAt, status } = run;
    if (completedAt === null || (status !== "completed" && status !== "failed")) {
      return Effect.void;
    }
    // A workspace that could not be prepared says nothing about the model.
    if (status === "failed" && run.startedAt === null && run.workspacePreparation !== undefined) {
      return Effect.void;
    }
    const finishedAt = DateTime.toEpochMillis(completedAt);
    return Ref.update(state, (models) => {
      const previous = models.get(key(run.modelSelection));
      // A finished run is written again for later bookkeeping, which must not count twice.
      if (previous !== undefined && finishedAt <= previous.finishedAt) return models;
      return new Map(models).set(key(run.modelSelection), {
        failures: status === "failed" ? (previous?.failures ?? 0) + 1 : 0,
        finishedAt,
      });
    });
  };

  const current: ModelFailures["Service"]["current"] = Effect.gen(function* () {
    const models = yield* Ref.get(state);
    const now = yield* Clock.currentTimeMillis;
    return (selection) => {
      const model = models.get(key(selection));
      return model !== undefined &&
        model.failures > MAX_MODEL_FAILURES &&
        now < model.finishedAt + Duration.toMillis(MODEL_FAILURE_COOL_OFF)
        ? { kind: "failing", failures: model.failures }
        : null;
    };
  });

  return ModelFailures.of({ record, current });
});

export const layer = Layer.effect(
  ModelFailures,
  Effect.gen(function* () {
    const events = yield* EventSink.EventSinkV2;
    const failures = yield* make;
    yield* forkParked(
      events.latestSequence().pipe(
        Effect.flatMap((afterSequence) =>
          Stream.runForEach(
            events.stream({ afterSequence, eventType: "run.updated" }),
            ({ event }) =>
              event.type === "run.updated" ? failures.record(event.payload) : Effect.void,
          ),
        ),
        Effect.tapCause((cause) =>
          Effect.logWarning("orchestration-v2.model-failures.stopped", { cause }),
        ),
      ),
    );
    return failures;
  }),
);
