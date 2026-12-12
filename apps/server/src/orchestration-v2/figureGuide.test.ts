import { describe, expect, it } from "@effect/vitest";

import { FIGURE_GUIDE } from "./figureGuide.ts";

describe("FIGURE_GUIDE", () => {
  it("keeps the figure templates and adds free drawing for what no template fits", () => {
    for (const part of [
      "## Diagrams with connectors",
      "## Charts",
      "## Dashboards",
      "## Trips, plans and schedules",
      "## Free drawing",
      "Match the figure to the subject",
    ]) {
      expect(FIGURE_GUIDE).toContain(part);
    }
  });
});
