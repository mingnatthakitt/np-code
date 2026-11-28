import type { OrchestrationMessageContext } from "@t3tools/contracts";
import { AsyncResult } from "effect/reactivity";

import { appAtomRegistry } from "./atom-registry";
import { mobilePreferencesAtom } from "./preferences";

/** The context to send with a message, asking for figures when the toggle is on. */
export function withFigureRequest(
  context: OrchestrationMessageContext | undefined,
  enabled: boolean = readFiguresEnabled(),
): OrchestrationMessageContext | undefined {
  return enabled ? { version: 1, records: context?.records ?? [], visualReply: true } : context;
}

function readFiguresEnabled(): boolean {
  const preferences = appAtomRegistry.get(mobilePreferencesAtom);
  return AsyncResult.isSuccess(preferences) && preferences.value.figuresEnabled === true;
}
