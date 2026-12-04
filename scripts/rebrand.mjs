#!/usr/bin/env node
// Renames the visible product name to np-code; identifiers and wire names stay. Safe to re-run,
// e.g. after merging upstream. `--check` only lists changes. Translation keys are hashes of the
// English, so existing translations move to the new keys; brand-new keys still need translating.
import * as NodeChildProcess from "node:child_process";
import * as NodeFS from "node:fs";
import * as NodeOS from "node:os";
import * as NodePath from "node:path";
import * as NodeURL from "node:url";

const root = NodePath.resolve(NodePath.dirname(NodeURL.fileURLToPath(import.meta.url)), "..");
const checkOnly = process.argv.includes("--check");

// Source roots. Docs, marketing, infra, evals, CI, .repos and the root scripts are out of scope.
const SCAN_ROOTS = [
  "apps/web",
  "apps/desktop",
  "apps/mobile",
  "apps/server",
  "packages",
  ".github/triage/PLAYBOOK.md",
];
const SKIP_PARTS = ["/node_modules/", "/dist/", "/build/", "/.repos/", "/.expo/", "/coverage/"];

// Each rule renames one display phrase. Only exact, space-separated phrases match, so identifiers
// such as T3Code, T3ConnectProfilePage, T3CODE_HOME and t3 CLI commands never match.
const RULES = [
  [/T3 Connect(?![A-Za-z0-9])/g, "np-code Connect"],
  // URL-encoded forms, such as the connector name in an app's "add" link.
  [/T3(?:\+|%20)Code(?![A-Za-z0-9])/g, "np-code"],
  [/T3 Codes(?![A-Za-z0-9])/g, "np-codes"],
  [/T3 Code(?![A-Za-z0-9])/g, "np-code"],
  // Bare "T3" used as the product in a few hosted-service and server phrases.
  [
    /(?<![A-Za-z0-9_\-./])T3 (server|Server|account|Account|environment|relay client)(?![A-Za-z0-9])/g,
    "np-code $1",
  ],
];

const WRAPPED_PHRASE = /(?<![A-Za-z0-9_\-./])T3(\s*\n\s*)(Connect|Code)(?![A-Za-z0-9])/g;

const TEXT_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".html",
  ".css",
  ".svg",
  ".xml",
  ".plist",
  ".strings",
  ".swift",
  ".kt",
  ".java",
  ".gradle",
  ".nsh",
  ".sh",
  ".ps1",
  ".desktop",
  ".xml",
  ".webmanifest",
  ".txt",
  ".rs",
  ".yml",
  ".yaml",
  ".toml",
]);
// Comment lines are not user-visible. Skipping them keeps upstream merges quiet.
const COMMENT_PREFIXES = {
  c: ["//", "/*", "*", "{/*"],
  hash: ["#"],
  xml: ["<!--"],
};
const commentStyle = (file) => {
  const ext = NodePath.extname(file);
  if ([".sh", ".ps1", ".yml", ".yaml", ".toml"].includes(ext)) return "hash";
  if ([".xml", ".svg", ".html", ".plist", ".nsh"].includes(ext)) return "xml";
  return "c";
};

