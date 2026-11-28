import { describe, expect, it } from "vite-plus/test";

import { buildFigureDocument, readFigureReply } from "./figure.ts";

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
