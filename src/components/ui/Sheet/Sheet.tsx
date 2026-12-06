import { forwardRef, type CSSProperties, type ReactNode } from "react";
import type { DomProps } from "../../../component-dom";
import { Sheet as CurrentSheet } from "../../../facet/primitives/overlay";
import { legacyLogic, warnClassic } from "../legacy";

export type WithSheetProps = DomProps & {
  open: boolean;
  /** Label of the area, e.g. "Register"; it is the sheet's title. */
  label: string;
  children: ReactNode;
  /** Esc, the scrim and the close button go back exactly one level. */
  onClose?: () => void;
  /** Height of the register, e.g. `"86%"`; the content's height by default. */
  height?: string;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithSheetProps`. */
export type SheetProps = WithSheetProps;

/**
 * Register from below, drawn by the current `Sheet` with `side="bottom"`. The ref addresses the
 * panel.
 *
 * @deprecated Use `Sheet` from `@facet-tools/ui` with `side="bottom"`.
 */
export const SheetControl = forwardRef<HTMLElement, WithSheetProps>(function SheetControl(
  { open, label, children, onClose, height, style, ...rest },
  ref,
) {
  warnClassic("SheetControl", 'Sheet side="bottom"');
  return (
    <CurrentSheet
      ref={ref}
      side="bottom"
      open={open}
      title={label}
      onOpenChange={onClose ? (next) => next || onClose() : undefined}
      {...{ style: height ? { height, ...style } : style }}
      {...rest}
    >
      {children}
    </CurrentSheet>
  );
});

/** @deprecated Use `Sheet` from `@facet-tools/ui` with `side="bottom"`. */
export const Sheet = SheetControl;

/** @deprecated Use `Sheet` from `@facet-tools/ui` with `side="bottom"`. */
export const withSheetLogic = legacyLogic("withSheetLogic", "SheetControl", SheetControl);
