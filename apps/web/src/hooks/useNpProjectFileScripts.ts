import {
  NP_PROJECT_FILE_NAME,
  type EnvironmentId,
  type NpProjectFile,
  type NpProjectFileScript,
} from "@np-code/contracts";
import { parseNpProjectFile } from "@np-code/shared/npProjectFile";

import { useProjectFileQuery } from "~/components/files/projectFilesQueryState";

const NO_SCRIPTS: ReadonlyArray<NpProjectFileScript> = [];

export interface NpProjectFileState {
  status: "loading" | "missing" | "invalid" | "valid";
  file: NpProjectFile | null;
  scripts: ReadonlyArray<NpProjectFileScript>;
  refresh: () => void;
}

export function useNpProjectFileState(
  environmentId: EnvironmentId,
  cwd: string | null,
): NpProjectFileState {
  const query = useProjectFileQuery(environmentId, cwd ?? "", NP_PROJECT_FILE_NAME, cwd !== null);
  const contents = query.data && !query.data.truncated ? query.data.contents : null;
  const isPending = query.isPending;
  const refresh = query.refresh;
  if (contents === null) {
    return {
      status: isPending ? "loading" : "missing",
      file: null,
      scripts: NO_SCRIPTS,
      refresh,
    } as const;
  }
  const file = parseNpProjectFile(contents);
  if (file === null) {
    return { status: "invalid", file: null, scripts: NO_SCRIPTS, refresh } as const;
  }
  return { status: "valid", file, scripts: file.scripts ?? NO_SCRIPTS, refresh } as const;
}
