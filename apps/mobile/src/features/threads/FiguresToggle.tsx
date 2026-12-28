import { useAtomValue } from "@effect/atom-react";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import { useGT } from "gt-react-native";
import { View } from "react-native";

import { SymbolView } from "../../components/ui/AppSymbol";
import { ComposerInlineControl } from "../../components/ComposerToolbar";
import { cn } from "../../lib/cn";
import { mobilePreferencesAtom, saveMobilePreferences } from "../../state/preferences";
import { useAtomCommand } from "../../state/use-atom-command";

/** Asks for the next messages to be answered with figures drawn in the reply. */
export function FiguresToggle(props: {
  readonly size: "regular" | "large";
  /** A resting composer keeps the button only while figures are on. */
  readonly showWhenOff: boolean;
}) {
  const gt = useGT();
  const preferences = useAtomValue(mobilePreferencesAtom);
  const save = useAtomCommand(saveMobilePreferences);
  const enabled = AsyncResult.isSuccess(preferences) && preferences.value.figuresEnabled === true;
  if (!enabled && !props.showWhenOff) return null;
  return (
    <ComposerInlineControl
      size={props.size}
      // Filled like a selected chip: a tint alone is too faint to read as on.
      renderIcon={(iconSize) => (
        <View
          className={cn("items-center justify-center rounded-full", enabled && "bg-primary")}
          style={{ width: iconSize + 12, height: iconSize + 12 }}
        >
          <SymbolView
            name="chart.bar.xaxis"
            size={iconSize}
            tintColorClassName={enabled ? "accent-primary-foreground" : "accent-icon-muted"}
            type="monochrome"
          />
        </View>
      )}
      label={gt`SmartUI`}
      accessibilityLabel={gt`Visual answers with SmartUI`}
      accessibilityHint={
        enabled
          ? gt`Visual answers are on. Tap to get text answers.`
          : gt`Answer visually with figures`
      }
      iconOnly
      showChevron={false}
      selected={enabled}
      onPress={() => void save({ figuresEnabled: !enabled })}
    />
  );
}
