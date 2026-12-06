import { forwardRef, type CSSProperties } from "react";
import type { DomProps } from "../../../component-dom";
import { deprecatedProp } from "../../../component-state";
import type { Meaning } from "../../../design-system/tokens";
import { Meter } from "../../../facet/primitives/display";
import { cx, intentTone, legacyLogic, warnClassic } from "../legacy";

export type WithBarProps = DomProps & {
  /** Plain text for screen readers, e.g. "31 of 38 promises with a mapped test". */
  label: string;
  /** Reached value. */
  value: number;
  /** Reference size. `0` yields an empty bar instead of a division by zero. */
  total: number;
  tone?: Meaning;
  /** @deprecated Use tone. */
  meaning?: Meaning;
  /** Up to 3 px draws the thin meter, more the regular one. */
  height?: number;
  /** A complete bar is coloured ok automatically. */
  autoComplete?: boolean;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithBarProps`. */
export type BarProps = WithBarProps;

const METER_TONE = { signal: "signal", ok: "ok", plan: "plan" } as const;

/**
 * Share bar for a value out of a total, drawn by `Meter`.
 *
 * @deprecated Use `Meter` from `@facet-tools/ui` with `value={reached / total}`.
 */
export const BarControl = forwardRef<HTMLDivElement, WithBarProps>(function BarControl(
  {
    value,
    total,
    tone: givenTone,
    meaning: legacyName,
    height = 3,
    autoComplete = true,
    className,
    ...rest
  },
  ref,
) {
  warnClassic("BarControl", "Meter");
  const meaning =
    deprecatedProp("BarControl", "meaning", "tone", givenTone, legacyName) ?? "signal";
  const share = total > 0 ? Math.min(value, total) / total : 0;
  const tone = intentTone(autoComplete && total > 0 && value >= total ? "ok" : meaning);
  const meterTone = tone === "neutral" || tone === "bad" ? undefined : METER_TONE[tone];
  return (
    <Meter
      ref={ref}
      value={Math.max(0, share)}
      tone={meterTone ?? "ok"}
      thin={height <= 3}
      className={cx(!meterTone && `t-meter--${tone}`, className)}
      {...rest}
    />
  );
});

/** @deprecated Use `Meter` from `@facet-tools/ui`. */
export const Bar = BarControl;

/** @deprecated Use `Meter` from `@facet-tools/ui`. */
export const withBarLogic = legacyLogic("withBarLogic", "BarControl", BarControl);
