import type { OrchestrationMessageContext } from "@t3tools/contracts";

import { isSlashCommandMessage } from "./ContextHandoffDelivery.ts";
import { FIGURE_GUIDE } from "./figureGuide.ts";
import { isProviderCommand } from "./runOutput.ts";

/** The provider's copy of a message's text, asking for a visual when the sender turned that on. */
export const withVisualReplyInstructions = (
  message: {
    readonly role: string;
    readonly text: string;
    readonly attachments?: ReadonlyArray<unknown> | undefined;
    readonly context?: OrchestrationMessageContext | undefined;
  },
  providerText: string,
): string =>
  message.context?.visualReply !== true ||
  isSlashCommandMessage(message) ||
  isProviderCommand(message)
    ? providerText
    : `${providerText}\n\n${FIGURE_GUIDE}`;
