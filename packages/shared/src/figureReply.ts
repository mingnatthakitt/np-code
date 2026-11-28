const asWholeLines = (text: string) =>
  `\n${text
    .split("\n")
    .map((line) => line.trim())
    .join("\n")}\n`;

/**
 * What a figure's reply option adds to a draft, on lines of its own, or null when the draft
 * already has it that way.
 */
export function figureReplyToAppend(draft: string, reply: string): string | null {
  if (asWholeLines(draft).includes(asWholeLines(reply))) return null;
  return draft === "" || draft.endsWith("\n") ? reply : `\n${reply}`;
}
