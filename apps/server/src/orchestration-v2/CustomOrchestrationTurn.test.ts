import * as NodeCrypto from "@effect/platform-node/NodeCrypto";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { expect, it } from "@effect/vitest";
import { CommandId, MessageId, ProjectId, ThreadId } from "@t3tools/contracts/baseSchemas";
import { type ModelSelection } from "@t3tools/contracts/modelSelection";
import { type OrchestrationV2ThreadProjection } from "@t3tools/contracts/orchestrationV2";
import { ProviderInstanceId } from "@t3tools/contracts/providerInstance";
import * as Context from "effect/Context";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Ref from "effect/Ref";
import * as Stream from "effect/Stream";

import * as SqlitePersistence from "../persistence/Sqlite.ts";
import * as ServerSettings from "../serverSettings.ts";
import * as CommandReceiptStore from "./CommandReceiptStore.ts";
import * as EventSink from "./EventSink.ts";
import * as EventStore from "./EventStore.ts";
import * as Orchestrator from "./Orchestrator.ts";
import * as ProjectionStore from "./ProjectionStore.ts";
import * as ProviderAdapterRegistry from "./ProviderAdapterRegistry.ts";
import * as ThreadManagement from "./ThreadManagementService.ts";
import {
  type CapturedTurn,
  makeCapturingCodexAdapter,
} from "../../testkit/CapturingCodexAdapter.ts";
import * as ProviderReplayHarness from "../../testkit/ProviderReplayHarness.ts";

const instanceId = ProviderInstanceId.make("codex");
const modelSelection: ModelSelection = { instanceId, model: "gpt-5.4" };

const settings = {
  customOrchestration: {
    commands: [
      {
        name: "extreme-review",
        instructions: "",
        reviewers: [{ modelSelection: { instanceId, model: "reviewer-model" } }],
      },
    ],
  },
};

const layerOrchestration = (
  workspace: string,
  captured: Ref.Ref<ReadonlyArray<CapturedTurn>>,
  holdTurn?: Effect.Effect<void>,
  steeredTurns?: Ref.Ref<ReadonlyArray<CapturedTurn>>,
) => {
  const layerDatabase = SqlitePersistence.layerMemory;
  const layerStores = Layer.mergeAll(
    layerDatabase,
    EventStore.layer.pipe(Layer.provideMerge(layerDatabase)),
    ProjectionStore.layer.pipe(Layer.provideMerge(layerDatabase)),
  );
  const layerOrchestrator = ProviderReplayHarness.layerWithRegistry(
    {
      name: "custom-orchestration-turn",
      runtimePolicyOverride: {
        cwd: workspace,
        approvalPolicy: "never",
        sandboxPolicy: { type: "readOnly", access: { type: "fullAccess" }, networkAccess: false },
      },
    },
    ProviderAdapterRegistry.layerSingle(
      makeCapturingCodexAdapter(captured, {
        response: "Done.",
        modelSelection,
        ...(holdTurn === undefined ? {} : { holdTurn }),
        ...(steeredTurns === undefined ? {} : { steeredTurns }),
      }),
    ),
    {
      databaseLayer: layerDatabase,
      settings,
    },
  );
  // The same wiring as the handoff tests, which also need the command receipts.
  return ThreadManagement.layer.pipe(
    Layer.provide(CommandReceiptStore.layer.pipe(Layer.provide(layerDatabase))),
    Layer.provideMerge(Layer.merge(layerOrchestrator, ServerSettings.layerTest(settings))),
    Layer.provideMerge(EventSink.layer.pipe(Layer.provide(layerStores))),
    Layer.provideMerge(layerStores),
    Layer.provideMerge(Layer.mergeAll(NodeServices.layer, NodeCrypto.layer)),
  );
};

