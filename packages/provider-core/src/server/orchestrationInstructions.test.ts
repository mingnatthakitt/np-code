import { assert, describe, it } from "@effect/vitest";

import {
  NP_CODE_DEVICE_TOOL_INSTRUCTIONS,
  NP_CODE_DEVICE_TOOL_INSTRUCTIONS_WITH_TOOL_SEARCH,
  NP_CODE_ORCHESTRATION_INSTRUCTIONS,
  npAcpPromptWithInstructions,
  npOrchestrationPrompt,
  npOrchestrationSystemPrompt,
} from "./orchestrationInstructions.ts";

describe("np-code device instructions", () => {
  it("route device work through device_open and give Claude the line that loads the tools", () => {
    for (const intent of ["`device_list`", "`device_open`", "`agent-device`", "ssh", "`hostId`"]) {
      assert.include(NP_CODE_DEVICE_TOOL_INSTRUCTIONS, intent);
    }
    assert.notInclude(NP_CODE_DEVICE_TOOL_INSTRUCTIONS, "ToolSearch");
    const loadLine =
      " Load them with ToolSearch `select:mcp__np-code__device_list,mcp__np-code__device_open,mcp__np-code__device_screenshot,mcp__np-code__device_close`.";
    assert.include(NP_CODE_DEVICE_TOOL_INSTRUCTIONS_WITH_TOOL_SEARCH, loadLine);
    assert.equal(
      NP_CODE_DEVICE_TOOL_INSTRUCTIONS_WITH_TOOL_SEARCH.replace(loadLine, ""),
      NP_CODE_DEVICE_TOOL_INSTRUCTIONS,
    );
  });

  it("open the app before the returned command's snapshots, screenshots and input", () => {
    assert.include(
      NP_CODE_DEVICE_TOOL_INSTRUCTIONS,
      "its snapshots, screenshots and input need `open <app>` first,",
    );
  });

  it("keep the failure rule from taking over or closing a session another thread holds", () => {
    // agent-device's DEVICE_IN_USE advice is to rerun with the owner's --session or close it first.
    assert.include(
      NP_CODE_DEVICE_TOOL_INSTRUCTIONS,
      "follow its advice once, but never reuse or close another session; if it still fails,",
    );
  });

  it("reach OpenCode and Cursor only when the session holds device access", () => {
    assert.include(npOrchestrationSystemPrompt(true, true), NP_CODE_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(npOrchestrationSystemPrompt(true, false), "## np-code devices");
    assert.isUndefined(npOrchestrationSystemPrompt(false, true));

    const firstRun = (hasDeviceTools: boolean) =>
      npOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasNpMcp: true,
        hasDeviceTools,
        orchestrationDelivered: false,
        deviceInstructionsDelivered: false,
      });
    assert.include(firstRun(true), NP_CODE_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(firstRun(false), "## np-code devices");

    const laterRun = (deviceInstructionsDelivered: boolean) =>
      npOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasNpMcp: true,
        hasDeviceTools: true,
        orchestrationDelivered: true,
        deviceInstructionsDelivered,
      });
    assert.include(laterRun(false), NP_CODE_DEVICE_TOOL_INSTRUCTIONS);
    assert.notInclude(laterRun(false), NP_CODE_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(laterRun(true), "Check the login screen.");

    // A provider's own guidance reaches a conversation that already had the rest.
    const providerRun = (providerInstructionsDelivered: boolean) =>
      npOrchestrationPrompt({
        prompt: "Check the login screen.",
        hasNpMcp: true,
        hasDeviceTools: false,
        orchestrationDelivered: true,
        deviceInstructionsDelivered: false,
        providerInstructions: "Mark awaited shells.",
        providerInstructionsDelivered,
      });
    assert.include(providerRun(false), "Mark awaited shells.");
    assert.notInclude(providerRun(false), NP_CODE_ORCHESTRATION_INSTRUCTIONS.trim());
    assert.equal(providerRun(true), "Check the login screen.");
  });

  it("reach ACP agents again when device access changes mid-thread", () => {
    const state = { interactionMode: "default", hasNpMcp: true, hasDeviceTools: false } as const;
    const withDevices = npAcpPromptWithInstructions({
      prompt: "Check the login screen.",
      state: { ...state, hasDeviceTools: true },
      previousState: state,
    });
    assert.include(withDevices, NP_CODE_DEVICE_TOOL_INSTRUCTIONS);
    assert.equal(
      npAcpPromptWithInstructions({ prompt: "Again.", state, previousState: state }),
      "Again.",
    );
    assert.notInclude(npAcpPromptWithInstructions({ prompt: "Hi.", state }), "## np-code devices");
  });
});
