import { forwardRef, type Ref } from "react";
import { useControllableValue } from "../../component-state";
import { type DomProps } from "../../component-dom";
import { useText } from "../i18n/TextProvider";
import { Button } from "../primitives/controls";

export type ColorMode = "dark" | "light";

export type ModeSwitchProps = DomProps & {
  mode?: ColorMode;
  defaultMode?: ColorMode;
  onModeChange?: (mode: ColorMode) => void;
  /** The switch's name; "Dark mode" from the text catalogue by default. It names the on state. */
  label?: string;
  /** Shows the name beside the icon, e.g. in the foot of `MoreSheet`. */
  showLabel?: boolean;
  size?: "default" | "small";
};

/**
 * The switch between dark and light. It is a switch with a fixed name, "Dark mode", that is on
 * in dark mode, so a screen reader announces the state rather than a name that changes with
 * every press. The icon shows the mode that is on: a moon in dark, a sun in light.
 */
export const ModeSwitch = forwardRef(ModeSwitchRender);

function ModeSwitchRender(
  {
    mode: givenMode,
    defaultMode = "dark",
    onModeChange,
    label,
    showLabel,
    size = "default",
    ...rest
  }: ModeSwitchProps,
  forwardedRef: Ref<HTMLButtonElement>,
) {
  const { t } = useText();
  const [mode, setMode] = useControllableValue(givenMode, defaultMode, onModeChange);
  const name = label ?? t("primitives.mode.dark");
  const dark = mode === "dark";
  return (
    <Button
      ref={forwardedRef}
      role="switch"
      aria-checked={dark}
      aria-label={showLabel ? undefined : name}
      title={showLabel ? undefined : name}
      variant="quiet"
      size={size}
      icon={dark ? "moon" : "sun"}
      onClick={() => setMode(dark ? "light" : "dark")}
      {...rest}
    >
      {showLabel ? name : null}
    </Button>
  );
}