/** The text a provider is sent for one user message on a thread. */
const sentText = (input: {
  readonly text: string;
  readonly customOrchestration: boolean;
  readonly visualReply?: boolean;
}) =>
  Effect.scoped(
    Effect.gen(function* () {
      const fileSystem = yield* FileSystem.FileSystem;
      const workspace = yield* fileSystem.makeTempDirectoryScoped({
        prefix: "t3-custom-orchestration-turn-",
      });
      const captured = yield* Ref.make<ReadonlyArray<CapturedTurn>>([]);
      const core = yield* Layer.build(layerOrchestration(workspace, captured));
      const orchestrator = Context.get(core, Orchestrator.OrchestratorV2);
      const threadId = ThreadId.make("thread:custom-orchestration-turn");
      yield* orchestrator.dispatch({
        type: "thread.create",
        createdBy: "user",
        creationSource: "web",
        commandId: CommandId.make("command:create:custom-orchestration-turn"),
        threadId,
        projectId: ProjectId.make("project:custom-orchestration-turn"),
        title: "Custom Orchestration turn",
        modelSelection: input.customOrchestration
          ? { ...modelSelection, orchestration: "custom" as const }
          : modelSelection,
        runtimeMode: "full-access",
        interactionMode: "default",
        branch: null,
        worktreePath: workspace,
      });
      yield* orchestrator.dispatch({
        type: "message.dispatch",
        createdBy: "user",
        creationSource: "web",
        commandId: CommandId.make("command:send:custom-orchestration-turn"),
        threadId,
        messageId: MessageId.make("message:custom-orchestration-turn"),
        text: input.text,
        attachments: [],
        dispatchMode: { type: "start_immediately" },
        ...(input.visualReply
          ? { context: { version: 1 as const, records: [], visualReply: true } }
          : {}),
      });
      yield* orchestrator.streamStoredEvents.pipe(
        Stream.filter((stored) => stored.event.threadId === threadId),
        Stream.mapEffect(() => orchestrator.getThreadProjection(threadId)),
        Stream.filter(
          (projection) =>
            projection.runs.length > 0 &&
            projection.runs.every((run) => run.status === "completed"),
        ),
        Stream.runHead,
        Effect.orDie,
      );
      return (yield* Ref.get(captured))[0]!.text;
    }),
  ).pipe(Effect.provide(NodeServices.layer));

it.live.each([
  { text: "Think hard", customOrchestration: true, routed: true, expanded: false },
  { text: "/extreme-review", customOrchestration: true, routed: true, expanded: true },
  // The harness's own commands must stay the whole prompt.
  { text: "/code-review", customOrchestration: true, routed: false, expanded: false },
  { text: "Think hard", customOrchestration: false, routed: false, expanded: false },
  { text: "/extreme-review", customOrchestration: false, routed: false, expanded: false },
])(
  "a Custom Orchestration turn carries the user's settings: %j",
  ({ text, customOrchestration, routed, expanded }) =>
    Effect.gen(function* () {
      const sent = yield* sentText({ text, customOrchestration });
      expect(sent === text).toBe(!routed);
      expect(sent.includes("<t3_code_custom_orchestration>")).toBe(routed);
      expect(sent.includes('"model":"reviewer-model"')).toBe(expanded);
    }),
);

it.live.each([
  { text: "Think hard", customOrchestration: true, figures: true },
  // An expanded command is a prompt, so it can be answered with a figure.
  { text: "/extreme-review", customOrchestration: true, figures: true },
  { text: "/code-review", customOrchestration: true, figures: false },
  { text: "/extreme-review", customOrchestration: false, figures: false },
])(
  "a turn that asked for SmartUI gets the figure guide unless it is a command: %j",
  ({ text, customOrchestration, figures }) =>
    Effect.gen(function* () {
      const sent = yield* sentText({ text, customOrchestration, visualReply: true });
      expect(sent.includes("```figure")).toBe(figures);
    }),
);

