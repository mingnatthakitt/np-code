import { describe, expect, it } from "vite-plus/test";

import { codeFenceRenderer, fencedCodeMarkdown } from "./codeBlockMarkdown";

describe("fencedCodeMarkdown", () => {
  it.each([["a longer fence than the code's", "```\nx\n```", "md", "````md\n```\nx\n```\n````"]])(
    "writes %s",
    (_, code, language, expected) => {
      expect(fencedCodeMarkdown(code, language)).toBe(expected);
    },
  );
});

describe("codeFenceRenderer", () => {
  it.each([
    ["mermaid", { kind: "mermaid" }],
    ["math", { kind: "math" }],
    ["kotlin", { kind: "highlight", language: "kotlin" }],
    ["ts", { kind: "native" }],
    ["", { kind: "native" }],
  ])("draws %j as %j", (fence, expected) => {
    expect(codeFenceRenderer(fence)).toEqual(expected);
  });
});
