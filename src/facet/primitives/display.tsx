import { deprecatedProp } from "../../component-state";
import {
  forwardRef,
  type Ref,
  type ReactElement,
  type RefAttributes,
  type CSSProperties,
  type ReactNode,
} from "react";
import { type DomProps, mergeClassNames } from "../../component-dom";
import { useText } from "../i18n/TextProvider";
import { Icon, type IconName } from "./Icon";
import { Button } from "./controls";
import { chartColor, isMeasured, type Measure } from "./charts";

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/** A share between 0 and 1 drawn as a bar. `null` means not measured, never zero. */
export const Meter = forwardRef(MeterRender);

function MeterRender(
  {
    value,
    tone = "ok",
    thin,
    label,
    className,
    ...rest
  }: DomProps & {
    value: Measure;
    tone?: "ok" | "signal" | "warn" | "plan";
    thin?: boolean;
    label: string;
  },
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { t } = useText();
  const measured = isMeasured(value);
  return (
    <div
      ref={forwardedRef}
      className={cx(
        "t-meter",
        tone !== "ok" && `t-meter--${tone}`,
        thin && "t-meter--thin",
        !measured && "t-meter--unmeasured",
        className,
      )}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={measured ? Math.round(value * 100) : undefined}
      aria-valuetext={measured ? undefined : t("primitives.meter.unmeasured")}
      {...rest}
    >
      {measured ? (
        <span
          className="t-meter__value"
          style={{ "--t-value": Math.max(0, Math.min(1, value)) } as CSSProperties}
        />
      ) : null}
    </div>
  );
}

export type MetricTone = "ok" | "warn" | "plan" | "bad" | "signal";

export type MetricProps = DomProps & {
  /** What is counted. */
  label: ReactNode;
  /** The measured value. `null` or absent means not measured: it shows "—", never 0. */
  value?: number | null;
  /** The whole the value is part of, shown as "/ of". `null` means the whole is not measured. */
  of?: number | null;
  /** A unit after the number. */
  unit?: ReactNode;
  /** One quieter line below the number. */
  detail?: ReactNode;
  tone?: MetricTone;
  /** `large` uses the display size of an overview tile. */
  size?: "default" | "large";
  /** Draws a whole number counting up from 0; the text read out is always the final value. */
  count?: boolean;
  /** Formats a measured number; the active locale's grouping by default. */
  format?: (value: number) => string;
};

/**
 * A figure with its label. A value that was not measured is drawn as "—" and read as "not
 * measured"; it is never shown as 0. The count-up is drawn only (CSS), the number is text.
 */
export const Metric = forwardRef(MetricRender);

function MetricRender(
  {
    label,
    value,
    of,
    unit,
    detail,
    tone,
    size = "default",
    count = false,
    format,
    className,
    ...rest
  }: MetricProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { t, number } = useText();
  const show = format ?? number;
  const measured = typeof value === "number" && Number.isFinite(value);
  const text = measured ? show(value) : null;
  // A CSS counter prints plain digits; it only stands in when the formatted text is the same.
  const counts =
    measured && count && Number.isInteger(value) && value >= 0 && text === String(value);
  const absent = (
    <>
      <span aria-hidden="true">—</span>
      <span className="t-sr-only">{t("primitives.metric.unmeasured")}</span>
    </>
  );
  const ofMeasured = typeof of === "number" && Number.isFinite(of);
  return (
    <div
      ref={forwardedRef}
      className={cx("t-metric", size === "large" && "t-metric--large", className)}
      data-measured={measured ? "true" : "false"}
      {...rest}
    >
      <span className={cx("t-metric__value", tone && `t-${tone}`)} data-testid="metric-value">
        {counts ? (
          <>
            <span
              className="t-counter"
              aria-hidden="true"
              style={{ "--t-counter-target": value } as CSSProperties}
            />
            <span className="t-sr-only">{text}</span>
          </>
        ) : measured ? (
          <span>{text}</span>
        ) : (
          absent
        )}
        {of !== undefined ? (
          <small>
            {" / "}
            {ofMeasured ? show(of) : absent}
          </small>
        ) : null}
        {unit != null ? <span className="t-metric__unit"> {unit}</span> : null}
      </span>
      <span className="t-metric__label">{label}</span>
      {detail != null ? <span className="t-meta">{detail}</span> : null}
    </div>
  );
}