/** The text a delegate's first turn is sent when its parent does or does not use the mode. */
const delegateText = (input: { readonly text: string; readonly parentCustom: boolean }) =>
  Effect.scoped(
    Effect.gen(function* () {
      const fileSystem = yield* FileSystem.FileSystem;
      const workspace = yield* fileSystem.makeTempDirectoryScoped({
        prefix: "t3-custom-orchestration-delegate-",
      });
      const captured = yield* Ref.make<ReadonlyArray<CapturedTurn>>([]);
      // The parent stays running, so it can delegate while its turn is open.
      const release = yield* Deferred.make<void>();
      const core = yield* Layer.build(
        layerOrchestration(workspace, captured, Deferred.await(release)),
      );
      const orchestrator = Context.get(core, Orchestrator.OrchestratorV2);
      const parentThreadId = ThreadId.make("thread:custom-orchestration-parent");
      yield* orchestrator.dispatch({
        type: "thread.create",
        createdBy: "user",
        creationSource: "web",
        commandId: CommandId.make("command:create:custom-orchestration-parent"),
        threadId: parentThreadId,
        projectId: ProjectId.make("project:custom-orchestration-turn"),
        title: "Parent",
        modelSelection: input.parentCustom
          ? { ...modelSelection, orchestration: "custom" as const }
          : modelSelection,
        runtimeMode: "full-access",
        interactionMode: "default",
        branch: null,
        worktreePath: workspace,
      });
      yield* orchestrator.dispatch({
        type: "message.dispatch",
        createdBy: "user",
        creationSource: "web",
        commandId: CommandId.make("command:send:custom-orchestration-parent"),
        threadId: parentThreadId,
        messageId: MessageId.make("message:custom-orchestration-parent"),
        text: "Split this up",
        attachments: [],
        dispatchMode: { type: "start_immediately" },
      });
      const parentRun = (yield* orchestrator.getThreadProjection(parentThreadId)).runs[0]!;
      yield* orchestrator.dispatch({
        type: "delegated_task.request",
        commandId: CommandId.make("command:delegate:custom-orchestration"),
        parentThreadId,
        parentRunId: parentRun.id,
        parentNodeId: parentRun.rootNodeId!,
        task: input.text,
        completionWake: "settled_only",
        modelSelection,
        runtimeMode: "full-access",
        interactionMode: "default",
        createdBy: "agent",
        creationSource: "mcp",
      });
      const child = (yield* orchestrator.getThreadProjection(parentThreadId)).subagents[0]!;
      yield* orchestrator.streamStoredEvents.pipe(
        Stream.filter((stored) => stored.event.threadId === child.childThreadId),
        Stream.mapEffect(() => Ref.get(captured)),
        Stream.filter((turns) => turns.some((turn) => turn.threadId === child.childThreadId)),
        Stream.runHead,
        Effect.orDie,
      );
      const sent = (yield* Ref.get(captured)).find(
        (turn) => turn.threadId === child.childThreadId,
      )!.text;
      yield* Deferred.succeed(release, undefined);
      return sent;
    }),
  ).pipe(Effect.provide(NodeServices.layer));

it.live.each([
  { parentCustom: true, text: "Do the step", told: true },
  { parentCustom: false, text: "Do the step", told: false },
  { parentCustom: true, text: "/code-review", told: false },
])("a delegate of Custom Orchestration is told to ask and report: %j", (row) =>
  Effect.gen(function* () {
    const sent = yield* delegateText(row);
    expect(sent.includes("do not guess")).toBe(row.told);
  }),
);

/** The first state of a thread that `pick` accepts: checked now, then after each of its events. */
const untilThread = <A>(
  orchestrator: Orchestrator.OrchestratorV2["Service"],
  threadId: ThreadId,
  pick: (projection: OrchestrationV2ThreadProjection) => Effect.Effect<A | undefined>,
) =>
  Effect.gen(function* () {
    const now = yield* Effect.flatMap(orchestrator.getThreadProjection(threadId), pick);
    if (now !== undefined) return now;
    const later = yield* orchestrator.streamStoredEvents.pipe(
      Stream.filter((stored) => stored.event.threadId === threadId),
      Stream.mapEffect(() => Effect.flatMap(orchestrator.getThreadProjection(threadId), pick)),
      Stream.filter((picked) => picked !== undefined),
      Stream.runHead,
      Effect.timeout("5 seconds"),
      Effect.orDie,
    );
    return (later as { value: A }).value;
  });

