import { forwardRef, type CSSProperties, type ReactNode } from "react";
import type { DomProps } from "../../../component-dom";
import { Sheet } from "../../../facet/primitives/overlay";
import { legacyLogic, warnClassic } from "../legacy";

export type WithBlindProps = DomProps & {
  open: boolean;
  /** Label of the region, e.g. "Detail: Quick add"; it is the panel's title. */
  label: string;
  children: ReactNode;
  /** Esc, the scrim and the close button go back exactly one level. */
  onClose?: () => void;
  /** Width of the blind; the sheet width role by default. */
  width?: number | string;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithBlindProps`. */
export type BlindProps = WithBlindProps;

/**
 * Detail from the inline end, drawn by the current `Sheet` with `side="right"`. The ref
 * addresses the panel.
 *
 * @deprecated Use `Sheet` from `@facet-tools/ui` with `side="right"`.
 */
export const BlindControl = forwardRef<HTMLElement, WithBlindProps>(function BlindControl(
  { open, label, children, onClose, width, style, ...rest },
  ref,
) {
  warnClassic("BlindControl", 'Sheet side="right"');
  return (
    <Sheet
      ref={ref}
      side="right"
      open={open}
      title={label}
      onOpenChange={onClose ? (next) => next || onClose() : undefined}
      {...{ style: width != null ? { width, maxWidth: "100%", ...style } : style }}
      {...rest}
    >
      {children}
    </Sheet>
  );
});

/** @deprecated Use `Sheet` from `@facet-tools/ui` with `side="right"`. */
export const Blind = BlindControl;

/** @deprecated Use `Sheet` from `@facet-tools/ui` with `side="right"`. */
export const withBlindLogic = legacyLogic("withBlindLogic", "BlindControl", BlindControl);
