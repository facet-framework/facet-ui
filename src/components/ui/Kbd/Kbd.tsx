import { forwardRef, type CSSProperties } from "react";
import type { DomProps } from "../../../component-dom";
import { useText } from "../../../facet/i18n/TextProvider";
import { Kbd as CurrentKbd } from "../../../facet/primitives/controls";
import { legacyLogic, warnClassic } from "../legacy";

export type WithKbdProps = DomProps & {
  /** Shortcut as a string (`"⌘K"`) or a sequence (`["Esc"]`). */
  keys: string | string[];
  /** Own plain words; otherwise they are built from the keys. */
  label?: string;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithKbdProps`. */
export type KbdProps = WithKbdProps;

const SPOKEN = {
  "⌘": "elements.kbd.command",
  "⇧": "elements.kbd.shift",
  "⌥": "elements.kbd.option",
  "↑": "elements.kbd.up",
  "↓": "elements.kbd.down",
  "→": "elements.kbd.right",
  "←": "elements.kbd.left",
} as const;

const isSpoken = (part: string): part is keyof typeof SPOKEN =>
  Object.prototype.hasOwnProperty.call(SPOKEN, part);

/**
 * Keyboard shortcut drawn by the current `Kbd`; special keys are read by their spoken names.
 *
 * @deprecated Use `Kbd` from `@facet-tools/ui` with an `aria-label`.
 */
export const KbdControl = forwardRef<HTMLElement, WithKbdProps>(function KbdControl(
  { keys, label, ...rest },
  ref,
) {
  warnClassic("KbdControl", "Kbd");
  const { t } = useText();
  const parts = Array.isArray(keys) ? keys : [...keys];
  const spoken =
    label ??
    parts
      .map((part) => (isSpoken(part) ? t(SPOKEN[part]) : part === "Esc" ? "Escape" : part))
      .join(" ");
  return (
    <CurrentKbd ref={ref} aria-label={spoken} {...rest}>
      {Array.isArray(keys) ? keys.join(" ") : keys}
    </CurrentKbd>
  );
});

/** @deprecated Use `Kbd` from `@facet-tools/ui`. */
export const Kbd = KbdControl;

/** @deprecated Use `Kbd` from `@facet-tools/ui`. */
export const withKbdLogic = legacyLogic("withKbdLogic", "KbdControl", KbdControl);
