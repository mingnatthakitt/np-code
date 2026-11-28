import { describe, expect, it } from "vite-plus/test";

import { figureReplyToAppend } from "./figureReply.ts";

describe("figureReplyToAppend", () => {
  it.each([
    { draft: "", reply: "Yes", added: "Yes" },
    { draft: "Yesterday was fine", reply: "Yes", added: "\nYes" },
    { draft: "Not Option A", reply: "Option A", added: "\nOption A" },
    { draft: "Option B\n", reply: "Option A", added: "Option A" },
    // Several checked options arrive as one reply, a line each.
    { draft: "A", reply: "A\nB", added: "\nA\nB" },
  ])("puts $reply on a line of its own after $draft", ({ draft, reply, added }) => {
    expect(figureReplyToAppend(draft, reply)).toBe(added);
  });

  it.each([
    { draft: "Yes", reply: "Yes" },
    { draft: "First this.\nYes \nThen that.", reply: "Yes" },
    { draft: "Intro\nA\nB", reply: "A\nB" },
  ])("adds nothing when $draft already has $reply as its own lines", ({ draft, reply }) => {
    expect(figureReplyToAppend(draft, reply)).toBeNull();
  });

  it("adds an option once however often it is tapped", () => {
    const first = `Some notes${figureReplyToAppend("Some notes", "Option A")}`;
    expect(figureReplyToAppend(first, "Option A")).toBeNull();
  });
});