/** The text a provider is sent when a message steers its running turn. */
const steerText = (input: {
  readonly text: string;
  readonly run: "custom" | "plain";
  readonly steer?: "custom" | "plain";
}) =>
  Effect.scoped(
    Effect.gen(function* () {
      const fileSystem = yield* FileSystem.FileSystem;
      const workspace = yield* fileSystem.makeTempDirectoryScoped({
        prefix: "t3-custom-orchestration-steer-",
      });
      const selection = (mode: "custom" | "plain"): ModelSelection =>
        mode === "custom" ? { ...modelSelection, orchestration: "custom" } : modelSelection;
      const captured = yield* Ref.make<ReadonlyArray<CapturedTurn>>([]);
      const steered = yield* Ref.make<ReadonlyArray<CapturedTurn>>([]);
      const release = yield* Deferred.make<void>();
      const core = yield* Layer.build(
        layerOrchestration(workspace, captured, Deferred.await(release), steered),
      );
      const orchestrator = Context.get(core, Orchestrator.OrchestratorV2);
      const threadId = ThreadId.make("thread:custom-orchestration-steer");
      yield* orchestrator.dispatch({
        type: "thread.create",
        createdBy: "user",
        creationSource: "web",
        commandId: CommandId.make("command:create:custom-orchestration-steer"),
        threadId,
        projectId: ProjectId.make("project:custom-orchestration-turn"),
        title: "Steer",
        modelSelection: selection(input.run),
        runtimeMode: "full-access",
        interactionMode: "default",
        branch: null,
        worktreePath: workspace,
      });
      yield* orchestrator.dispatch({
        type: "message.dispatch",
        createdBy: "user",
        creationSource: "web",
        commandId: CommandId.make("command:send:custom-orchestration-steer-first"),
        threadId,
        messageId: MessageId.make("message:custom-orchestration-steer-first"),
        text: "Start the work",
        attachments: [],
        dispatchMode: { type: "start_immediately" },
      });
      const run = (yield* untilThread(orchestrator, threadId, (projection) =>
        Effect.succeed(
          projection.runs[0]?.status === "running" &&
            projection.providerTurns.some((turn) => turn.status === "running")
            ? projection
            : undefined,
        ),
      )).runs[0]!;
      yield* orchestrator.dispatch({
        type: "message.dispatch",
        createdBy: "user",
        creationSource: "web",
        commandId: CommandId.make("command:send:custom-orchestration-steer"),
        threadId,
        messageId: MessageId.make("message:custom-orchestration-steer"),
        text: input.text,
        attachments: [],
        dispatchMode: { type: "steer_active", targetRunId: run.id },
        context: { version: 1 as const, records: [], visualReply: true },
        ...(input.steer === undefined ? {} : { modelSelection: selection(input.steer) }),
      });
      yield* untilThread(orchestrator, threadId, () =>
        Effect.map(Ref.get(steered), (turns) => (turns.length > 0 ? true : undefined)),
      );
      const sent = (yield* Ref.get(steered))[0]!.text;
      yield* Deferred.succeed(release, undefined);
      return sent;
    }),
  ).pipe(Effect.provide(NodeServices.layer));

// A command cannot steer a running turn, so these are plain words sent into one.
it.live.each([
  // A steer that brings a plain run into the mode carries the rules the turn started without.
  { run: "plain", steer: "custom", text: "Check the tests too", told: true },
  // This turn already has them.
  { run: "custom", steer: "custom", text: "Check the tests too", told: false },
  { run: "plain", steer: "plain", text: "Check the tests too", told: false },
] as const)("shapes a steer for Custom Orchestration: %j", (row) =>
  Effect.gen(function* () {
    const text = yield* steerText(row);
    expect(text.startsWith(row.text)).toBe(true);
    expect(text.includes("The user chose Custom Orchestration")).toBe(row.told);
    expect(text.includes("```figure")).toBe(true);
  }),
);
