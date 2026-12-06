import { forwardRef, type CSSProperties } from "react";
import type { DomProps } from "../../../component-dom";
import { deprecatedProp } from "../../../component-state";
import type { Meaning } from "../../../design-system/tokens";
import { Dot as CurrentDot } from "../../../facet/primitives/controls";
import { cx, intentTone, legacyLogic, warnClassic } from "../legacy";

export type WithDotProps = DomProps & {
  tone?: Meaning;
  /** @deprecated Use tone. */
  meaning?: Meaning;
  /** Diameter in pixels; the dot size role by default. */
  size?: number;
  /** Hollow instead of filled — for "planned" or "not backed". */
  hollow?: boolean;
  /** Plain text for screen readers, e.g. "overdue". Without it the dot is decoration. */
  label?: string;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithDotProps`. */
export type DotProps = WithDotProps;

/**
 * State dot drawn by the current `Dot`. It never stands alone: rank, weight or a word beside it
 * carry the same statement a second time.
 *
 * @deprecated Use `Dot` from `@facet-tools/ui`.
 */
export const DotControl = forwardRef<HTMLSpanElement, WithDotProps>(function DotControl(
  { tone: givenTone, meaning: legacyName, size, hollow, label, className, style, ...rest },
  ref,
) {
  warnClassic("DotControl", "Dot");
  const meaning =
    deprecatedProp("DotControl", "meaning", "tone", givenTone, legacyName) ?? "neutral";
  return (
    <CurrentDot
      ref={ref}
      tone={intentTone(meaning)}
      className={cx(hollow && "t-dot--hollow", className)}
      {...{ style: size != null ? { width: size, height: size, ...style } : style }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      {...rest}
    />
  );
});

/** @deprecated Use `Dot` from `@facet-tools/ui`. */
export const Dot = DotControl;

/** @deprecated Use `Dot` from `@facet-tools/ui`. */
export const withDotLogic = legacyLogic("withDotLogic", "DotControl", DotControl);