/**
 * The opening of every overview: one figure, one sentence, then a quieter line.
 * The figure may be absent when the finding is a sentence on its own.
 */
export const Finding = forwardRef(FindingRender);

function FindingRender(
  {
    eyebrow,
    figure,
    of,
    tone,
    sentence,
    lead,
    aside,
    mark,
    className,
    ...rest
  }: DomProps & {
    eyebrow?: ReactNode;
    /** A figure-sized mark beside the number, e.g. a status icon. */
    mark?: ReactNode;
    figure?: ReactNode;
    of?: ReactNode;
    tone?: "ok" | "warn" | "plan" | "bad";
    sentence: ReactNode;
    lead?: ReactNode;
    aside?: ReactNode;
  },
  forwardedRef: Ref<HTMLElement>,
) {
  const number = (
    <span className={cx("t-hero-number", tone && `t-${tone}`)}>
      {figure}
      {of != null ? <small> / {of}</small> : null}
    </span>
  );
  return (
    <header
      ref={forwardedRef}
      className={mergeClassNames("t-finding t-stagger", className)}
      {...rest}
    >
      {eyebrow ? <span className="t-eyebrow">{eyebrow}</span> : null}
      {figure != null ? (
        mark ? (
          <span className="t-finding__figure">
            {mark}
            {number}
          </span>
        ) : (
          number
        )
      ) : null}
      <h1 className="t-hero-sentence">{sentence}</h1>
      {lead ? <p className="t-lead">{lead}</p> : null}
      {aside ? <div className="t-finding__aside">{aside}</div> : null}
    </header>
  );
}

export const Section = forwardRef(SectionRender);

