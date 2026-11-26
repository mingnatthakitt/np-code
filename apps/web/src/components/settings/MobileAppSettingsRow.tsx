import { T, useGT } from "gt-react";

import { MOBILE_BUILD_GUIDE_URL } from "../../branding";
import { Button } from "../ui/button";
import { SettingsRow } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";

export function MobileAppSettingsRow() {
  const searchableSetting = useSearchableSetting();
  const gt = useGT();
  return (
    <SettingsRow
      {...searchableSetting("mobile-app")}
      description={gt("np-code is not in any app store. You can build the mobile app from source.")}
      control={
        <Button
          size="sm"
          variant="outline"
          render={<a href={MOBILE_BUILD_GUIDE_URL} target="_blank" rel="noreferrer noopener" />}
        >
          <T>Build guide</T>
        </Button>
      }
    />
  );
}
