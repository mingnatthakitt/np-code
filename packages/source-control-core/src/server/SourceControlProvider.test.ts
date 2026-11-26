import { assert, it } from "@effect/vitest";

import {
  repositoryPathFromRemoteUrl,
  transportSafeSourceControlErrorValue,
} from "./SourceControlProvider.ts";

it("removes URL credentials, query parameters, and fragments from error transport values", () => {
  assert.strictEqual(
    transportSafeSourceControlErrorValue(
      "https://user:secret@example.test/org/repo/pull/42?token=secret#discussion",
    ),
    "https://example.test/org/repo/pull/42",
  );
});

it.each([
  ["git@github.com:NpCode/npcode.git", "NpCode/npcode"],
  ["github.com:NpCode/npcode.git", "NpCode/npcode"],
  ["gitlab.com:NpCode/platform/npcode", "NpCode/platform/npcode"],
  ["https://github.com/NpCode/npcode.git", "NpCode/npcode"],
  ["https://github.com/NpCode/npcode.git?view=compact", "NpCode/npcode"],
  ["https://github.com/NpCode/npcode.git#section", "NpCode/npcode"],
  ["C:/repos/npcode", null],
])("reads the repository path of %s", (remoteUrl, expected) => {
  assert.strictEqual(repositoryPathFromRemoteUrl(remoteUrl), expected);
});
