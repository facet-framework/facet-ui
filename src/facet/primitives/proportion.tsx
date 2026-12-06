import { useSelection } from "../../component-state";
import { forwardRef, type Ref, useId, type CSSProperties, type ReactNode } from "react";
import { type DomProps, mergeClassNames } from "../../component-dom";
import { useText } from "../i18n/TextProvider";
import { chartColor, isMeasured, type ChartTone, type Measure } from "./charts";

/**
 * Charts of parts and wholes: a sunburst, a treemap, a pyramid and an inline
 * share bar. Categories take the series colours in order; status tones stay
 * reserved for parts that stand for a state. Every chart names itself, and
 * interactive parts are real buttons, never clickable shapes.
 *
 * A part whose value was not measured (`null`, `undefined`, `NaN`) is excluded from the total
 * and the scale and draws no area. It is shown with the hatch and the words "not measured"
 * beside it, never under them. A part of `0` is measured and stays a part.
 */

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/**
 * A categorical colour for position `i`: the four series colours in order; a fifth
 * category repeats the first.
 */
export function categoryColor(i: number): string {
  return `var(--t-series-${(i % 4) + 1})`;
}

/* Sunburst ----------------------------------------------------------------- */

export type SunburstNode = {
  key: string;
  label: string;
  /** `null` or `undefined` is not measured: no arc, listed as "not measured". */
  value: Measure;
  tone?: ChartTone;
  children?: SunburstNode[];
};

function arc(c: number, r0: number, r1: number, a0: number, a1: number) {
  const p = (r: number, a: number) =>
    `${(c + r * Math.sin(a)).toFixed(2)} ${(c - r * Math.cos(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${p(r1, a0)} A${r1} ${r1} 0 ${large} 1 ${p(r1, a1)} L${p(r0, a1)} A${r0} ${r0} 0 ${large} 0 ${p(r0, a0)} Z`;
}

export type SunburstProps = DomProps & {
  label: string;
  nodes: SunburstNode[];
  size?: number;
  /** A node or child key: it stays sharp, everything else recedes. */
  selected?: string | null;
  /** Content in the hole, e.g. the total. */
  center?: ReactNode;
  /**
   * A visible key of the inner ring under the drawing, on by default. Arcs
   * too short for their whole label carry none, so the key names them.
   */
  legend?: boolean;
};

/**
 * Two rings: the inner nodes and their children. A label is drawn only where
 * its arc is long enough to carry it; every value is in the list that screen
 * readers read instead of the drawing.
 */
export const Sunburst = forwardRef(SunburstRender);

