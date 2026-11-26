import { expect } from "e2e";

import { test, WEB } from "./np-code.ts";

test(
  "A seeded thread opens by its link and shows its history",
  WEB,
  async ({ np, app, screen }) => {
    const project = await np.project("demo");
    const thread = await np.thread({
      project,
      title: "Earlier work",
      messages: ["first", "second"],
    });
    await np.open(thread);

    await expect(screen.getByText("second fixture turn complete", { exact: false })).toBeVisible();
    await app.screenshot("thread");
  },
);
