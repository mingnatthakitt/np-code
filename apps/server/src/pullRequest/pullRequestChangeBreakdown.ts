import type { PullRequestChangeBreakdown } from "@np-code/contracts";
import { summarizeChangedFiles } from "@np-code/shared/changedFileKind";
import type { ProviderFileStats } from "@np-code/source-control-core/server/PullRequestProvider";

export function toChangeBreakdown(stats: ProviderFileStats): PullRequestChangeBreakdown {
  if (stats.truncated) return null;
  return summarizeChangedFiles(stats.files);
}
