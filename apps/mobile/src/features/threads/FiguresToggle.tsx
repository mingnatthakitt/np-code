import { useAtomValue } from "@effect/atom-react";
import { AsyncResult } from "effect/reactivity";
import { useGT } from "gt-react-native";

import { ComposerInlineControl } from "../../components/ComposerToolbar";
import { mobilePreferencesAtom, saveMobilePreferences } from "../../state/preferences";
import { useAtomCommand } from "../../state/use-atom-command";

/** Asks for the next messages to be answered with figures drawn in the reply. */
export function FiguresToggle(props: { readonly size: "regular" | "large" }) {
  const gt = useGT();
  const preferences = useAtomValue(mobilePreferencesAtom);
  const save = useAtomCommand(saveMobilePreferences);
  const enabled = AsyncResult.isSuccess(preferences) && preferences.value.figuresEnabled === true;
  return (
    <ComposerInlineControl
      size={props.size}
      icon="chart.bar.xaxis"
      label={gt("Figures")}
      accessibilityLabel={gt("Visual answers with figures")}
      accessibilityHint={
        enabled
          ? gt("Visual answers are on. Tap to get text answers.")
          : gt("Answer visually with figures")
      }
      iconOnly
      showChevron={false}
      selected={enabled}
      onPress={() => void save({ figuresEnabled: !enabled })}
    />
  );
}