function SunburstRender(
  { label, nodes, size = 360, selected, center, legend = true, className, ...rest }: SunburstProps,
  forwardedRef: Ref<HTMLElement>,
) {
  const { t, number } = useText();
  const id = useId();
  const show = (v: Measure) => (isMeasured(v) ? number(v) : t("primitives.meter.unmeasured"));
  const total = nodes.reduce((a, n) => a + (isMeasured(n.value) ? n.value : 0), 0);
  const noneMeasured = nodes.length > 0 && !nodes.some((n) => isMeasured(n.value));
  const c = size / 2;
  const r = [size * 0.2, size * 0.33, size * 0.48];
  const segs: ReactNode[] = [];
  const labels: ReactNode[] = [];
  const hueOf = (n: SunburstNode, i: number) => (n.tone ? chartColor(n.tone) : categoryColor(i));
  // A tint of the hue, so the ink of the labels and the legend reads on it in every palette.
  const tintOf = (n: SunburstNode, i: number) =>
    `color-mix(in srgb, ${hueOf(n, i)} 70%, var(--t-bg-surface))`;
  /**
   * A label at the middle of an arc, only when the whole label fits inside
   * its band: never cut short. A horizontal line of text crosses the band
   * radially by `width·|cos|` and runs along it by `width·|sin|`, so both
   * must stay within the band's thickness and its chord.
   */
  const place = (
    key: string,
    text: string,
    a0: number,
    a1: number,
    inner: number,
    outer: number,
    cls: string,
    font: number,
  ) => {
    const radius = (inner + outer) / 2;
    const mid = (a0 + a1) / 2 - Math.PI / 2;
    const chord = 2 * radius * Math.sin(Math.min(Math.PI / 2, (a1 - a0) / 2));
    const thick = outer - inner;
    const width = text.length * font * 0.62 + 6;
    const height = font + 4;
    const cos = Math.abs(Math.cos(mid));
    const sin = Math.abs(Math.sin(mid));
    if (width * cos + height * sin > thick || width * sin + height * cos > chord) return;
    labels.push(
      <text
        key={`l-${key}`}
        x={c + Math.cos(mid) * radius}
        y={c + Math.sin(mid) * radius}
        className={cls}
        textAnchor="middle"
        dominantBaseline="central"
      >
        {text}
      </text>,
    );
  };
  let a = 0;
  if (total > 0) {
    nodes.forEach((n, i) => {
      if (!isMeasured(n.value)) return;
      const a0 = a;
      const a1 = a + (n.value / total) * Math.PI * 2;
      const hue = hueOf(n, i);
      const color = tintOf(n, i);
      const dim =
        selected != null && selected !== n.key && !n.children?.some((ch) => ch.key === selected);
      segs.push(
        <path
          key={n.key}
          d={arc(c, r[0], r[1] - 2, a0, a1 - 0.006)}
          fill={color}
          opacity={dim ? 0.45 : 1}
          data-key={n.key}
        >
          <title>{`${n.label}: ${show(n.value)}`}</title>
        </path>,
      );
      place(n.key, n.label, a0, a1, r[0], r[1] - 2, "t-sun__label t-sun__label--inner", 12);
      const sub =
        (n.children ?? []).reduce((s, ch) => s + (isMeasured(ch.value) ? ch.value : 0), 0) || 1;
      let b = a0;
      (n.children ?? []).forEach((ch, j) => {
        if (!isMeasured(ch.value)) return;
        const b1 = b + (ch.value / sub) * (a1 - a0);
        const cdim = selected != null && selected !== ch.key && selected !== n.key;
        segs.push(
          <path
            key={ch.key}
            d={arc(c, r[1], r[2], b, b1 - 0.006)}
            fill={
              ch.tone
                ? chartColor(ch.tone)
                : `color-mix(in srgb, ${hue} ${48 - (j % 3) * 12}%, var(--t-bg-surface))`
            }
            opacity={cdim ? 0.4 : 1}
            data-key={ch.key}
          >
            <title>{`${ch.label}: ${show(ch.value)}`}</title>
          </path>,
        );
        place(ch.key, ch.label, b, b1, r[1], r[2], "t-sun__label", 11);
        b = b1;
      });
      a = a1;
    });
  } else {
    segs.push(
      <circle
        key="empty"
        className="t-sun__empty"
        cx={c}
        cy={c}
        r={(r[0] + r[2]) / 2}
        strokeWidth={r[2] - r[0]}
      />,
    );
  }
  return (
    <figure
      ref={forwardedRef}
      className={mergeClassNames("t-sun", className)}
      data-state={noneMeasured ? "unmeasured" : undefined}
      style={{ width: size }}
      aria-labelledby={`${id}-cap`}
      {...rest}
    >
      <figcaption id={`${id}-cap`} className="t-sr">
        {label}
      </figcaption>
      <div className="t-sun__plot">
        <svg viewBox={`0 0 ${size} ${size}`} width="100%" aria-hidden="true">
          {segs}
          {labels}
        </svg>
        {center ? <div className="t-sun__center">{center}</div> : null}
      </div>
      {legend ? (
        <ul className="t-sun__legend">
          {nodes.map((n, i) => (
            <li key={n.key}>
              <span
                className={cx("t-sun__swatch", !isMeasured(n.value) && "t-chart-hatch")}
                aria-hidden="true"
                style={isMeasured(n.value) ? { background: tintOf(n, i) } : undefined}
              />
              <span>{n.label}</span>
              <span className="t-meta t-mono t-num">{show(n.value)}</span>
              {n.children?.length ? (
                <ul className="t-sr">
                  {n.children.map((ch) => (
                    <li key={ch.key}>{`${ch.label}: ${show(ch.value)}`}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <ul className="t-sr">
          {nodes.map((n) => (
            <li key={n.key}>
              {`${n.label}: ${show(n.value)}`}
              {n.children?.length ? (
                <ul>
                  {n.children.map((ch) => (
                    <li key={ch.key}>{`${ch.label}: ${show(ch.value)}`}</li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}

/* Treemap ------------------------------------------------------------------ */

export type TreemapRect = { x: number; y: number; w: number; h: number };

/**
 * Binary split layout: the sorted list is cut where the sums come closest to
 * half, along the longer side, until every item has its own rectangle.
 */
export function layoutTreemap<T extends { value: number }>(
  items: readonly T[],
  r: TreemapRect,
): (T & TreemapRect)[] {
  if (items.length === 0) return [];
  if (items.length === 1) return [{ ...items[0], ...r }];
  const total = items.reduce((a, i) => a + i.value, 0) || 1;
  let acc = 0;
  let cut = 1;
  for (let i = 0; i < items.length - 1; i++) {
    acc += items[i].value;
    cut = i + 1;
    if (acc >= total / 2) break;
  }
  const a = items.slice(0, cut);
  const b = items.slice(cut);
  const share = a.reduce((s, i) => s + i.value, 0) / total;
  if (r.w >= r.h) {
    const w = r.w * share;
    return [
      ...layoutTreemap(a, { ...r, w }),
      ...layoutTreemap(b, { ...r, x: r.x + w, w: r.w - w }),
    ];
  }
  const h = r.h * share;
  return [...layoutTreemap(a, { ...r, h }), ...layoutTreemap(b, { ...r, y: r.y + h, h: r.h - h })];
}

export type TreemapItem = {
  key: string;
  label: string;
  /** `null` or `undefined` is not measured: a hatched cell in the strip below the areas. */
  value: Measure;
  /** A quiet second line, shown when the cell is tall enough. */
  sub?: string;
  /**
   * 0–1: tints the cell on the sequential signal scale, for a treemap whose areas also carry a
   * measure. Without it, cells take the series colours in the order of `items`.
   */
  heat?: number;
};

export type TreemapProps = DomProps & {
  label: string;
  items: TreemapItem[];
  height?: number;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (key: string | null) => void;
  /** @deprecated Use value. */
  selected?: string | null;
  /** @deprecated Use onValueChange. */
  onPick?: (key: string) => void;
};

/** Areas proportional to value. With `onPick` every cell is a toggle button. An item that was
 * not measured has no area; it stands in a hatched strip under the areas, outside the scale. */
export const Treemap = forwardRef(TreemapRender);

function TreemapRender(
  {
    label,
    items,
    height = 420,
    value,
    defaultValue,
    selected: legacyValue,
    onValueChange,
    onPick: legacyPick,
    className,
    ...rest
  }: TreemapProps,
  forwardedRef: Ref<HTMLUListElement>,
) {
  const selection = useSelection(
    "Treemap",
    "selected",
    value,
    defaultValue,
    legacyValue,
    onValueChange,
    legacyPick,
  );
  const selected = selection.value;
  const onPick = selection.onPick;
  const { t, number } = useText();
  const measured = items.filter(
    (i): i is TreemapItem & { value: number } => isMeasured(i.value) && i.value > 0,
  );
  const missing = items.filter((i) => !isMeasured(i.value));
  const order = new Map(items.map((item, i) => [item.key, i]));
  const sorted = [...measured].sort((a, b) => b.value - a.value);
  // The strip is a fixed share of the height and holds no proportion.
  const strip = missing.length ? (sorted.length ? 14 : 100) : 0;
  const cells = layoutTreemap(sorted, { x: 0, y: 0, w: 100, h: 100 - strip });
  return (
    <ul
      ref={forwardedRef}
      className={mergeClassNames("t-treemap", className)}
      aria-label={label}
      style={{ height }}
      data-state={missing.length && !sorted.length ? "unmeasured" : undefined}
      {...rest}
    >
      {missing.map((m, i) => {
        const name = `${m.label}: ${t("primitives.meter.unmeasured")}`;
        return (
          <li
            key={m.key}
            className="t-treemap__slot"
            data-state="unmeasured"
            style={
              {
                // The unmeasured strip shares the treemap’s physical x-axis.
                left: `${(i / missing.length) * 100}%`,
                width: `${100 / missing.length}%`,
                top: `${100 - strip}%`,
                height: `${strip}%`,
              } as CSSProperties
            }
          >
            <div className="t-treemap__cell t-treemap__cell--unmeasured" title={name}>
              <span className="t-sr">{name}</span>
              <span className="t-treemap__label t-mono" aria-hidden="true">
                {m.label}
              </span>
              <span className="t-treemap__value" aria-hidden="true">
                {t("primitives.meter.unmeasured")}
              </span>
              <span className="t-treemap__hatch t-chart-hatch" aria-hidden="true" />
            </div>
          </li>
        );
      })}
      {cells.map((c) => {
        const name = `${c.label}: ${number(c.value)}`;
        // The tiling algorithm returns physical x/y coordinates.
        const style = {
          left: `${c.x}%`,
          top: `${c.y}%`,
          width: `${c.w}%`,
          height: `${c.h}%`,
          background:
            c.heat == null
              ? `color-mix(in srgb, ${categoryColor(order.get(c.key) ?? 0)} 34%, var(--t-bg-raised))`
              : `color-mix(in srgb, var(--t-intent-signal) ${Math.round(14 + Math.max(0, Math.min(1, c.heat)) * 60)}%, var(--t-bg-raised))`,
        } as CSSProperties;
        const body =
          c.w > 8 && c.h > 9 ? (
            <>
              <span className="t-treemap__label t-mono" aria-hidden="true">
                {c.label}
              </span>
              <span className="t-treemap__value" aria-hidden="true">
                {number(c.value)}
              </span>
              {c.sub && c.h > 16 ? (
                <span className="t-treemap__sub" aria-hidden="true">
                  {c.sub}
                </span>
              ) : null}
            </>
          ) : null;
        return (
          <li key={c.key} className="t-treemap__slot" style={style}>
            {onPick ? (
              <button
                type="button"
                className="t-treemap__cell"
                aria-pressed={selected === c.key}
                aria-label={name}
                title={name}
                onClick={() => onPick(c.key)}
              >
                {body}
              </button>
            ) : (
              <div
                className="t-treemap__cell"
                data-selected={selected === c.key || undefined}
                title={name}
              >
                <span className="t-sr">{name}</span>
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* Pyramid ------------------------------------------------------------------ */

export type PyramidLayer = {
  key: string;
  label: string;
  /** `null` or `undefined` is not measured: the layer says so and takes no share. */
  value: Measure;
  meta?: string;
};

export type PyramidProps = DomProps & {
  label: string;
  /** From the top (narrowest) to the bottom (widest). */
  layers: PyramidLayer[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (key: string | null) => void;
  /** @deprecated Use value. */
  selected?: string | null;
  /** @deprecated Use onValueChange. */
  onPick?: (key: string) => void;
};

/**
 * Layers from narrow to wide, each with its count and its share of the whole.
 * The width shows the rank of a layer, the number its size; with a total of
 * zero there is no denominator, so no layer shows a share.
 */
export const Pyramid = forwardRef(PyramidRender);

function PyramidRender(
  {
    label,
    layers,
    value,
    defaultValue,
    selected: legacyValue,
    onValueChange,
    onPick: legacyPick,
    className,
    ...rest
  }: PyramidProps,
  forwardedRef: Ref<HTMLUListElement>,
) {
  const selection = useSelection(
    "Pyramid",
    "selected",
    value,
    defaultValue,
    legacyValue,
    onValueChange,
    legacyPick,
  );
  const selected = selection.value;
  const onPick = selection.onPick;
  const { t, number } = useText();
  const total = layers.reduce((a, l) => a + (isMeasured(l.value) ? l.value : 0), 0);
  return (
    <ul
      ref={forwardedRef}
      className={mergeClassNames("t-pyramid", className)}
      aria-label={label}
      {...rest}
    >
      {layers.map((l, i) => {
        const amount = isMeasured(l.value) ? l.value : null;
        const share = amount !== null && total ? amount / total : null;
        const width = 28 + ((i + 1) / layers.length) * 72;
        const meta = [
          share == null
            ? null
            : t("primitives.chart.percent", { value: Math.round(share * 1000) / 10 }),
          l.meta,
        ]
          .filter(Boolean)
          .join(" · ");
        const body = (
          <>
            <span className="t-pyramid__name">{l.label}</span>
            {amount !== null ? (
              <span className="t-pyramid__value">{number(amount)}</span>
            ) : (
              <span className="t-pyramid__value t-pyramid__value--unmeasured" aria-hidden="true">
                <span className="t-pyramid__hatch t-chart-hatch" />
              </span>
            )}
            <span className="t-meta">
              {amount === null ? t("primitives.meter.unmeasured") : meta}
            </span>
          </>
        );
        const style = { "--t-pyramid-w": `${width}%` } as CSSProperties;
        return (
          <li
            key={l.key}
            className="t-pyramid__slot"
            data-state={amount === null ? "unmeasured" : undefined}
          >
            {onPick ? (
              <button
                type="button"
                className={cx(
                  "t-pyramid__layer t-pyramid__layer--pick",
                  amount === null && "t-pyramid__layer--unmeasured",
                )}
                aria-pressed={selected === l.key}
                style={style}
                onClick={() => onPick(l.key)}
              >
                {body}
              </button>
            ) : (
              <div
                className={cx(
                  "t-pyramid__layer",
                  amount === null && "t-pyramid__layer--unmeasured",
                )}
                data-selected={selected === l.key || undefined}
                style={style}
              >
                {body}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/* Share bar ---------------------------------------------------------------- */

export type SharePart = {
  key: string;
  /** `null` or `undefined` is not measured: it draws no segment and takes no share. */
  value: Measure;
  tone?: ChartTone;
  label?: string;
};

export type ShareBarProps = DomProps & {
  /** The accessible name; labelled parts and their values are appended to it. */
  label: string;
  parts: SharePart[];
  width?: number;
};

/**
 * One thin band of parts, sized to sit inline in a row. Not interactive; for
 * a band whose parts filter, use `Distribution`. A whole of zero draws the
 * empty track and is named "none"; a band with no measured part at all draws a hatched track
 * and is named "not measured". A part that was not measured beside measured ones takes a
 * short hatched slot at the end of the band, outside the proportion.
 */
export const ShareBar = forwardRef(ShareBarRender);

function ShareBarRender(
  { label, parts, width = 72, className, ...rest }: ShareBarProps,
  forwardedRef: Ref<HTMLSpanElement>,
) {
  const { t, number } = useText();
  const total = parts.reduce((a, p) => a + (isMeasured(p.value) ? p.value : 0), 0);
  const unmeasured = parts.length > 0 && !parts.some((p) => isMeasured(p.value));
  const named = parts.filter((p) => p.label);
  const unmeasuredName = t("primitives.meter.unmeasured");
  const name = unmeasured
    ? `${label}: ${unmeasuredName}`
    : total === 0
      ? `${label}: ${t("primitives.chart.none")}`
      : named.length
        ? `${label}: ${named
            .map((p) => `${p.label} ${isMeasured(p.value) ? number(p.value) : unmeasuredName}`)
            .join(", ")}`
        : label;
  return (
    <span
      ref={forwardedRef}
      className={cx(
        "t-share",
        unmeasured ? "t-chart-hatch" : total === 0 && "t-share--empty",
        className,
      )}
      data-state={unmeasured ? "unmeasured" : undefined}
      role="img"
      aria-label={name}
      style={{ width }}
      {...rest}
    >
      {total === 0
        ? null
        : parts.map((p, i) =>
            isMeasured(p.value) && p.value > 0 ? (
              <span
                key={p.key}
                className="t-share__part"
                style={{
                  flexGrow: p.value,
                  background: p.tone ? chartColor(p.tone) : categoryColor(i),
                }}
              />
            ) : null,
          )}
      {unmeasured
        ? null
        : parts.map((p) =>
            isMeasured(p.value) ? null : (
              <span key={p.key} className="t-share__unmeasured t-chart-hatch" />
            ),
          )}
    </span>
  );
}
