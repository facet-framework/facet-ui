import {
  forwardRef,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { type DataAttributes, mergeClassNames } from "../../component-dom";

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/**
 * A typography role. `meta`, `base`, `body`, `heading`, `title`, `display` and `figure` are the
 * seven sizes of the token package (`--t-text-<role>-size`); `hero`, `subheading`, `lead`,
 * `compact`, `label`, `caption` and `micro` set one of those sizes in their own weight.
 */
export type TextRole =
  | "figure"
  | "hero"
  | "display"
  | "title"
  | "heading"
  | "subheading"
  | "lead"
  | "body"
  | "base"
  | "compact"
  | "label"
  | "meta"
  | "caption"
  | "micro";

/** Elements `Text` may render; the caller keeps the semantics. */
export type TextElement =
  "p" | "span" | "div" | "h1" | "h2" | "h3" | "h4" | "dt" | "dd" | "li" | "strong" | "em";

export type TextProps = DataAttributes &
  Omit<HTMLAttributes<HTMLElement>, "children"> & {
    children?: ReactNode;
    /** The element to render; a `span` by default. */
    as?: TextElement;
    /** The typography role; `base` by default. */
    variant?: TextRole;
    /**
     * The colour role. Without a tone the text inherits its colour. An intent tone never
     * carries a statement alone: the words or the position say it too.
     */
    tone?: "neutral" | "secondary" | "muted" | "faint" | "signal" | "ok" | "warn" | "plan" | "bad";
    /** Mono for field values, IDs, paths and numbers. */
    mono?: boolean;
    /** Letter-spaced capitals for a subject term, e.g. a field label. */
    caps?: boolean;
    /** Tabular figures for numbers in columns. */
    tabular?: boolean;
    /** One line that ends in an ellipsis. */
    truncate?: boolean;
    /** Ends after this many lines. */
    clamp?: number;
    /** Keeps the text on one line without cutting it. */
    nowrap?: boolean;
  };

/** Text in one typography role and one colour role. */
export const Text = forwardRef(TextRender);

function TextRender(
  {
    as: Tag = "span",
    variant = "base",
    tone,
    mono,
    caps,
    tabular,
    truncate,
    clamp,
    nowrap,
    className,
    style,
    children,
    ...rest
  }: TextProps,
  forwardedRef: Ref<HTMLElement>,
) {
  const clamped = clamp != null && clamp > 0;
  return (
    <Tag
      ref={forwardedRef as Ref<never>}
      className={cx(
        "t-text",
        `t-text-${variant}`,
        tone && `t-text--${tone}`,
        mono && "t-mono",
        caps && "t-text--caps",
        tabular && "t-num",
        truncate && "t-text--truncate",
        clamped && "t-text--clamp",
        nowrap && "t-text--nowrap",
        className,
      )}
      style={clamped ? ({ "--t-text-clamp": clamp, ...style } as CSSProperties) : style}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export type DividerProps = DataAttributes &
  Omit<HTMLAttributes<HTMLDivElement>, "children" | "role"> & {
    orientation?: "horizontal" | "vertical";
    /** `strong` separates groups; `default` separates items. */
    strength?: "default" | "strong";
  };

/** A hairline between items or groups, announced as a separator. */
export const Divider = forwardRef(DividerRender);

function DividerRender(
  { orientation = "horizontal", strength = "default", className, ...rest }: DividerProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  return (
    <div
      ref={forwardedRef}
      role="separator"
      aria-orientation={orientation}
      className={cx(
        "t-divider",
        orientation === "vertical" && "t-divider--vertical",
        strength === "strong" && "t-divider--strong",
        className,
      )}
      {...rest}
    />
  );
}

export type KeyValueProps = DataAttributes &
  Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
    /** The subject term, e.g. "Owner". */
    label: ReactNode;
    /** The value as recorded: text or a composite node. */
    value: ReactNode;
    /** Marks the row that is missing or blocking right now. */
    emphasis?: boolean;
    /**
     * `signal`: something is missing here, `bad`: a deadline has passed. The tone colours the
     * value in addition; the label and the weight carry the statement.
     */
    tone?: "neutral" | "signal" | "bad";
    /** The width of the label column; a number is in pixels. */
    labelWidth?: number | string;
    /** Keeps the line breaks of a multi-line value, e.g. a list of IDs. */
    preserveLines?: boolean;
  };

/**
 * One field of a record: the subject term and its value, as a `dt` and `dd` pair. Place the rows
 * in a `dl`.
 */
export const KeyValue = forwardRef(KeyValueRender);

function KeyValueRender(
  {
    label,
    value,
    emphasis,
    tone = "neutral",
    labelWidth,
    preserveLines,
    className,
    style,
    ...rest
  }: KeyValueProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const width = typeof labelWidth === "number" ? `${labelWidth}px` : labelWidth;
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames(
        cx(
          "t-key-value",
          emphasis && "t-key-value--emphasis",
          tone !== "neutral" && `t-key-value--${tone}`,
          preserveLines && "t-key-value--lines",
        ),
        className,
      )}
      style={width ? ({ "--t-key-value-label": width, ...style } as CSSProperties) : style}
      {...rest}
    >
      <dt className="t-key-value__label">{label}</dt>
      <dd className="t-key-value__value">{value}</dd>
    </div>
  );
}
