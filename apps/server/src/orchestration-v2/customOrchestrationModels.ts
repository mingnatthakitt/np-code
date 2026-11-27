import type { ModelSelection, ProjectId, ServerSettings } from "@t3tools/contracts";
import {
  customOrchestrationModelProblem,
  type CustomOrchestrationModelProblem,
} from "@t3tools/shared/customOrchestration";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";

import type * as ProviderRegistry from "../provider/ProviderRegistry.ts";
import type * as ModelFailures from "./ModelFailures.ts";

export type CustomOrchestrationProblem =
  | CustomOrchestrationModelProblem
  | ModelFailures.ModelFailing;

export type CustomOrchestrationAvailability = (
  selection: ModelSelection,
) => CustomOrchestrationProblem | null;

/**
 * Judges configured models by live provider state and their recent failed runs. Without a registry
 * or a failure count, that part rules nothing out.
 */
export const customOrchestrationAvailability = Effect.fn("customOrchestration.availability")(
  function* (
    registry: Option.Option<ProviderRegistry.ProviderRegistry["Service"]>,
    failures: Option.Option<ModelFailures.ModelFailures["Service"]>,
    settings: ServerSettings,
    projectId: ProjectId | null,
  ): Effect.fn.Return<CustomOrchestrationAvailability> {
    const failing = Option.isSome(failures) ? yield* failures.value.current : () => null;
    if (Option.isNone(registry)) return failing;
    const providers = yield* registry.value.getProviders;
    const now = yield* Clock.currentTimeMillis;
    return (selection) =>
      customOrchestrationModelProblem(selection, { providers, now, settings, projectId }) ??
      failing(selection);
  },
);

/** What a turn on `running` needs to write its Custom Orchestration prompt. */
export const customOrchestrationTurn = Effect.fn("customOrchestration.turn")(function* (
  registry: Option.Option<ProviderRegistry.ProviderRegistry["Service"]>,
  failures: Option.Option<ModelFailures.ModelFailures["Service"]>,
  settings: ServerSettings,
  projectId: ProjectId,
  running: ModelSelection,
) {
  const problemOf = yield* customOrchestrationAvailability(registry, failures, settings, projectId);
  return { settings: settings.customOrchestration, turn: { running, problemOf } };
});

export function describeCustomOrchestrationProblem(problem: CustomOrchestrationProblem): string {
  switch (problem.kind) {
    case "provider":
      return "its provider is unavailable";
    case "model":
      return "its provider does not offer it";
    case "limit":
      return problem.resetsAt === null
        ? "it is at its usage limit"
        : `it is at its usage limit until ${problem.resetsAt}`;
    case "failing":
      return `its last ${problem.failures} runs failed`;
  }
}
