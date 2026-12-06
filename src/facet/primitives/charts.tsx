import { useSelection } from "../../component-state";
import {
  forwardRef,
  type Ref,
  useId,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { type DomProps, mergeClassNames } from "../../component-dom";
import { useText } from "../i18n/TextProvider";
import { ChartHatch, measureGaps, svgId } from "./chart-marks";

/**
 * Small charts drawn in SVG with the design system's tokens.
 *
 * Series colours come from `--t-series-1` … `--t-series-4`, a categorical
 * order chosen to stay distinguishable under common colour-vision deficiencies. A fifth to
 * eighth series repeats the colours in order; a line chart draws those lines dashed. Status
 * colours (`ok`, `warn`, `plan`, `bad`) are reserved for states and are only
 * used when a caller passes them as a tone.
 *
 * A value that was not measured (`null`, `undefined` or `NaN`) is drawn as its own state, never
 * as zero: one hatch (`t-chart-hatch` in HTML, `ChartHatch` in SVG) and the words "not
 * measured". It takes no part in a scale or a total. `0` is a measurement and draws as zero.
 * The rules are in docs/design-system/data-visualisation.md.
 */

/** A number that was measured, or not: `null`, `undefined` and `NaN` all mean not measured. */
export type Measure = number | null | undefined;

/** True for a measured value, `0` included; false for `null`, `undefined` and non-finite numbers. */
export function isMeasured(value: Measure): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/**
 * A series colour by position (1–8; 5–8 repeat the colours of 1–4), the brand signal for a
 * single series, or a status tone.
 */
export type ChartTone =
  1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | "signal" | "ok" | "warn" | "plan" | "bad" | "muted";

export function chartColor(tone: ChartTone | undefined, index = 0): string {
  if (tone == null) return `var(--t-series-${(index % 4) + 1})`;
  if (typeof tone === "number") return `var(--t-series-${((tone - 1) % 4) + 1})`;
  return tone === "muted" ? "var(--t-fg-muted)" : `var(--t-intent-${tone})`;
}

type Point = [number, number];

/** Measured points in runs; a `null` ends a run, so a gap is never bridged. */
function pointRuns(
  values: readonly Measure[],
  width: number,
  height: number,
  min: number,
  max: number,
  pad: number,
  padY = pad,
): Point[][] {
  const span = max - min || 1;
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  const runs: Point[][] = [];
  let current: Point[] = [];
  values.forEach((v, i) => {
    if (!isMeasured(v)) {
      if (current.length) runs.push(current);
      current = [];
      return;
    }
    current.push([pad + i * step, padY + (height - padY * 2) * (1 - (v - min) / span)]);
  });
  if (current.length) runs.push(current);
  return runs;
}

const pathOf = (run: Point[]) =>
  run.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");

/**
 * Points for a polyline; a `null` breaks the line into separate runs. `pad` keeps the line off
 * the left and right edges, `padY` (the same by default) off the top and bottom.
 */
export function linePaths(
  values: readonly Measure[],
  width: number,
  height: number,
  min: number,
  max: number,
  pad = 2,
  padY = pad,
): string[] {
  return pointRuns(values, width, height, min, max, pad, padY).map(pathOf);
}

function extent(values: readonly Measure[], from?: number, to?: number): [number, number] {
  const measured = values.filter(isMeasured);
  const lo = from ?? Math.min(0, ...measured);
  const hi = to ?? Math.max(...measured, lo + 1);
  return [lo, hi];
}

export type SparklineProps = DomProps & {
  /** One value per position; `null` or `undefined` is not measured and leaves a gap in the line. */
  values: readonly Measure[];
  /** The accessible name; the latest measured value is appended to it. */
  label: string;
  tone?: ChartTone;
  width?: number;
  height?: number;
  /** Fills the area under the line with a wash of its colour. On by default. */
  area?: boolean;
  min?: number;
  max?: number;
};

/**
 * A word-sized line: the trend of one series, without axes. A series without a
 * single measured value draws a dashed baseline and is named "not measured".
 */
export const Sparkline = forwardRef(SparklineRender);

function SparklineRender(
  {
    values,
    label,
    tone = "signal",
    width = 96,
    height = 24,
    area = true,
    min,
    max,
    className,
    ...rest
  }: SparklineProps,
  forwardedRef: Ref<SVGSVGElement>,
) {
  const { t, number } = useText();
  const id = svgId(useId());
  const [lo, hi] = extent(values, min, max);
  const pad = 2;
  const runs = pointRuns(values, width, height, lo, hi, pad);
  const last = [...values].reverse().find(isMeasured);
  const color = chartColor(tone);
  const unmeasured = t("primitives.meter.unmeasured");
  const name = last !== undefined ? `${label}: ${number(last)}` : `${label}: ${unmeasured}`;
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  const xOf = (i: number) => pad + i * step;
  const yOf = (v: number) => pad + (height - pad * 2) * (1 - (v - lo) / (hi - lo || 1));
  // A gap is a hatched ribbon from the last measured point to the next one, where the line
  // would run; at the start or end of the series it runs level to the edge.
  const gaps = measureGaps(values).map((g) => {
    const x0 = g.before == null ? 0 : xOf(g.before);
    const x1 = g.after == null ? width : xOf(g.after);
    const y0 = yOf(values[g.before ?? (g.after as number)] as number);
    const y1 = yOf(values[g.after ?? (g.before as number)] as number);
    const r = 3;
    return {
      key: g.start,
      x: x0,
      w: x1 - x0,
      points: [
        [x0, y0 - r],
        [x1, y1 - r],
        [x1, y1 + r],
        [x0, y0 + r],
      ]
        .map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`)
        .join(" "),
    };
  });
  // Under a word-sized series of nothing: a hatched strip and, where it fits, the words.
  const strip = Math.min(6, height / 3);
  return (
    <svg
      ref={forwardedRef}
      className={mergeClassNames("t-spark", className)}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={name}
      data-state={last === undefined ? "unmeasured" : undefined}
      style={{ color } as CSSProperties}
      {...rest}
    >
      <defs>
        <ChartHatch id={`${id}-hatch`} />
        <linearGradient id={`${id}-wash`} x1={0} x2={0} y1={0} y2={1}>
          <stop offset={0} className="t-spark__wash-top" />
          <stop offset={1} className="t-spark__wash-bottom" />
        </linearGradient>
      </defs>
      {last === undefined ? (
        <>
          <rect
            className="t-spark__none"
            x={0.5}
            y={height - strip - 0.5}
            width={width - 1}
            height={strip}
            rx={strip / 2}
            fill={`url(#${id}-hatch)`}
          />
          {width >= 84 && height >= 18 ? (
            <text
              className="t-chart-tick t-chart-text"
              x={width / 2}
              y={height - strip - 4}
              textAnchor="middle"
            >
              {unmeasured}
            </text>
          ) : null}
        </>
      ) : null}
      {gaps.map((g) => (
        <polygon
          key={`g${g.key}`}
          className="t-spark__gap"
          data-x={g.x.toFixed(2)}
          data-width={g.w.toFixed(2)}
          points={g.points}
          fill={`url(#${id}-hatch)`}
        />
      ))}
      {area
        ? runs.map((run, i) => (
            <path
              key={`a${i}`}
              className="t-spark__area"
              fill={`url(#${id}-wash)`}
              d={`${pathOf(run)} L${run[run.length - 1][0].toFixed(2)} ${height} L${run[0][0].toFixed(2)} ${height} Z`}
            />
          ))
        : null}
      {runs.map((run, i) =>
        run.length === 1 ? (
          <circle key={i} className="t-spark__dot" cx={run[0][0]} cy={run[0][1]} r={1.5} />
        ) : (
          <path key={i} className="t-spark__line" d={pathOf(run)} />
        ),
      )}
    </svg>
  );
}

export type BarDatum = {
  key: string;
  label: ReactNode;
  /** `null` or `undefined` is not measured; the row says so instead of drawing an empty bar. */
  value: Measure;
  tone?: ChartTone;
  /** Shown instead of the formatted value, e.g. "12 of 40". */
  display?: ReactNode;
  /** A quiet fourth column, e.g. a share or an owner. Hidden on narrow screens. */
  meta?: ReactNode;
};

export type BarChartProps = DomProps & {
  label: string;
  bars: BarDatum[];
  /** The value of a full bar; the largest bar by default. */
  max?: number;
  /** Appended to every formatted value, e.g. "%". */
  unit?: string;
  /**
   * The colour of every bar without its own tone. One measure is one colour;
   * pass a tone per bar only when the bars stand for different states.
   */
  tone?: ChartTone;
  /** @deprecated Use onValueChange. */
  onPick?: (key: string) => void;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (key: string | null) => void;
  /** @deprecated Use value. */
  active?: string;
};

/** Horizontal bars with their labels and values written beside them. */
export const BarChart = forwardRef(BarChartRender);

function BarChartRender(
  {
    label,
    bars,
    max,
    unit = "",
    tone = "signal",
    value,
    defaultValue,
    active: legacyValue,
    onValueChange,
    onPick: legacyPick,
    className,
    ...rest
  }: BarChartProps,
  forwardedRef: Ref<HTMLUListElement>,
) {
  const selection = useSelection(
    "BarChart",
    "active",
    value,
    defaultValue,
    legacyValue,
    onValueChange,
    legacyPick,
  );
  const active = selection.value;
  const onPick = selection.onPick;
  const { t, number } = useText();
  const top = max ?? Math.max(1, ...bars.map((b) => (isMeasured(b.value) ? b.value : 0)));
  const withMeta = bars.some((b) => b.meta != null);
  return (
    <ul
      ref={forwardedRef}
      className={cx("t-bars", withMeta && "t-bars--meta", className)}
      aria-label={label}
      {...rest}
    >
      {bars.map((b) => {
        const amount = isMeasured(b.value) ? b.value : null;
        const measured = amount !== null;
        const share = measured ? Math.max(0, Math.min(1, amount / top)) : null;
        const value =
          b.display ?? (measured ? `${number(amount)}${unit}` : t("primitives.meter.unmeasured"));
        const body = (
          <>
            <span className="t-bars__label t-wrap">{b.label}</span>
            <span className="t-bars__track" aria-hidden="true">
              {share != null ? (
                <span
                  className="t-bars__fill"
                  data-zero={share === 0 ? "true" : undefined}
                  style={
                    {
                      "--t-value": share,
                      background: chartColor(b.tone ?? tone),
                    } as CSSProperties
                  }
                />
              ) : (
                <span className="t-bars__unmeasured t-chart-hatch" />
              )}
            </span>
            <span className={cx("t-bars__value t-num", !measured && "t-muted")}>{value}</span>
            {withMeta ? <span className="t-bars__meta t-meta">{b.meta}</span> : null}
          </>
        );
        return (
          <li key={b.key} data-state={measured ? undefined : "unmeasured"}>
            {onPick ? (
              <button
                type="button"
                className={cx("t-bars__row", "t-bars__row--pick")}
                aria-pressed={active === b.key}
                onClick={() => onPick(b.key)}
              >
                {body}
              </button>
            ) : (
              <div className="t-bars__row">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export type LineSeries = {
  key: string;
  label: string;
  /** One value per category; `null` or `undefined` is not measured and leaves a gap. */
  values: readonly Measure[];
  tone?: ChartTone;
};

export type LineChartProps = DomProps & {
  label: string;
  series: LineSeries[];
  /** One label per value position, shown under the axis and in the tooltip. */
  categories: readonly string[];
  height?: number;
  min?: number;
  max?: number;
  unit?: string;
};

const W = 640;

/**
 * A line chart with a single y-axis, a legend, a crosshair tooltip and a
 * table that screen readers read instead of the drawing.
 */
export const LineChart = forwardRef(LineChartRender);

function LineChartRender(
  {
    label,
    series,
    categories,
    height = 200,
    min,
    max,
    unit = "",
    className,
    ...rest
  }: LineChartProps,
  forwardedRef: Ref<HTMLElement>,
) {
  const { t, number } = useText();
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const all = useMemo(() => series.flatMap((s) => s.values), [series]);
  const [lo, hi] = extent(all, min, max);
  const plotH = height;
  const n = categories.length;
  const pad = 2;
  // Half a tick label above the top and below the bottom grid line, so every label sits
  // centred on its line inside the plot.
  const padY = 8;
  const step = n > 1 ? (W - pad * 2) / (n - 1) : 0;
  const xOf = (i: number) => pad + i * step;
  const mid = lo + (hi - lo) / 2;
  // A whole-number range keeps whole-number ticks.
  const ticks = [
    ...new Set([lo, Number.isInteger(lo) && Number.isInteger(hi) ? Math.round(mid) : mid, hi]),
  ];
  const yOf = (v: number) => padY + (plotH - padY * 2) * (1 - (v - lo) / (hi - lo || 1));
  const every = Math.max(1, Math.ceil(n / 6));
  const unmeasuredText = t("primitives.meter.unmeasured");
  const fmt = (v: Measure) => (isMeasured(v) ? `${number(v)}${unit}` : unmeasuredText);
  // Each series hatches its own gaps: a ribbon from its last measured point to its next one, or
  // level to the edge, so a gap reads as a missing stretch of that line.
  const gaps = series.flatMap((s, i) =>
    measureGaps(s.values, n).map((g) => {
      const y0 = yOf(s.values[g.before ?? (g.after as number)] as number);
      const y1 = yOf(s.values[g.after ?? (g.before as number)] as number);
      const r = 6;
      const top = Math.min(y0, y1) - r;
      const bottom = Math.max(y0, y1) + r;
      const x0 = g.before == null ? 0 : xOf(g.before);
      const x1 = g.after == null ? W : xOf(g.after);
      // A ribbon where the line would run: the box spans both ends, the clip cuts the slope.
      const clip = `polygon(0 ${y0 - r - top}px, 100% ${y1 - r - top}px, 100% ${y1 + r - top}px, 0 ${y0 + r - top}px)`;
      return { key: `${s.key}-${g.start}`, series: i, start: g.start, x0, x1, top, bottom, clip };
    }),
  );
  const silent = series.map((s) => !categories.some((_, i) => isMeasured(s.values[i])));
  const anyUnmeasured = gaps.length > 0 || silent.some(Boolean);
  const key = (s: LineSeries, i: number) => (
    <svg className="t-linechart__key" viewBox="0 0 24 8" aria-hidden="true">
      <line
        className="t-linechart__key-line"
        data-series={(i % 8) + 1}
        x1={1}
        x2={23}
        y1={4}
        y2={4}
        style={{ stroke: chartColor(s.tone, i) }}
      />
    </svg>
  );

  return (
    <figure
      ref={forwardedRef}
      className={mergeClassNames("t-linechart", className)}
      aria-labelledby={`${id}-cap`}
      {...rest}
    >
      <figcaption id={`${id}-cap`} className="t-sr">
        {label}
      </figcaption>
      {series.length > 1 || anyUnmeasured ? (
        <div className="t-linechart__legend" aria-hidden="true">
          {series.length > 1
            ? series.map((s, i) => (
                <span
                  key={s.key}
                  className="t-linechart__item"
                  data-state={silent[i] ? "unmeasured" : undefined}
                >
                  {silent[i] ? (
                    <span className="t-chart-legend__swatch t-chart-hatch" />
                  ) : (
                    key(s, i)
                  )}
                  {s.label}
                  {silent[i] ? <span className="t-meta">{unmeasuredText}</span> : null}
                </span>
              ))
            : null}
          {gaps.length ? (
            <span className="t-linechart__item t-linechart__note">
              <span className="t-chart-legend__swatch t-chart-hatch" />
              {unmeasuredText}
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="t-linechart__plot">
        <div
          className="t-linechart__axis t-chart-tick"
          aria-hidden="true"
          style={{ height: plotH }}
        >
          {[...ticks].reverse().map((v) => (
            <span key={v} data-value={v} style={{ top: yOf(v) }}>
              {fmt(v)}
            </span>
          ))}
        </div>
        <div className="t-linechart__area">
          <svg
            viewBox={`0 0 ${W} ${plotH}`}
            style={{ height: plotH }}
            preserveAspectRatio="none"
            aria-hidden="true"
            onPointerMove={(e) => {
              const box = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - box.left) / (box.width || 1)) * W;
              if (!Number.isFinite(x)) return;
              setHover(Math.max(0, Math.min(n - 1, Math.round((x - pad) / (step || 1)))));
            }}
            onPointerLeave={() => setHover(null)}
          >
            {ticks.map((v) => (
              <line key={v} className="t-linechart__grid" x1={0} x2={W} y1={yOf(v)} y2={yOf(v)} />
            ))}
            {series.map((s, i) =>
              linePaths(s.values, W, plotH, lo, hi, pad, padY).map((d, j) => (
                <path
                  key={`${s.key}-${j}`}
                  className="t-linechart__line"
                  data-series={(i % 8) + 1}
                  d={d}
                  style={{ stroke: chartColor(s.tone, i) }}
                />
              )),
            )}
            {hover != null ? (
              <line
                className="t-linechart__cross"
                x1={xOf(hover)}
                x2={xOf(hover)}
                y1={0}
                y2={plotH}
              />
            ) : null}
          </svg>
          {gaps.map((g) => (
            <span
              key={g.key}
              className="t-linechart__gap t-chart-hatch"
              data-series={g.series + 1}
              data-category={categories[g.start]}
              aria-hidden="true"
              style={{
                // Plot coordinates are measured from the SVG’s physical left edge.
                left: `${(g.x0 / W) * 100}%`,
                width: `${((g.x1 - g.x0) / W) * 100}%`,
                top: g.top,
                height: g.bottom - g.top,
                clipPath: g.clip,
              }}
            />
          ))}
          {/* The labels use the SVG plot’s physical x-axis, including in RTL. */}
          <div className="t-linechart__x t-chart-tick" aria-hidden="true">
            {categories.map((c, i) =>
              (i % every === 0 && n - 1 - i >= every) || i === n - 1 ? (
                <span
                  key={c + i}
                  style={{
                    left: `${(xOf(i) / W) * 100}%`,
                    transform:
                      i === 0 ? "none" : i === n - 1 ? "translateX(-100%)" : "translateX(-50%)",
                  }}
                >
                  {c}
                </span>
              ) : null,
            )}
          </div>
          {hover != null ? (
            <div
              className="t-tooltip t-chart-tip t-linechart__tip"
              role="presentation"
              style={{ left: `${(xOf(hover) / W) * 100}%` }}
            >
              <strong>{categories[hover]}</strong>
              {series.map((s, i) => (
                <span key={s.key} className="t-linechart__item">
                  {key(s, i)}
                  {s.label} <span className="t-num">{fmt(s.values[hover])}</span>
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
      <table className="t-sr">
        <caption>{label}</caption>
        <thead>
          <tr>
            <td />
            {series.map((s) => (
              <th key={s.key} scope="col">
                {s.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {categories.map((c, i) => (
            <tr key={c + i}>
              <th scope="row">{c}</th>
              {series.map((s) => (
                <td key={s.key}>{fmt(s.values[i])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export type BandChartProps = DomProps & {
  label: string;
  /** The smallest and largest measured value; `null` is not measured and draws no span. */
  min: Measure;
  max: Measure;
  /** Drawn as a strong tick; `null` draws none. */
  median: Measure;
  /** The target range, drawn as a wash; values outside it are marked. */
  band?: { low: number; high: number };
  /** Single samples, drawn as dots around the span. */
  values?: readonly Measure[];
  /** The right end of the scale; the largest of `max`, `band.high` and this. */
  scaleMax?: number;
  width?: number;
};

/** One measure on a horizontal scale: span (min–max), target band, median tick and samples. */
export const BandChart = forwardRef(BandChartRender);

function BandChartRender(
  {
    label,
    min,
    max,
    median,
    band,
    values = [],
    scaleMax,
    width = 640,
    className,
    ...rest
  }: BandChartProps,
  forwardedRef: Ref<SVGSVGElement>,
) {
  const { t, number } = useText();
  const id = svgId(useId());
  const measured =
    isMeasured(min) || isMeasured(max) || isMeasured(median) || values.some(isMeasured);
  const top =
    Math.max(
      scaleMax ?? 0,
      isMeasured(max) ? max : 0,
      band?.high ?? 0,
      ...values.filter(isMeasured),
    ) * 1.04 || 1;
  const h = 64;
  const pad = 8;
  const x = (v: number) => pad + (v / top) * (width - pad * 2);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(top * f));
  const show = (v: Measure) => (isMeasured(v) ? number(v) : t("primitives.meter.unmeasured"));
  const summary = measured
    ? t("primitives.band.summary", { min: show(min), median: show(median), max: show(max) })
    : t("primitives.meter.unmeasured");
  const outside = (v: number) => band != null && (v > band.high || v < band.low);
  return (
    <svg
      ref={forwardedRef}
      className={mergeClassNames("t-band", className)}
      viewBox={`0 0 ${width} ${h + 18}`}
      width="100%"
      role="img"
      aria-label={`${label}: ${summary}`}
      data-state={measured ? undefined : "unmeasured"}
      {...rest}
    >
      {band ? (
        <rect
          className="t-band__target"
          x={x(band.low)}
          y={10}
          width={Math.max(2, x(band.high) - x(band.low))}
          height={h - 20}
          rx={4}
        />
      ) : null}
      {!measured ? (
        <>
          <defs>
            <ChartHatch id={`${id}-hatch`} />
          </defs>
          <rect
            className="t-band__none"
            x={pad}
            y={h / 2 - 7}
            width={width - pad * 2}
            height={14}
            rx={3}
            fill={`url(#${id}-hatch)`}
          />
          <text
            x={width / 2}
            y={h / 2 + 22}
            textAnchor="middle"
            className="t-chart-tick t-chart-text"
          >
            {t("primitives.meter.unmeasured")}
          </text>
        </>
      ) : null}
      {isMeasured(min) && isMeasured(max) ? (
        <g className="t-band__span">
          <line x1={x(min)} x2={x(max)} y1={h / 2} y2={h / 2} />
          <line x1={x(min)} x2={x(min)} y1={h / 2 - 7} y2={h / 2 + 7} />
          <line x1={x(max)} x2={x(max)} y1={h / 2 - 7} y2={h / 2 + 7} />
        </g>
      ) : null}
      {values.filter(isMeasured).map((v, i) => (
        <circle
          key={i}
          className={cx("t-band__dot", outside(v) && "t-band__dot--out")}
          cx={x(v)}
          cy={h / 2 + (((i * 37) % 17) - 8)}
          r={2.2}
        />
      ))}
      {isMeasured(median) ? (
        <line className="t-band__median" x1={x(median)} x2={x(median)} y1={4} y2={h - 4} />
      ) : null}
      {(measured ? ticks : []).map((v, i) => (
        <text
          key={i}
          x={x(v)}
          y={h + 14}
          textAnchor={i === 0 ? "start" : i === ticks.length - 1 ? "end" : "middle"}
          className="t-chart-tick t-chart-text"
        >
          {number(v)}
        </text>
      ))}
    </svg>
  );
}
