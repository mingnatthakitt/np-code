import {
  makeThreadTriageOutboxStore,
  ThreadTriageOutboxStorageError,
} from "@np-code/client-runtime/platform";
import * as Effect from "effect/Effect";

const KEY = "npcode:thread-triage-outbox";

/** In localStorage, so tabs share it and clearing the environment cache keeps unsynced changes. */
export const browserThreadTriageOutboxStore = makeThreadTriageOutboxStore((next) =>
  Effect.try({
    try: () => {
      const value = next(window.localStorage.getItem(KEY));
      if (value !== null) window.localStorage.setItem(KEY, value);
    },
    catch: (cause) => new ThreadTriageOutboxStorageError({ cause }),
  }),
);
