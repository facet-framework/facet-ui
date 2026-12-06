import { isMeasured, type Measure } from "./charts";

/*
 * Marks shared by the chart primitives and kept out of the public API: the runs of unmeasured
 * positions in a series, and the not-measured hatch as an SVG pattern.
 */

/** A run of positions that were not measured, with the measured positions on either side. */
export type MeasureGap = {
  /** First and last position of the run. */
  start: number;
  end: number;
  /** The measured position before the run, or `null` when the run opens the series. */
  before: number | null;
  /** The measured position after the run, or `null` when the run closes the series. */
  after: number | null;
};

/**
 * The runs of unmeasured positions in a series of `length` positions. A series without a
 * single measured value has no gaps: it is not measured as a whole.
 */
export function measureGaps(values: readonly Measure[], length = values.length): MeasureGap[] {
  const gaps: MeasureGap[] = [];
  let measured = false;
  for (let i = 0; i < length; i++) measured ||= isMeasured(values[i]);
  if (!measured) return gaps;
  let start = -1;
  for (let i = 0; i <= length; i++) {
    const open = i < length && !isMeasured(values[i]);
    if (open && start < 0) start = i;
    if (!open && start >= 0) {
      gaps.push({
        start,
        end: i - 1,
        before: start > 0 ? start - 1 : null,
        after: i < length ? i : null,
      });
      start = -1;
    }
  }
  return gaps;
}

/** An id that is safe inside `url(#…)`. */
export const svgId = (id: string) => id.replace(/[^\w-]/g, "");

/**
 * The not-measured hatch as an SVG pattern: the pitch, angle and colour of the `t-chart-hatch`
 * class, for marks drawn in SVG. Fill a shape with `url(#id)`; place it inside `<defs>`.
 */
export function ChartHatch({ id }: { id: string }) {
  return (
    <pattern
      id={id}
      className="t-chart-hatch-pattern"
      patternUnits="userSpaceOnUse"
      width={4}
      height={4}
      patternTransform="rotate(45)"
    >
      <line className="t-chart-hatch-line" x1={0.5} x2={0.5} y1={0} y2={4} />
    </pattern>
  );
}
