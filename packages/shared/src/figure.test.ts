import { describe, expect, it } from "vite-plus/test";

import { EXPRESSION_SCRIPT } from "./explorer.ts";
import { buildFigureDocument, readFigureReply } from "./figure.ts";

const parse = new Function(`${EXPRESSION_SCRIPT};return compile;`)() as (
  source: string,
) => (scope: Record<string, number>) => number;

describe("explorer formulas", () => {
  it.each([
    ["-x^2", -9],
    ["2^3^2", 512],
    ["2^-1", 0.5],
    ["1 + 2*x - x/3", 6],
    ["if(x==3, ln(e), 0)", 1],
    ["max(x, 4) \u2212 min(x, 4)", 1],
    ["(x>2) * (x<=3)", 1],
    ["mod(-1, x)", 2],
    ["clamp(x*5, 0, 10)", 10],
    ["hypot(x, 4)", 5],
    ["atan2(0, -1) / pi", 1],
  ])("reads %s", (source, expected) => {
    expect(parse(source)({ x: 3 })).toBe(expected);
  });

  it.each(["constructor", "alert(1)", "x.y", "toString()", "__proto__", "2x", "(1", ""])(
    "rejects %s",
    (source) => {
      expect(() => parse(source)({ x: 1 })).toThrow("Cannot read formula");
    },
  );
});

describe("buildFigureDocument", () => {
  it("blocks network loads ahead of the fragment", () => {
    const page = buildFigureDocument('<img src="https://example.com/pixel.png">');
    const policy = page.indexOf("default-src 'none'");
    expect(policy).toBeGreaterThan(-1);
    expect(policy).toBeLessThan(page.indexOf("example.com/pixel.png"));
  });

  it("opens the network only for Wikipedia summaries and Wikimedia images", () => {
    const page = buildFigureDocument("<p>hi</p>");
    const policy = /http-equiv="Content-Security-Policy" content="([^"]*)"/.exec(page)?.[1];
    const remote = policy
      ?.split("; ")
      .flatMap((directive) =>
        directive
          .split(" ")
          .flatMap((source) =>
            source.startsWith("https:") ? [`${directive.split(" ")[0]} ${source}`] : [],
          ),
      );
    expect(remote).toEqual([
      "img-src https://thumb.wikimedia.org",
      "img-src https://upload.wikimedia.org",
      "connect-src https://en.wikipedia.org/api/rest_v1/page/summary/",
    ]);
    expect(page).toContain('<meta name="referrer" content="no-referrer">');
  });

  it("paints the given theme before the frame has been messaged", () => {
    const page = buildFigureDocument("<p>hi</p>", {
      appearance: "light",
      variables: { "--background": "#fefefe" },
    });
    expect(page).toContain(":root{color-scheme:light;--background:#fefefe;}");
    expect(page).not.toContain("prefers-color-scheme");
  });

  it.each([
    '<meta http-equiv="refresh" content="0;url=https://example.com/">',
    "<META HTTP-EQUIV=refresh CONTENT=0;url=https://example.com/>",
    '<meta\nhttp-equiv="refresh" content="0;url=https://example.com/"',
  ])("keeps a fragment from adding %s", (tag) => {
    expect(buildFigureDocument(tag).split("<body>")[1]).not.toMatch(/<meta/i);
  });

  it("keeps replacement patterns in a fragment literal", () => {
    expect(buildFigureDocument("<p>$& $' $1</p>")).toContain("<p>$& $' $1</p>");
  });
});

describe("readFigureReply", () => {
  it("reads the text of a reply request", () => {
    expect(readFigureReply({ type: "t3-figure-reply", text: "  Start task C.\n" })).toBe(
      "Start task C.",
    );
  });

  it.each([
    ["another message", { type: "t3-html-render-height", height: 10 }],
    ["blank text", { type: "t3-figure-reply", text: "  " }],
    ["text that is not a string", { type: "t3-figure-reply", text: 4 }],
    ["oversized text", { type: "t3-figure-reply", text: "x".repeat(2001) }],
    ["nothing", null],
  ])("ignores %s", (_, message) => {
    expect(readFigureReply(message)).toBeNull();
  });
});
