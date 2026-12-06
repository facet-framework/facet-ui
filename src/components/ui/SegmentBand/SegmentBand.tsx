import { forwardRef, type CSSProperties } from "react";
import type { DomProps } from "../../../component-dom";
import { useText } from "../../../facet/i18n/TextProvider";
import type { ChartTone } from "../../../facet/primitives/charts";
import { ShareBar } from "../../../facet/primitives/proportion";
import { cx, legacyLogic, warnClassic } from "../legacy";

export type Segment = {
  key: string;
  label: string;
  value: number;
  /**
   * The colour as a role reference: `var(--t-intent-<tone>)`, `var(--t-series-<n>)` or
   * `var(--t-fg-muted)`. Any other value takes the next series colour.
   */
  color: string;
};

export type WithSegmentBandProps = DomProps & {
  segments: Segment[];
  /** Height in pixels; the share bar height role by default. */
  height?: number;
  /** Own plain words; otherwise they are built from the segments. */
  label?: string;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithSegmentBandProps`. */
export type SegmentBandProps = WithSegmentBandProps;

const INTENTS: readonly string[] = ["signal", "ok", "warn", "plan", "bad"];

/** The chart tone a classic colour reference stands for. */
function toneOf(color: string): ChartTone | undefined {
  const match = /^var\(--t-(intent|series)-([a-z0-9]+)\)$/.exec(color.trim());
  if (color.trim() === "var(--t-fg-muted)") return "muted";
  if (!match) return undefined;
  if (match[1] === "series") {
    const n = Number(match[2]);
    return n >= 1 && n <= 8 ? (n as ChartTone) : undefined;
  }
  return INTENTS.includes(match[2]) ? (match[2] as ChartTone) : undefined;
}

/**
 * The distribution of a set in one full-width line, drawn by `ShareBar`.
 *
 * @deprecated Use `ShareBar` from `@facet-tools/ui`.
 */
export const SegmentBandControl = forwardRef<HTMLSpanElement, WithSegmentBandProps>(
  function SegmentBandControl({ segments, height, label, className, style, ...rest }, ref) {
    warnClassic("SegmentBandControl", "ShareBar");
    const { t } = useText();
    const shown = segments.filter((segment) => segment.value > 0);
    const name =
      label ??
      (shown.length
        ? shown.map((segment) => `${segment.label} ${segment.value}`).join(" · ")
        : t("elements.segmentBand.empty"));
    return (
      <ShareBar
        ref={ref}
        label={name}
        parts={shown.map((segment) => ({
          key: segment.key,
          value: segment.value,
          tone: toneOf(segment.color),
        }))}
        className={cx("t-share--full", className)}
        {...{ style: { width: undefined, height, ...style } }}
        {...rest}
      />
    );
  },
);

/** @deprecated Use `ShareBar` from `@facet-tools/ui`. */
export const SegmentBand = SegmentBandControl;

/** @deprecated Use `ShareBar` from `@facet-tools/ui`. */
export const withSegmentBandLogic = legacyLogic(
  "withSegmentBandLogic",
  "SegmentBandControl",
  SegmentBandControl,
);
