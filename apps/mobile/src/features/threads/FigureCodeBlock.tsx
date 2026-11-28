import { buildFigureDocument, readFigureReply } from "@t3tools/shared/figure";
import { HTML_RENDER_MAX_FIT_HEIGHT, type HtmlRenderTheme } from "@t3tools/shared/htmlRender";
import { useGT } from "gt-react-native";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { WebView } from "react-native-webview";

import { copyTextWithHaptic } from "../../lib/copyTextWithHaptic";
import { themeColorWithAlpha } from "../../lib/mobileTheme";
import { CodeBlockHeaderButton } from "../../native/CodeBlockFrame";
import type { NativeMarkdownTextStyle } from "../../native/SelectableMarkdownText.types";
import { useOpenPullRequest } from "../../native/useOpenPullRequest";
import { postTheme, useHtmlRenderTheme } from "./HtmlRenderWebView";

const INITIAL_HEIGHT = 240;
const MAX_MEASURED_HEIGHTS = 200;

// So a figure the feed scrolls back into view opens at the height it had.
const measuredHeights = new Map<string, number>();

function rememberHeight(code: string, height: number) {
  measuredHeights.delete(code);
  measuredHeights.set(code, height);
  if (measuredHeights.size > MAX_MEASURED_HEIGHTS) {
    const oldest = measuredHeights.keys().next().value;
    if (oldest !== undefined) measuredHeights.delete(oldest);
  }
}

const HEIGHT_MESSAGE_TYPE = "t3-figure-height";
const REPLY_AFTER_TAP_MS = 1000;

// The page's own height reporter posts to a parent frame, which a WebView does not have.
const HEIGHT_SCRIPT = `(function(){var last;function report(){var d=document.documentElement,h=Math.ceil(d.getBoundingClientRect().height);if(!h||h===last)return;last=h;window.ReactNativeWebView.postMessage(JSON.stringify({type:${JSON.stringify(HEIGHT_MESSAGE_TYPE)},height:h}));}report();new ResizeObserver(report).observe(document.documentElement);addEventListener("load",report);})();true;`;

function parseMessage(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

function readHeightMessage(message: unknown): number | null {
  return typeof message === "object" &&
    message !== null &&
    "type" in message &&
    message.type === HEIGHT_MESSAGE_TYPE &&
    "height" in message &&
    typeof message.height === "number" &&
    Number.isFinite(message.height) &&
    message.height > 0
    ? message.height
    : null;
}

function FigureWebView(props: {
  readonly code: string;
  readonly title: string;
  readonly onReply: ((text: string) => void) | undefined;
}) {
  const theme = useHtmlRenderTheme();
  const openLink = useOpenPullRequest();
  // Later theme changes reach the loaded page by message, so it never reloads for them.
  const [initialTheme] = useState(theme);
  const [height, setHeight] = useState(() => measuredHeights.get(props.code) ?? INITIAL_HEIGHT);
  const [generation, setGeneration] = useState(0);
  const webView = useRef<WebView<object>>(null);
  const shownTheme = useRef<HtmlRenderTheme | null>(null);
  // The figure's own script can post at any time, so a reply counts only right after a tap on it.
  const tappedAt = useRef(0);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- posts theme changes into the already loaded WebView
  useEffect(() => {
    if (shownTheme.current === null || shownTheme.current === theme) return;
    shownTheme.current = theme;
    postTheme(webView.current, theme);
  }, [theme]);
  const restart = () => {
    shownTheme.current = null;
    setGeneration((value) => value + 1);
  };
  return (
    <View
      style={{ height: Math.min(height, HTML_RENDER_MAX_FIT_HEIGHT) }}
      // A scroll cancels the touch, so only a tap ends here.
      onTouchEnd={() => {
        tappedAt.current = Date.now();
      }}
    >
      <WebView<object>
        key={generation}
        ref={webView}
        source={{ html: buildFigureDocument(props.code, initialTheme) }}
        accessibilityLabel={props.title}
        style={{ flex: 1, backgroundColor: "transparent" }}
        // Every URL reaches the check below; an unlisted one would open outside the app unasked.
        originWhitelist={["*"]}
        onShouldStartLoadWithRequest={(request) => request.url.startsWith("about:")}
        onOpenWindow={(event) => {
          const url = event.nativeEvent.targetUrl;
          if (/^https?:/i.test(url)) void openLink(url);
        }}
        scrollEnabled={height > HTML_RENDER_MAX_FIT_HEIGHT}
        bounces={false}
        overScrollMode="never"
        injectedJavaScript={HEIGHT_SCRIPT}
        onMessage={(event) => {
          const message = parseMessage(event.nativeEvent.data);
          const next = readHeightMessage(message);
          if (next !== null) {
            rememberHeight(props.code, next);
            setHeight(next);
            return;
          }
          const reply = readFigureReply(message);
          if (reply !== null && Date.now() - tappedAt.current < REPLY_AFTER_TAP_MS) {
            props.onReply?.(reply);
          }
        }}
        onLoadEnd={() => {
          shownTheme.current = theme;
          if (theme !== initialTheme) postTheme(webView.current, theme);
        }}
        onContentProcessDidTerminate={restart}
        onRenderProcessGone={restart}
      />
    </View>
  );
}

/** A reply's ```figure fence, drawn in place with a toggle back to the source. */
export function FigureCodeBlock(props: {
  readonly code: string;
  readonly pending: boolean;
  readonly textStyle: NativeMarkdownTextStyle;
  readonly onReply: ((text: string) => void) | undefined;
}) {
  const gt = useGT();
  const [showCode, setShowCode] = useState(false);
  const { code, textStyle } = props;
  const secondaryColor = themeColorWithAlpha(textStyle.codeColor, 0.6);
  if (props.pending) {
    return (
      <View style={[styles.pending, { borderColor: textStyle.dividerColor }]}>
        <Text style={{ color: secondaryColor, fontSize: textStyle.fontSize * 0.85 }}>
          {gt("Drawing figure…")}
        </Text>
      </View>
    );
  }
  return (
    <View>
      <View style={styles.actions}>
        <CodeBlockHeaderButton
          icon={showCode ? "chart.bar.xaxis" : "chevron.left.forwardslash.chevron.right"}
          label={showCode ? gt("Show figure") : gt("Show code")}
          textStyle={textStyle}
          onPress={() => setShowCode((value) => !value)}
        />
        <CodeBlockHeaderButton
          icon="doc.on.doc"
          label={gt("Copy code")}
          textStyle={textStyle}
          onPress={() => copyTextWithHaptic(code)}
        />
      </View>
      {showCode || code.trim().length === 0 ? (
        <ScrollView horizontal>
          <Text
            selectable
            style={{
              color: textStyle.codeColor,
              fontFamily: textStyle.monoFontFamily,
              fontSize: textStyle.fontSize * 0.85,
            }}
          >
            {code}
          </Text>
        </ScrollView>
      ) : (
        <FigureWebView code={code} title={gt("Figure")} onReply={props.onReply} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 14, paddingVertical: 4 },
  pending: {
    height: 96,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