// Lines where the phrase is an identifier, a path, or an on-disk marker. Each needs a reason.
// The file regex must match the repo-relative path; the line regex must match the line text.
const EXCLUDES = [
  {
    file: /apps\/server\/src\//,
    line: /CODEX_CLIENT_NAME = |clientInfo: \{ name: "T3 Code"|userAgent: "T3 Code\//,
    reason: "the client name Codex receives as the request originator; a wire name, not UI",
  },
  {
    file: /apps\/server\/src\/textGeneration\/CodexTextGeneration\.test\.ts$/,
    line: /requireOriginator|identifies codex exec as/,
    reason: "asserts the originator wire name",
  },
  {
    file: /apps\/server\/src\/speech\/SpeechService\.test\.ts$/,
    line: /./,
    reason: "speech vocabulary fixture whose spoken input must match the term",
  },
  {
    file: /apps\/desktop\/src\/app\/DesktopUserData(\.test)?\.ts$/,
    line: /T3 Code \((Dev|Alpha)\)/,
    reason: "legacy on-disk profile folder names; renaming them would hide existing user data",
  },
  {
    file: /apps\/desktop\/src\/app\/DesktopLegacyLocalStorage(\.test)?\.ts$/,
    line: /T3 Code \(Alpha\)/,
    reason: "legacy profile folder name read during the v1 local storage migration",
  },
  {
    file: /apps\/desktop\/src\/app\/DesktopCliCommand(\.test)?\.ts$/,
    line: /Added by T3 Code/,
    reason: "marker line written into the shell profile; the t3 link removal looks for it",
  },
  {
    file: /apps\/desktop\/src\/app\/DesktopCliShim(\.test)?\.ts$/,
    line: /MARKER|Written by T3 Code/,
    reason: "marker identifying our shim on disk; changing it orphans installed shims",
  },
  {
    file: /apps\/desktop\/src\/.*\.test\.ts$/,
    line: /\/opt\/T3 Code|\/Applications\/T3 Code|T3 Code\.AppImage|T3 Code \(Nightly\)\.app/,
    reason: "test fixtures for install locations that the desktop code matches on",
  },
  {
    file: /apps\/desktop\/resources\/installer\.nsh$/,
    line: /./,
    reason: "NSIS matches the running product name against the legacy install names",
  },
  {
    file: /apps\/desktop\/src\/app\/DesktopAppIdentity\.test\.ts$/,
    line: /Application Support\/T3 Code|\(Alpha\|Dev\)/,
    reason:
      "asserts the legacy user data path and the legacy folder pattern that DesktopUserData still reads",
  },
  {
    file: /apps\/desktop\/src\/app\/DesktopLinuxUrlHandler\.test\.ts$|packages\/shared\/src\/(paletteSearch|speech|t3McpToolPresentation)\.test\.ts$/,
    line: /./,
    reason:
      "test fixtures whose strings are input or provider output; the assertions depend on the old names",
  },
  {
    file: /apps\/server\/src\/cli\/invocation\.test\.ts$/,
    line: /Program Files\\\\T3 Code/,
    reason: "Windows install-location fixture that the host CLI resolver matches on",
  },
  {
    file: /apps\/server\/src\/cli\/install\.test\.ts$/,
    line: /Written by T3 Code/,
    reason: "fixture for the shim marker that the desktop app writes and checks",
  },
  {
    file: /./,
    line: /based on the T3 Code source code/,
    reason: "the fork notice must name the upstream project",
  },
];

// Text only agents read keeps upstream's wording, so merges stay quiet and upstream's evals apply.
const AGENT_ONLY_FILES = new RegExp(
  `^(?:${[
    "packages/provider-core/src/server/(?:orchestrationInstructions|runtimeInstructions|textGenerationPrompts)",
    "packages/shared/src/themeCss",
    "packages/contracts/src/orchestratorMcp",
    "packages/provider-acp/src/server/mcpOverAcpBridge",
    "apps/server/src/mcp/",
    "apps/server/src/cli/acpMcpBridge",
    "apps/server/src/orchestration-v2/(?:ContextHandoffService|RestartBackgroundNote|pullRequestWatch|PullRequestWatchReactor|customOrchestrationPrompt)",
    "apps/server/src/device/AgentDeviceShim",
    "apps/server/src/feedback/FeedbackReport",
    "apps/server/src/htmlRender/",
    "apps/server/src/triage/triagePrompt",
    "\\.github/triage/PLAYBOOK\\.md",
  ].join("|")})`,
);
const AGENT_ONLY = [
  { file: AGENT_ONLY_FILES, line: /./, reason: "only agents read it" },
  {
    file: /^packages\/contracts\/src\/orchestrationV2/,
    line: /\[T3 Code|T3 Code's tools/,
    reason: "sender notes prefixed to agent messages, in an otherwise user-visible file",
  },
  {
    file: /\.test\.tsx?$/,
    line: /(?:## )T3 Code |T3 Code orchestration|\[T3 Code:|T3 Code MCP |T3 Code interaction mode|T3 Code manages|T3 Code's device|T3 server restarted/,
    reason: "asserts agent-only text",
  },
];

const isExcluded = (file, line) =>
  [...EXCLUDES, ...AGENT_ONLY].some((e) => e.file.test(file) && e.line.test(line));

// Text matching this keeps upstream's name: the fork notice, the link-session prefix that peers
// match on, and the name of T3's own GitHub app.
const KEEP = /based on the T3 Code source code|T3 Code for GitHub|T3 Code · (?!v\{|\$\{config)/;
const rebrand = (text) =>
  KEEP.test(text) ? text : RULES.reduce((out, [pattern, to]) => out.replace(pattern, to), text);

function listFiles() {
  const out = NodeChildProcess.spawnSync("git", ["ls-files", "-z", "--", ...SCAN_ROOTS], {
    cwd: root,
    encoding: "utf8",
  });
  if (out.status !== 0) throw new Error(`git ls-files failed: ${out.stderr}`);
  return out.stdout.split("\0").filter(Boolean);
}

const isSourceFile = (file) => {
  // Must stay byte-identical to the prompt in apps/server/src/triage/triagePrompt.ts.
  if (file === ".github/triage/PLAYBOOK.md") return true;
  if (SKIP_PARTS.some((part) => `/${file}`.includes(part))) return false;
  if (file === "apps/desktop/gnome-extension/metadata.json") return true; // GNOME shows its name
  return TEXT_EXTENSIONS.has(NodePath.extname(file));
};

const changedFiles = [];
const changedLines = [];

function rewriteSource(file) {
  if (AGENT_ONLY_FILES.test(file)) return;
  const abs = NodePath.join(root, file);
  const original = NodeFS.readFileSync(abs, "utf8");
  if (original.includes("\u0000")) return; // binary
  const style = commentStyle(file);
  // JSX text can wrap between "T3" and "Connect"/"Code"; the line rules below cannot see that.
  const wrapped = original.replace(WRAPPED_PHRASE, "np-code$1$2");
  const lines = wrapped.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!RULES.some(([pattern]) => new RegExp(pattern.source).test(line))) continue;
    const trimmed = line.trimStart();
    if (COMMENT_PREFIXES[style].some((prefix) => trimmed.startsWith(prefix))) continue;
    if (isExcluded(file, line)) continue;
    const next = rebrand(line);
    if (next !== line) {
      lines[i] = next;
      changedLines.push(`${file}:${i + 1}`);
    }
  }
  const text = lines.join("\n");
  if (text !== original) {
    changedFiles.push(file);
    if (!checkOnly) NodeFS.writeFileSync(abs, text);
  }
}

const appDirs = ["apps/web", "apps/desktop", "apps/mobile"];
const generateCommand = {
  "apps/web": [process.execPath, ["node_modules/gt/bin/main.js", "generate"]],
  "apps/mobile": [process.execPath, ["node_modules/gt/bin/main.js", "generate"]],
  "apps/desktop": [process.execPath, ["node_modules/gt/bin/main.js", "generate"]],
};

const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rebrandValue = (value) => {
  if (typeof value === "string") return rebrand(value);
  if (value && typeof value === "object") return JSON.parse(rebrand(JSON.stringify(value)));
  return value;
};

function migrateCatalogs(appDir, oldEnglish) {
  const absApp = NodePath.join(root, appDir);
  const config = JSON.parse(NodeFS.readFileSync(NodePath.join(absApp, "gt.config.json"), "utf8"));
  const catalogDir = NodePath.join(absApp, NodePath.dirname(config.files.gt.output));
  const tmp = NodeFS.mkdtempSync(NodePath.join(NodeOS.tmpdir(), "rebrand-gt-"));
  try {
    const tmpConfig = NodePath.join(tmp, "gt.config.json");
    NodeFS.writeFileSync(
      tmpConfig,
      JSON.stringify({ ...config, locales: [], files: { gt: { output: `${tmp}/[locale].json` } } }),
    );
    const [command, args] = generateCommand[appDir];
    const gen = NodeChildProcess.spawnSync(command, [...args, "--config", tmpConfig], {
      cwd: absApp,
      encoding: "utf8",
    });
    if (gen.status !== 0)
      throw new Error(`${appDir}: gt generate failed\n${gen.stdout}${gen.stderr}`);
    const newEnglish = JSON.parse(
      NodeFS.readFileSync(NodePath.join(tmp, `${config.defaultLocale}.json`), "utf8"),
    );

    // Old key -> new key. A key whose English text changed maps to the new key whose English text
    // is the rebranded old text. Keys whose English did not change keep their key.
    const byValue = new Map();
    for (const [key, value] of Object.entries(newEnglish)) {
      const id = JSON.stringify(value);
      byValue.set(id, [...(byValue.get(id) ?? []), key]);
    }
    const taken = new Set();
    const keyMap = new Map();
    // Unchanged keys claim their own key first, so a changed string cannot take them.
    for (const [oldKey, oldValue] of Object.entries(oldEnglish)) {
      if (Object.hasOwn(newEnglish, oldKey) && sameJson(newEnglish[oldKey], oldValue)) {
        keyMap.set(oldKey, oldKey);
        taken.add(oldKey);
      }
    }
    for (const [oldKey, oldValue] of Object.entries(oldEnglish)) {
      if (keyMap.has(oldKey)) continue;
      const candidates = (byValue.get(JSON.stringify(rebrandValue(oldValue))) ?? []).filter(
        (key) => !taken.has(key),
      );
      if (candidates.length === 0) continue; // source string was removed
      if (candidates.length > 1)
        console.warn(`${appDir}: ambiguous key ${oldKey}, using ${candidates[0]}`);
      keyMap.set(oldKey, candidates[0]);
      taken.add(candidates[0]);
    }

    const write = (file, data) => {
      if (checkOnly || sameJson(JSON.parse(NodeFS.readFileSync(file, "utf8")), data)) return;
      NodeFS.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
    };
    const localeFiles = NodeFS.readdirSync(catalogDir).filter((name) => name.endsWith(".json"));
    for (const name of localeFiles) {
      const file = NodePath.join(catalogDir, name);
      const locale = name.replace(/\.json$/, "");
      if (locale === config.defaultLocale) {
        write(file, newEnglish);
        continue;
      }
      const old = JSON.parse(NodeFS.readFileSync(file, "utf8"));
      const next = {};
      for (const [key, value] of Object.entries(old)) {
        if (!keyMap.has(key)) continue;
        next[keyMap.get(key)] = rebrandValue(value);
      }
      // Newly introduced source keys get English until someone translates them.
      for (const key of Object.keys(newEnglish)) {
        if (!Object.hasOwn(next, key)) {
          next[key] = newEnglish[key];
          console.warn(
            `${appDir}/${locale}: needs translation for ${JSON.stringify(newEnglish[key])}`,
          );
        }
      }
      // Keep the order of the old catalog; new keys go last.
      const ordered = {};
      for (const key of keyMap.values()) if (Object.hasOwn(next, key)) ordered[key] = next[key];
      for (const key of Object.keys(next))
        if (!Object.hasOwn(ordered, key)) ordered[key] = next[key];
      write(file, ordered);
      if (!sameJson(ordered, old))
        changedFiles.push(`${appDir}/src/i18n/translations/${locale}.json`);
    }
  } finally {
    NodeFS.rmSync(tmp, { recursive: true, force: true });
  }
}

// Old English for every catalog, read before the source is rewritten.
const oldEnglishByApp = {};
for (const appDir of appDirs) {
  const file = NodePath.join(root, appDir, "src/i18n/translations/en.json");
  if (NodeFS.existsSync(file))
    oldEnglishByApp[appDir] = JSON.parse(NodeFS.readFileSync(file, "utf8"));
}

const files = listFiles();
for (const file of files) {
  if (isSourceFile(file)) rewriteSource(file);
}

if (!checkOnly) {
  for (const appDir of appDirs) {
    if (oldEnglishByApp[appDir]) migrateCatalogs(appDir, oldEnglishByApp[appDir]);
  }
}

const unique = (list) => [...new Set(list)];
console.log(
  `${checkOnly ? "Would change" : "Changed"} ${unique(changedFiles).length} files, ${changedLines.length} source lines.`,
);
if (checkOnly && changedLines.length > 0) process.exitCode = 1;
