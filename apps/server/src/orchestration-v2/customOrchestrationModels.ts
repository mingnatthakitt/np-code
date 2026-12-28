import type { ProjectId } from "@t3tools/contracts/baseSchemas";
import type { ModelSelection } from "@t3tools/contracts/modelSelection";
import type { OrchestrationV2ThreadProjection } from "@t3tools/contracts/orchestrationV2";
import type { ServerProvider } from "@t3tools/contracts/server";
import type { ServerSettings } from "@t3tools/contracts/settings";
import {
  customOrchestrationModelProblem,
  type CustomOrchestrationModelProblem,
} from "@t3tools/shared/customOrchestration";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";

import type * as ProviderRegistry from "../provider/ProviderRegistry.ts";
import { isActiveRun } from "./CommandPolicy.ts";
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

/**
 * Whether a thread that cannot hand off to another provider rules a model out. Mirrors
 * `threadSupportsProviderHandoff` in client-runtime and the lock the web composer shows.
 */
export function customOrchestrationThreadLock(
  projection: Pick<
    OrchestrationV2ThreadProjection,
    "thread" | "runs" | "providerThreads" | "providerSessions"
  >,
  providers: ReadonlyArray<ServerProvider>,
): (selection: ModelSelection) => boolean {
  const { thread, runs, providerThreads, providerSessions } = projection;
  const activeRun = runs.findLast(isActiveRun);
  const providerThreadId = activeRun?.providerThreadId ?? thread.activeProviderThreadId;
  const attached =
    providerThreads.find((candidate) => candidate.id === providerThreadId) ??
    providerThreads.find(
      (candidate) => candidate.appThreadId === thread.id && candidate.providerSessionId !== null,
    );
  const sessionId = attached?.providerSessionId ?? null;
  const session =
    sessionId === null
      ? providerSessions.findLast(
          (candidate) => candidate.status !== "stopped" && candidate.status !== "error",
        )
      : providerSessions.find((candidate) => candidate.id === sessionId);
  const handsOff =
    session !== undefined
      ? session.capabilities.sessions.supportsProviderSwitchingViaHandoff
      : activeRun === undefined &&
        (thread.historyOrigin === "v1_import" ||
          runs.length === 0 ||
          // A detached session leaves the provider thread whose history a handoff reads.
          providerThreads.some(
            (candidate) =>
              candidate.id === thread.activeProviderThreadId &&
              candidate.appThreadId === thread.id &&
              candidate.providerInstanceId === thread.modelSelection.instanceId,
          ));
  if (handsOff) return () => false;
  const instanceId = session?.providerInstanceId ?? thread.modelSelection.instanceId;
  const locked = providers.find((provider) => provider.instanceId === instanceId);
  const driver: string = session?.driver ?? locked?.driver ?? instanceId;
  const groupKey = locked?.continuation?.groupKey;
  return (selection) => {
    const target = providers.find((provider) => provider.instanceId === selection.instanceId);
    return (
      target !== undefined &&
      (target.driver !== driver ||
        (groupKey !== undefined && target.continuation?.groupKey !== groupKey))
    );
  };
}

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
