import { describe, expect, it } from "vite-plus/test";

import {
  NP_MCP_TOOL_NAMES,
  resolveNpMcpSummaryAction,
  resolveNpMcpToolDefinition,
  resolveNpMcpToolPresentation,
} from "./npMcpToolPresentation.ts";

describe("resolveNpMcpToolPresentation", () => {
  it("recognizes every np-code tool across provider prefixes and completion suffixes", () => {
    for (const tool of NP_MCP_TOOL_NAMES) {
      const presentation = resolveNpMcpToolPresentation(tool);
      for (const prefix of [
        "mcp__np-code__",
        "mcp__np_code__",
        "mcp__npcode__",
        "np-code.",
        "npcode.",
        "np-code-direct.",
        "mcp__np_code_direct__",
        "np_code/",
        "npcode:",
        "mcp_np-code_",
        "np-code ",
        "np-code · ",
      ]) {
        expect(resolveNpMcpToolPresentation(`${prefix}${tool} completed`), tool).toEqual(
          presentation,
        );
      }
      expect(resolveNpMcpToolPresentation(`mcp__another-server__${tool}`), tool).toBeNull();
    }
  });

  it("matches OpenCode 2's per-thread server names, whose thread ids hold underscores", () => {
    expect(
      resolveNpMcpToolPresentation("np-code-thread_opencode2-adapter_delegate_task")?.displayName,
    ).toBe("Delegate a child task");
    expect(resolveNpMcpToolPresentation("np-code-thread_opencode2-adapter_not_a_tool")).toBeNull();
  });
});

describe("resolveNpMcpToolDefinition", () => {
  it("labels an action tool call as the action it ran", () => {
    expect(
      resolveNpMcpToolDefinition("mcp__np-code__preview_act", { action: "type" })?.labels,
    ).toEqual(resolveNpMcpToolDefinition("preview_type")?.labels);
    expect(resolveNpMcpToolDefinition("np_thread_transfer", { action: "fork" })?.displayName).toBe(
      resolveNpMcpToolDefinition("np_thread_fork")?.displayName,
    );
    expect(resolveNpMcpToolDefinition("preview_act", { action: "unknown" })?.labels[2]).toBe(
      "Used",
    );
  });
});

describe("resolveNpMcpSummaryAction", () => {
  it("summarizes an action tool by the action each call ran", () => {
    expect(resolveNpMcpSummaryAction("mcp__np-code__np_queue", { action: "list" })).toBe(
      "queue-list",
    );
    expect(resolveNpMcpSummaryAction("np_queue", { action: "edit" })).toBe("queue-edit");
    expect(resolveNpMcpSummaryAction("np_thread_transfer", { action: "status" })).toBe(
      "thread-transfers",
    );
    expect(resolveNpMcpSummaryAction("np_thread_configure", {})).toBe("thread-configuration");
    expect(resolveNpMcpSummaryAction("schedule_task", { scheduledTaskId: "task-1" })).toBe(
      "schedule-update",
    );
    expect(resolveNpMcpSummaryAction("delegate_task", { task: "x" })).toBe("delegate");
  });
});
