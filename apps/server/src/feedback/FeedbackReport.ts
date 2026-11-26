import { AgentFeedbackKind, AgentFeedbackTrace } from "@np-code/contracts";
import { resolveNpMcpToolId } from "@np-code/shared/npMcpToolPresentation";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Struct from "effect/Struct";

// Code points, as the scrubber caps them, so a valid input stays a valid report after redaction.
const FeedbackText = Schema.String.check(Schema.isMaxCodePoints(300));

/** Turns the outline of a requested report covers at least. */
export const FEEDBACK_TRACE_TURNS = 5;

const reportFields = {
  kind: AgentFeedbackKind,
  subject: Schema.String.annotate({
    description: "np-code tool name, `np-code` command, or `general`.",
  }),
  expected: FeedbackText,
  actual: FeedbackText,
  workaround: FeedbackText.annotate({ description: "What you did instead, or empty." }),
  // Annotate before the default: an annotation after it never reaches the JSON schema.
  userRequested: Schema.Boolean.annotate({ description: "The user asked for this report." }).pipe(
    Schema.withDecodingDefaultKey(Effect.succeed(false)),
  ),
};

export const FeedbackInput = Schema.Struct({
  ...reportFields,
  turns: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1))
    .annotate({
      description: "How many recent turns, counting this one, the problem spans.",
    })
    .pipe(Schema.withDecodingDefaultKey(Effect.succeed(1))),
});

export const FeedbackTrace = AgentFeedbackTrace;
export type FeedbackTrace = AgentFeedbackTrace;

const storedFields = {
  id: Schema.String,
  threadId: Schema.NullOr(Schema.String),
  createdAt: Schema.String,
  source: Schema.Literals(["mcp", "cli"]),
  sent: Schema.Boolean,
};

export const FeedbackReport = Schema.Struct({
  ...reportFields,
  ...storedFields,
  trace: Schema.NullOr(FeedbackTrace),
});

/** What `np_feedback` answers: the report, with only the size of what its trace attached. */
export const FeedbackSubmitResult = Schema.Struct({
  ...reportFields,
  ...storedFields,
  trace: Schema.NullOr(FeedbackTrace.mapFields(Struct.omit(["entries"]))),
});

export const FEEDBACK_AWAITING_APPROVAL_NOTE =
  "The user sees this report in a card and chooses there whether to send it and whether to include the conversation. Nothing is sent until they do, and you will not learn their choice. Do not wait for it or send it another way. Call again only if the user asks to change it; that shows a new card.";

/** What `np_feedback` answers for a requested report: shown to the user, not yet sent. */
export const FeedbackAwaitingApproval = Schema.Struct({
  status: Schema.Literal("awaiting_approval"),
  note: Schema.String,
});
export type FeedbackAwaitingApproval = typeof FeedbackAwaitingApproval.Type;

export const FEEDBACK_OFF_MESSAGE =
  "Agent feedback is off. Turn it on in np-code under Settings > Labs, then try again.";

export class FeedbackOffError extends Schema.TaggedError<FeedbackOffError>()(
  "FeedbackOffError",
  {},
) {
  override get message() {
    return FEEDBACK_OFF_MESSAGE;
  }
}

export type FeedbackSource = "mcp" | "cli";

// Requested reports count when their card is shown, unprompted ones when stored.
export const MAX_REPORTS_PER_TURN = 3;
// Reports from no turn, such as `np-code feedback`, have no turn to count in.
export const MAX_REPORTS_OUTSIDE_TURNS_PER_HOUR = 10;

export class FeedbackLimitError extends Schema.TaggedError<FeedbackLimitError>()(
  "FeedbackLimitError",
  { scope: Schema.Literals(["turn", "hour", "cards"]) },
) {
  override get message() {
    switch (this.scope) {
      case "turn":
        return `This turn already sent ${MAX_REPORTS_PER_TURN} agent feedback reports; nothing was sent.`;
      case "cards":
        return `This turn already showed the user ${MAX_REPORTS_PER_TURN} agent feedback reports to approve; nothing was shown.`;
      case "hour":
        return `This machine already sent ${MAX_REPORTS_OUTSIDE_TURNS_PER_HOUR} agent feedback reports outside a turn in the last hour; nothing was sent.`;
    }
  }
}

export class FeedbackNotRequestedError extends Schema.TaggedError<FeedbackNotRequestedError>()(
  "FeedbackNotRequestedError",
  { source: Schema.Literals(["mcp", "cli"]) },
) {
  override get message() {
    return this.source === "cli"
      ? "Agent feedback is set to When I ask: ask your agent in a thread to send it, so you can approve what is sent."
      : "Agent feedback is set to When I ask: send a report only when the user asks for one.";
  }
}