function SectionRender(
  {
    title,
    meta,
    actions,
    children,
    id,
    className,
    ...rest
  }: DomProps & {
    title: ReactNode;
    meta?: ReactNode;
    actions?: ReactNode;
    children: ReactNode;
    id?: string;
  },
  forwardedRef: Ref<HTMLElement>,
) {
  return (
    <section
      ref={forwardedRef}
      className={mergeClassNames("t-section", className)}
      id={id}
      aria-label={typeof title === "string" ? title : undefined}
      {...rest}
    >
      <div className="t-section__head">
        <h2 className="t-h2">{title}</h2>
        {meta ? <span className="t-meta">{meta}</span> : null}
        {actions ? (
          <>
            <span className="t-spacer" />
            <div className="t-row">{actions}</div>
          </>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export const Surface = forwardRef(SurfaceRender);

function SurfaceRender(
  {
    children,
    variant,
    level: legacyLevel,
    pad = true,
    className,
    style,
    ...rest
  }: DomProps & {
    children: ReactNode;
    variant?: "surface" | "raised" | "float" | "sunken";
    /** @deprecated Use variant. */
    level?: "surface" | "raised" | "float" | "sunken";
    pad?: boolean;
    className?: string;
    style?: CSSProperties;
  },
  forwardedRef: Ref<HTMLDivElement>,
) {
  const level = deprecatedProp("Surface", "level", "variant", variant, legacyLevel) ?? "surface";
  return (
    <div
      ref={forwardedRef}
      className={cx(`t-${level}`, pad && "t-pad", className)}
      style={style}
      {...rest}
    >
      {children}
    </div>
  );
}

export type ListRowProps = DomProps & {
  title: ReactNode;
  sub?: ReactNode;
  /**
   * The sub line is an identifier, a path or a number, set in the mono family. Without it the sub
   * line is a sentence in the text family.
   */
  subMono?: boolean;
  lead?: ReactNode;
  trail?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** The row stands for what is shown right now (`aria-current`). */
  current?: boolean;
};

/**
 * One row of a list. With `href` it is a link, with `onClick` a button; without either it is a
 * plain row that stays readable, never a button that does nothing.
 */
export const ListRow = forwardRef(ListRowRender);

function ListRowRender(
  { title, sub, subMono, lead, trail, href, onClick, current, className, ...rest }: ListRowProps,
  forwardedRef: Ref<HTMLAnchorElement | HTMLButtonElement | HTMLDivElement>,
) {
  const inner = (
    <>
      <span>{lead}</span>
      <span className="t-list-row__main">
        <span className="t-list-row__title">{title}</span>
        {sub ? (
          <span className={cx("t-list-row__sub", subMono && "t-list-row__sub--mono")}>{sub}</span>
        ) : null}
      </span>
      <span className="t-row">{trail}</span>
    </>
  );
  if (href) {
    return (
      <a
        ref={forwardedRef as Ref<HTMLAnchorElement>}
        className={mergeClassNames("t-list-row", className)}
        href={href}
        aria-current={current ? "page" : undefined}
        {...rest}
      >
        {inner}
      </a>
    );
  }
  if (onClick) {
    return (
      <button
        ref={forwardedRef as Ref<HTMLButtonElement>}
        type="button"
        className={mergeClassNames("t-list-row", className)}
        aria-current={current || undefined}
        onClick={onClick}
        {...rest}
      >
        {inner}
      </button>
    );
  }
  return (
    <div
      ref={forwardedRef as Ref<HTMLDivElement>}
      className={mergeClassNames("t-list-row t-list-row--static", className)}
      aria-current={current || undefined}
      {...rest}
    >
      {inner}
    </div>
  );
}

export const Skeleton = forwardRef(SkeletonRender);

function SkeletonRender(
  {
    width = "100%",
    height = 14,
    radius,
    className,
    ...rest
  }: DomProps & {
    width?: number | string;
    height?: number | string;
    radius?: number;
  },
  forwardedRef: Ref<HTMLSpanElement>,
) {
  return (
    <span
      ref={forwardedRef}
      className={mergeClassNames("t-skel", className)}
      aria-hidden="true"
      style={{ width, height, borderRadius: radius }}
      {...rest}
    />
  );
}

/** Line art for empty states: a stack of sheets, nothing on them. */
function EmptyArt({ icon }: { icon: IconName }) {
  return (
    <svg
      width="120"
      height="84"
      viewBox="0 0 120 84"
      fill="none"
      aria-hidden="true"
      className="t-empty__art"
    >
      <rect
        x="22"
        y="14"
        width="76"
        height="56"
        rx="8"
        stroke="currentColor"
        strokeDasharray="4 4"
      />
      <rect x="30" y="8" width="60" height="56" rx="8" stroke="currentColor" opacity=".5" />
      <foreignObject x="48" y="22" width="24" height="24">
        <Icon name={icon} size={24} />
      </foreignObject>
    </svg>
  );
}

export const EmptyState = forwardRef(EmptyStateRender);

function EmptyStateRender(
  {
    title,
    body,
    icon = "contents",
    action,
    plain,
    tone,
    className,
    ...rest
  }: DomProps & {
    title: ReactNode;
    body?: ReactNode;
    icon?: IconName;
    action?: ReactNode;
    plain?: boolean;
    /** `error` is announced as an alert with a warning; `forbidden` is a status with a lock. */
    tone?: "error" | "forbidden";
  },
  forwardedRef: Ref<HTMLDivElement>,
) {
  return (
    <div
      ref={forwardedRef}
      className={cx("t-empty", plain && "t-empty--plain", tone && `t-empty--${tone}`, className)}
      role={tone === "error" ? "alert" : "status"}
      {...rest}
    >
      <EmptyArt icon={tone === "error" ? "warning" : tone === "forbidden" ? "lock" : icon} />
      <p className="t-empty__title">{title}</p>
      {body ? <p className="t-empty__body">{body}</p> : null}
      {action ? (
        <div className="t-row t-row--wrap" style={{ justifyContent: "center" }}>
          {action}
        </div>
      ) : null}
    </div>
  );
}

export type ErrorStateProps = DomProps & {
  /**
   * `error` (the default): something did not load, announced as an alert. `forbidden`: the
   * viewer lacks the right, a calm status with a lock.
   */
  variant?: "error" | "forbidden";
  /** @deprecated Use variant. */
  kind?: "error" | "forbidden";
  /** "Does not load" or "No permission" by default. */
  title?: ReactNode;
  /** The measured cause, never a guess; drawn as code. */
  reason?: ReactNode;
  /** With `forbidden`: who may, e.g. "Owner · Lead". */
  who?: ReactNode;
  /** Shows "Try again"; only for `error`. */
  onRetry?: () => void;
  /** A further way, e.g. a link to the log or a request for the right. */
  action?: ReactNode;
};

/** A state that did not come: an error with its measured cause, or a missing right. */
export const ErrorState = forwardRef(ErrorStateRender);

function ErrorStateRender(
  { variant, kind, title, reason, who, onRetry, action, ...rest }: ErrorStateProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { t } = useText();
  const forbidden = deprecatedProp("ErrorState", "kind", "variant", variant, kind) === "forbidden";
  const body = forbidden ? who : reason != null ? <span className="t-mono">{reason}</span> : null;
  return (
    <EmptyState
      ref={forwardedRef}
      tone={forbidden ? "forbidden" : "error"}
      title={title ?? t(forbidden ? "primitives.state.forbidden" : "primitives.state.failed")}
      body={body}
      action={
        <>
          {onRetry && !forbidden ? (
            <Button icon="refresh" onClick={onRetry}>
              {t("primitives.state.retry")}
            </Button>
          ) : null}
          {action}
        </>
      }
      {...rest}
    />
  );
}

export type LoadingStateProps = DomProps & {
  /** The shape of what comes: rows of a list, a table, or one surface. */
  variant?: "list" | "table" | "surface";
  /** @deprecated Use variant. */
  shape?: "list" | "table" | "surface";
  /** Number of skeleton rows; 5 by default. */
  rows?: number;
  /** What is loading; "Loading" by default. Read out, not drawn. */
  label?: string;
};

const SKELETON_WIDTHS = [78, 62, 70, 54, 66];

/**
 * A skeleton in the shape of what comes. It is one polite status with a name, so a screen
 * reader hears that something is loading; the shimmer moves only transform and stands still
 * when motion is reduced.
 */
export const LoadingState = forwardRef(LoadingStateRender);

function LoadingStateRender(
  { variant, shape: legacyShape, rows = 5, label, className, ...rest }: LoadingStateProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { t } = useText();
  const shape = deprecatedProp("LoadingState", "shape", "variant", variant, legacyShape) ?? "list";
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-loading", className)}
      data-shape={shape}
      role="status"
      aria-busy="true"
      {...rest}
    >
      <span className="t-sr-only">{label ?? t("primitives.spinner.loading")}</span>
      {Array.from({ length: Math.max(0, rows) }, (_, i) => (
        <div key={i} className="t-loading__row" data-testid="loading-row">
          <Skeleton
            width={`${SKELETON_WIDTHS[i % SKELETON_WIDTHS.length]}%`}
            height={shape === "surface" && i === 0 ? 120 : 14}
          />
          {shape === "surface" ? null : <Skeleton width="30%" height={10} />}
        </div>
      ))}
    </div>
  );
}

export type OfflineStateProps = DomProps & {
  /** "Disconnected" by default. */
  title?: ReactNode;
  /** What this means here, e.g. "Showing the last known state". */
  detail?: ReactNode;
  /** Since when, as measured, e.g. "since 14:20". */
  since?: ReactNode;
  /** Shows "Reconnect". */
  onReconnect?: () => void;
};

/**
 * Offline inside an area: what the surface shows is the last known state. A calm status, not
 * an error; figures that depend on the connection show "—" (see `Metric`).
 */
export const OfflineState = forwardRef(OfflineStateRender);

function OfflineStateRender(
  { title, detail, since, onReconnect, className, ...rest }: OfflineStateProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { t } = useText();
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-offline", className)}
      role="status"
      {...rest}
    >
      <Icon name="offline" size={16} className="t-offline__sign" />
      <strong className="t-offline__title">{title ?? t("primitives.state.offline")}</strong>
      {detail != null ? <span className="t-offline__detail">{detail}</span> : null}
      {since != null ? <span className="t-offline__since t-mono">{since}</span> : null}
      {onReconnect ? (
        <Button size="small" icon="refresh" onClick={onReconnect}>
          {t("primitives.state.reconnect")}
        </Button>
      ) : null}
    </div>
  );
}

/**
 * Proportions of a whole as one band; each segment can act as a filter. Parts take the series
 * colours in order unless a part passes its own `tone`. A part that was not measured takes a
 * short hatched slot at the end of the band, outside the proportion, and is listed as "not
 * measured". Under forced colours each part also carries its own fill pattern, in the band and
 * in the legend, because system colours may make every part the same colour.
 */
export const Distribution = forwardRef(DistributionRender);

function DistributionRender(
  {
    label,
    parts,
    onPick,
    className,
    ...rest
  }: DomProps & {
    label: string;
    parts: {
      key: string;
      label: string;
      /** `null` or `undefined` is not measured: no segment, listed as "not measured". */
      value: Measure;
      /** A CSS colour for a part that stands for a state; the series colours by default. */
      tone?: string;
      active?: boolean;
    }[];
    onPick?: (key: string) => void;
  },
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { t, number } = useText();
  const total = parts.reduce((a, p) => a + (isMeasured(p.value) ? p.value : 0), 0) || 1;
  const unmeasured = parts.length > 0 && !parts.some((p) => isMeasured(p.value));
  const colorOf = (tone: string | undefined, i: number) => tone ?? chartColor(undefined, i);
  // Four fills that stay apart in forced colours: solid, hatched, striped, outlined.
  const patternOf = (i: number) => (i % 4) + 1;
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-dist", className)}
      role="group"
      aria-label={label}
      data-state={unmeasured ? "unmeasured" : undefined}
      {...rest}
    >
      <div className={cx("t-dist__band", unmeasured && "t-chart-hatch")}>
        {parts.map((p, i) =>
          isMeasured(p.value) ? (
            <button
              key={p.key}
              type="button"
              className="t-dist__seg"
              aria-pressed={p.active}
              title={`${p.label}: ${p.value}`}
              aria-label={`${p.label}: ${p.value}`}
              data-pattern={patternOf(i)}
              onClick={() => onPick?.(p.key)}
              style={{ flexGrow: p.value / total, backgroundColor: colorOf(p.tone, i) }}
            />
          ) : null,
        )}
        {unmeasured
          ? null
          : parts.map((p) =>
              isMeasured(p.value) ? null : (
                <span
                  key={p.key}
                  className="t-dist__unmeasured t-chart-hatch"
                  title={`${p.label}: ${t("primitives.meter.unmeasured")}`}
                  aria-hidden="true"
                />
              ),
            )}
      </div>
      <div className="t-dist__legend">
        {parts.map((p, i) => (
          <span key={p.key} className="t-row" style={{ gap: 6 }}>
            <span
              className={cx("t-dot", "t-dist__key", !isMeasured(p.value) && "t-chart-hatch")}
              data-pattern={isMeasured(p.value) ? patternOf(i) : undefined}
              style={isMeasured(p.value) ? { background: colorOf(p.tone, i) } : undefined}
            />
            <span>{p.label}</span>
            <span className={cx("t-meta", isMeasured(p.value) && "t-mono")}>
              {isMeasured(p.value) ? number(p.value) : t("primitives.meter.unmeasured")}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

/** A stack where the focused card is sharp and its neighbours recede by distance. */
export const DepthDeck = forwardRef(DepthDeckRender) as <T>(
  props: DomProps & {
    items: T[];
    focus: number;
    render: (item: T, index: number) => ReactNode;
    label: string;
  } & RefAttributes<HTMLDivElement>,
) => ReactElement | null;

function DepthDeckRender<T>(
  {
    items,
    focus,
    render,
    label,
    className,
    ...rest
  }: DomProps & {
    items: T[];
    focus: number;
    render: (item: T, index: number) => ReactNode;
    label: string;
  },
  forwardedRef: Ref<HTMLDivElement>,
) {
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-deck", className)}
      role="list"
      aria-label={label}
      {...rest}
    >
      {items.map((it, i) => (
        <div
          key={i}
          role="listitem"
          className="t-depth"
          data-depth={String(Math.min(2, Math.abs(i - focus)))}
        >
          {render(it, i)}
        </div>
      ))}
    </div>
  );
}
