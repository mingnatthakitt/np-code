// @effect-diagnostics nodeBuiltinImport:off - Reads the published schema file.
import * as NodeFS from "node:fs";

import * as Schema from "effect/Schema";
import { describe, expect, it } from "vite-plus/test";

import {
  buildNpProjectFileJsonSchema,
  parseNpProjectFile,
  NpProjectFileFromJson,
} from "./npProjectFile.ts";

const decodeJson = Schema.decodeUnknownSync(NpProjectFileFromJson);

describe("NpProjectFileFromJson", () => {
  it("decodes lenient JSONC with comments and trailing commas", () => {
    const decoded = decodeJson(`{
      // team scripts
      "iconPath": "assets/logo.svg",
      "scripts": [
        { "name": "Dev", "command": "pnpm dev", "stopOnSettle": true, },
      ],
    }`);

    expect(decoded.iconPath).toBe("assets/logo.svg");
    expect(decoded.scripts?.[0]).toEqual({ name: "Dev", command: "pnpm dev", stopOnSettle: true });
  });
});

describe("parseNpProjectFile", () => {
  it("reads project defaults from JSONC with a URL in a block comment", () => {
    expect(
      parseNpProjectFile(`{
        /* See https://raw.githubusercontent.com/mingnatthakitt/np-code/main/schema/np-code.json */
        "defaultThreadEnvMode": "worktree"
      }`),
    ).toEqual({ defaultThreadEnvMode: "worktree" });
  });
});

describe("buildNpProjectFileJsonSchema", () => {
  it("matches the published schema/np-code.json", () => {
    const published = NodeFS.readFileSync(
      new URL("../../../schema/np-code.json", import.meta.url),
      "utf8",
    );
    expect(JSON.parse(published)).toEqual(buildNpProjectFileJsonSchema());
  });
});
