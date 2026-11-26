import { expect } from "e2e";

import { test, WEB } from "./np-code.ts";

test("An invalid host filter keeps the Issues page open", WEB, async ({ np, app, browser }) => {
  await np.project("demo");
  await np.open("/issues?host=true");

  await app.screenshot("issues-invalid-host");
  await expect(browser.locator("h1")).toHaveText("Issues");
});
