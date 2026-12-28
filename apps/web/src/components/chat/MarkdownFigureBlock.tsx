import { buildFigureDocument } from "@t3tools/shared/figure";
import { HTML_RENDER_MAX_FIT_HEIGHT } from "@t3tools/shared/htmlRender";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useGT } from "gt-react";
import { CodeIcon, PresentationIcon } from "lucide-react";
import { use, useState, type ReactNode } from "react";

import { useHtmlRenderTheme } from "~/hooks/useHtmlRenderTheme";

import { HtmlRenderDocument } from "../files/BrowserDocumentFrame";
import { Button } from "../ui/button";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { MarkdownCodeBlock } from "./MarkdownCodeBlock";
import { findRevealRef, MarkdownFindContext } from "./markdownFindContext";

const INITIAL_HEIGHT = 240;
const MAX_MEASURED_HEIGHTS = 200;

// So a figure the timeline scrolls back into view opens at the height it had.
const measuredHeights = new Map<string, number>();

function rememberHeight(code: string, height: number) {
  measuredHeights.delete(code);
  measuredHeights.set(code, height);
  if (measuredHeights.size > MAX_MEASURED_HEIGHTS) {
    const oldest = measuredHeights.keys().next().value;
    if (oldest !== undefined) measuredHeights.delete(oldest);
  }
}

function FigureFrame({
  code,
  title,
  threadRef,
  onReply,
}: {
  code: string;
  title: string;
  threadRef: ScopedThreadRef | undefined;
  onReply: ((text: string) => void) | undefined;
}) {
  const theme = useHtmlRenderTheme();
  // Later theme changes reach the loaded page by message, so the frame never reloads for them.
  const [initialTheme] = useState(theme);
  const [height, setHeight] = useState(() => measuredHeights.get(code) ?? INITIAL_HEIGHT);
  return (
    <div style={{ height }}>
      <HtmlRenderDocument
        key={code}
        srcDoc={buildFigureDocument(code, initialTheme)}
        title={title}
        threadRef={threadRef}
        className="block size-full"
        onReply={onReply}
        onContentHeight={(contentHeight) => {
          const next = Math.min(Math.ceil(contentHeight), HTML_RENDER_MAX_FIT_HEIGHT);
          rememberHeight(code, next);
          setHeight(next);
        }}
      />
    </div>
  );
}

export function MarkdownFigureBlock({
  code,
  fenceTitle,
  theme,
  isStreaming,
  threadRef,
  onReply,
  children,
}: {
  code: string;
  fenceTitle: string | null;
  theme: "light" | "dark";
  isStreaming: boolean;
  threadRef: ScopedThreadRef | undefined;
  onReply: ((text: string) => void) | undefined;
  children: ReactNode;
}) {
  const gt = useGT();
  const [showCode, setShowCode] = useState(false);
  const searching = use(MarkdownFindContext);
  const sourceRevealRef = findRevealRef(() => setShowCode(true));
  const showFigure = !showCode && code.trim().length > 0;
  if (showFigure && isStreaming) {
    return (
      <div className="my-[0.65rem] flex h-24 items-center justify-center rounded-xl border border-border/70 text-muted-foreground text-xs">
        {gt`Drawing figure…`}
      </div>
    );
  }
  const toggleLabel = showCode ? gt`Show figure` : gt`Show code`;
  return (
    <MarkdownCodeBlock
      code={code}
      language="figure"
      fenceTitle={fenceTitle}
      theme={theme}
      isStreaming={isStreaming}
      canWrap={!showFigure}
      diagram={showFigure}
      viewToggle={
        <SharedTooltipTrigger
          render={
            <Button
              type="button"
              variant="ghost-muted"
              size="icon-xs"
              onClick={() => setShowCode((value) => !value)}
              aria-label={toggleLabel}
            />
          }
          label={toggleLabel}
        >
          {showCode ? <PresentationIcon className="size-3" /> : <CodeIcon className="size-3" />}
        </SharedTooltipTrigger>
      }
    >
      {showFigure ? (
        <>
          <FigureFrame
            code={code}
            title={fenceTitle ?? gt`Figure`}
            threadRef={threadRef}
            onReply={onReply}
          />
          {searching ? (
            <pre ref={sourceRevealRef} hidden aria-hidden>
              {code}
            </pre>
          ) : null}
        </>
      ) : (
        children
      )}
    </MarkdownCodeBlock>
  );
}