export class FeedbackStorageError extends Schema.TaggedError<FeedbackStorageError>()(
  "FeedbackStorageError",
  { cause: Schema.Defect() },
) {
  override get message() {
    return "Could not save agent feedback.";
  }
}

/** The MCP client label `np-code feedback` signs in with, so its reports count as `cli`. */
export const FEEDBACK_CLI_CLIENT_LABEL = "np-code feedback cli";

/** Listed `np-code` command paths a report may name. A CLI test keeps this in step with binCli. */
export const NP_CLI_COMMANDS: ReadonlyArray<string> = [
  "np-code",
  "np-code help",
  "np-code serve",
  "np-code app",
  "np-code pair",
  "np-code auth",
  "np-code auth connect-device",
  "np-code auth connect-device approve",
  "np-code auth connect-device list",
  "np-code auth connect-device revoke",
  "np-code auth pairing",
  "np-code auth pairing create",
  "np-code auth pairing list",
  "np-code auth pairing revoke",
  "np-code auth session",
  "np-code auth session issue",
  "np-code auth session list",
  "np-code auth session revoke",
  "np-code environment",
  "np-code environment link",
  "np-code environment list",
  "np-code environment unlink",
  "np-code browser",
  "np-code browser setup",
  "np-code project",
  "np-code project add",
  "np-code project remove",
  "np-code project rename",
  "np-code thread",
  "np-code thread list",
  "np-code thread start",
  "np-code thread send",
  "np-code thread show",
  "np-code feedback",
  "np-code feedback list",
  "np-code workflow",
  "np-code workflow start",
  "np-code workflow list",
  "np-code workflow show",
  "np-code workflow resume",
  "np-code workflow cancel",
  "np-code workflow signal",
  "np-code workflow withdraw",
  "np-code workflow questions",
  "np-code workflow hooks",
  "np-code workflow store",
  "np-code workflow store list",
  "np-code workflow store set",
  "np-code workflow store delete",
  "np-code up",
  "np-code status",
  "np-code service",
  "np-code service install",
  "np-code service restart",
  "np-code service uninstall",
  "np-code service status",
  "np-code service protect",
  "np-code update",
  "np-code install",
  "np-code uninstall",
  "np-code theme",
  "np-code theme set",
  "np-code theme clear",
  "np-code theme show",
  "np-code trace",
  "np-code trace summary",
  "np-code doctor",
  "np-code policy",
  "np-code policy show",
  "np-code policy check",
  "np-code policy templates",
  "np-code policy settings",
  "np-code triage",
  "np-code connect",
  "np-code connect link",
  "np-code connect login",
  "np-code connect logout",
  "np-code connect publish",
  "np-code connect status",
  "np-code connect unlink",
];

export type FeedbackInput = typeof FeedbackInput.Type;
export type FeedbackReport = typeof FeedbackReport.Type;

export const FEEDBACK_SUBJECT_MESSAGE =
  "Set subject to the exact np-code tool name, the np-code command, or `general`.";

// The shared resolver knows the presented tools; the prefix covers the rest, such as these.
// Codex also registers `np-code-direct` for np-code tools it keeps out of Code Mode.
const NP_PREFIX = /^(?:mcp__np[-_]?code(?:[-_]direct)?__|np[-_]?code(?:[-_]direct)?[.:/])/iu;

/** The bare name of a registered np-code tool however a provider prefixed it, else undefined. */
export const resolveNpToolName = (name: string, toolNames: ReadonlyArray<string>) => {
  const tool = resolveNpMcpToolId(name) ?? name.replace(NP_PREFIX, "");
  if (toolNames.includes(tool)) return tool;
  // OpenCode 2 prefixes tools with `np-code-<thread>_`, underscores and all: the longest name wins.
  if (!/^np-code-/iu.test(name)) return undefined;
  return toolNames
    .filter((candidate) => name.endsWith(`_${candidate}`))
    .toSorted((a, b) => b.length - a.length)[0];
};

/** The stored subject, or undefined when the value names no np-code tool, `np-code` command, or `general`. */
export const resolveFeedbackSubject = (value: string, toolNames: ReadonlyArray<string>) => {
  const subject = value.trim();
  if (subject === "general" || NP_CLI_COMMANDS.includes(subject)) return subject;
  return resolveNpToolName(subject, toolNames);
};
