import { describe, expect, it } from "vite-plus/test";

import { buildFigureDocument } from "./figure.ts";

describe("buildFigureDocument", () => {
  it("blocks network loads ahead of the fragment", () => {
    const page = buildFigureDocument('<img src="https://example.com/pixel.png">');
    const policy = page.indexOf("default-src 'none'");
    expect(policy).toBeGreaterThan(-1);
    expect(policy).toBeLessThan(page.indexOf("example.com/pixel.png"));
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
