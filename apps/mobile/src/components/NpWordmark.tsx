import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);

export function NpWordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const aspectRatio = 93 / 56.4;
  return (
    <Svg
      accessibilityLabel="np-code"
      height={props.height}
      width={props.height * aspectRatio}
      viewBox="17.5 35.6 93 56.4"
    >
      <ThemedPath
        d="M17.5 36H29.5V40.6C32.4 37.4 36.4 35.6 41 35.6C51 35.6 57.5 42.4 57.5 53V78H45.5V54.6C45.5 49.4 42.6 46.4 38 46.4C32.9 46.4 29.5 50 29.5 55.6V78H17.5ZM68.5 36H80.5V40.4C83.6 37.3 87.8 35.6 92.8 35.6C103.2 35.6 110.5 44.4 110.5 57C110.5 69.6 103.2 78.4 92.8 78.4C87.8 78.4 83.6 76.7 80.5 73.6V92H68.5ZM89.4 46.4C84.2 46.4 80.5 50.8 80.5 57C80.5 63.2 84.2 67.6 89.4 67.6C94.7 67.6 98.5 63.2 98.5 57C98.5 50.8 94.7 46.4 89.4 46.4Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
    </Svg>
  );
}
