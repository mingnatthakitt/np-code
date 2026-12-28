import { assert, describe, it } from "@effect/vitest";
import { type ModelSelection } from "@t3tools/contracts/modelSelection";
import { type OrchestrationV2Run } from "@t3tools/contracts/orchestrationV2";
import { ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as TestClock from "effect/testing/TestClock";

import * as ModelFailures from "./ModelFailures.ts";

const gemini: ModelSelection = {
  instanceId: ProviderInstanceId.make("antigravity"),
  model: "gemini-neon",
};

/** A run that finished `minute` minutes in; the tracker reads nothing else of it. */
const run = (
  status: OrchestrationV2Run["status"],
  minute: number,
  overrides: Partial<OrchestrationV2Run> = {},
) =>
  ({
    modelSelection: gemini,
    status,
    startedAt: DateTime.makeUnsafe(0),
    completedAt: DateTime.makeUnsafe(minute * 60_000),
    ...overrides,
  }) as OrchestrationV2Run;

const failingAfter = Effect.fn(function* (runs: ReadonlyArray<OrchestrationV2Run>) {
  const failures = yield* ModelFailures.make;
  yield* Effect.forEach(runs, failures.record, { discard: true });
  return (yield* failures.current)(gemini);
});

const threeFailures = [run("failed", 0), run("failed", 1), run("failed", 2)];

describe("ModelFailures", () => {
  it.effect("skips a model from its fourth failure in a row", () =>
    Effect.gen(function* () {
      assert.isNull(yield* failingAfter(threeFailures));
      assert.deepEqual(yield* failingAfter([...threeFailures, run("failed", 3)]), {
        kind: "failing",
        failures: 4,
      });
    }),
  );

  it.effect("counts a run once however often it is written again", () =>
    Effect.gen(function* () {
      assert.isNull(yield* failingAfter([...threeFailures, run("failed", 2)]));
    }),
  );

  it.effect("starts over after a successful run", () =>
    Effect.gen(function* () {
      assert.isNull(yield* failingAfter([...threeFailures, run("completed", 3), run("failed", 4)]));
    }),
  );

  it.effect("ignores stopped runs and workspaces that could not be prepared", () =>
    Effect.gen(function* () {
      assert.isNull(
        yield* failingAfter([
          ...threeFailures,
          run("interrupted", 3),
          run("cancelled", 4),
          run("failed", 5, {
            startedAt: null,
            workspacePreparation: {} as OrchestrationV2Run["workspacePreparation"],
          }),
        ]),
      );
    }),
  );

  it.effect("keeps models apart", () =>
    Effect.gen(function* () {
      const other = { ...gemini, model: "gemini-hydrogen" };
      assert.isNull(
        yield* failingAfter([...threeFailures, run("failed", 3, { modelSelection: other })]),
      );
    }),
  );

  it.effect(
    "tries a skipped model again after the cool-off, and skips it on one more failure",
    () =>
      Effect.gen(function* () {
        const failures = yield* ModelFailures.make;
        yield* Effect.forEach([...threeFailures, run("failed", 3)], failures.record);
        yield* TestClock.adjust("62 minutes");
        assert.isNotNull((yield* failures.current)(gemini));
        yield* TestClock.adjust("1 minute");
        assert.isNull((yield* failures.current)(gemini));

        yield* failures.record(run("failed", 63));
        assert.equal((yield* failures.current)(gemini)?.failures, 5);
      }),
  );
});
