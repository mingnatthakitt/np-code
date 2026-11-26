import {
  NP_PROJECT_FILE_NAME,
  type EnvironmentId,
  type ProjectReadFileResult,
  type NpProjectFile,
} from "@np-code/contracts";
import { parseNpProjectFile } from "@np-code/shared/npProjectFile";
import { executeAtomQuery } from "@np-code/client-runtime/state/runtime";
import { AsyncResult } from "effect/reactivity";

import {
  getProjectFileQueryAtom,
  resolveProjectFileQueryData,
} from "~/components/files/projectFilesQueryState";
import { appAtomRegistry } from "~/rpc/atomRegistry";

function toNpProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
  result: ProjectReadFileResult | null,
): NpProjectFile | null {
  const data = resolveProjectFileQueryData(
    environmentId,
    workspaceRoot,
    NP_PROJECT_FILE_NAME,
    result,
  );
  if (data === null || data.exists === false || data.truncated) return null;
  return parseNpProjectFile(data.contents);
}

export async function readNpProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
  signal?: AbortSignal,
): Promise<NpProjectFile | null> {
  const result = await executeAtomQuery(
    appAtomRegistry,
    getProjectFileQueryAtom(environmentId, workspaceRoot, NP_PROJECT_FILE_NAME),
    { reportDefect: false, reportFailure: false, signal },
  );
  return toNpProjectFile(
    environmentId,
    workspaceRoot,
    result._tag === "Success" ? result.value : null,
  );
}

/** The project's np-code.json from an earlier read, or `undefined` when none has loaded yet. */
export function peekNpProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
): NpProjectFile | null | undefined {
  const result = appAtomRegistry.get(
    getProjectFileQueryAtom(environmentId, workspaceRoot, NP_PROJECT_FILE_NAME),
  );
  return AsyncResult.isSuccess(result)
    ? toNpProjectFile(environmentId, workspaceRoot, result.value)
    : undefined;
}
