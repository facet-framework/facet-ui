import { deprecatedProp } from "../../component-state";
import {
  forwardRef,
  type Ref,
  type CSSProperties,
  type ElementType,
  type HTMLAttributes,
  type ReactNode,
} from "react";
import { type DataAttributes } from "../../component-dom";

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/** A step of the spacing scale: 0, 4, 8, 12, 16, 24, 32, 48 or 64 px. */
export type Space = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

const gaps = [
  "0",
  "var(--t-space-xs)",
  "var(--t-space-sm)",
  "var(--t-space-md)",
  "var(--t-space-lg)",
  "var(--t-space-xl)",
  "var(--t-space-2xl)",
  "var(--t-space-3xl)",
  "var(--t-space-3xl)",
] as const;

const space = (step: Space | undefined) => (step == null ? undefined : gaps[step]);

type BoxProps = DataAttributes &
  Omit<HTMLAttributes<HTMLElement>, "children"> & {
    children?: ReactNode;
    /** The element to render; a `div` by default. */
    as?: ElementType;
  };

export type StackProps = BoxProps & {
  gap?: Space;
  align?: CSSProperties["alignItems"];
};

/** Children in a column with one gap from the spacing scale. */
export const Stack = forwardRef(StackRender);

function StackRender(
  { gap, align, as: Tag = "div", className, style, ...rest }: StackProps,
  forwardedRef: Ref<HTMLElement>,
) {
  return (
    <Tag
      ref={forwardedRef}
      className={cx("t-stack", className)}
      style={{ gap: space(gap), alignItems: align, ...style }}
      {...rest}
    />
  );
}

export type RowProps = BoxProps & {
  gap?: Space;
  wrap?: boolean;
  align?: CSSProperties["alignItems"];
  justify?: CSSProperties["justifyContent"];
};

/** Children in a line, vertically centred unless `align` says otherwise. */
export const Row = forwardRef(RowRender);

function RowRender(
  { gap, wrap, align, justify, as: Tag = "div", className, style, ...rest }: RowProps,
  forwardedRef: Ref<HTMLElement>,
) {
  return (
    <Tag
      ref={forwardedRef}
      className={cx("t-row", wrap && "t-row--wrap", className)}
      style={{ gap: space(gap), alignItems: align, justifyContent: justify, ...style }}
      {...rest}
    />
  );
}

export type GridProps = BoxProps & {
  /** The narrowest a column may get before the grid drops one; 240 px by default. */
  min?: number | string;
  gap?: Space;
  /** Stretches the columns over the whole row when there are fewer items than tracks. */
  fit?: boolean;
};

/** As many equal columns as fit, each at least `min` wide. */
export const Grid = forwardRef(GridRender);

function GridRender(
  { min, gap, fit, as: Tag = "div", className, style, ...rest }: GridProps,
  forwardedRef: Ref<HTMLElement>,
) {
  const vars = {
    "--t-grid-min": typeof min === "number" ? `${min}px` : min,
    gap: space(gap),
    ...style,
  } as CSSProperties;
  return (
    <Tag
      ref={forwardedRef}
      className={cx("t-grid", fit && "t-grid--fit", className)}
      style={vars}
      {...rest}
    />
  );
}

/**
 * The content width roles (`--t-layout-width-*`): `reading` is wide on purpose, about four
 * fifths of a desktop window; `form` is one column of fields; `table` fits a dense list;
 * `full` is the widest a page grows.
 */
export type ContentWidth = "reading" | "form" | "table" | "full";

export type PageProps = BoxProps & {
  /**
   * `narrow` caps the line length for reading; `wide` uses the shell's full width. The content
   * width roles `reading`, `form`, `table` and `full` cap the page at that role's width.
   */
  variant?: "default" | "narrow" | "wide" | ContentWidth;
  /** @deprecated Use variant. */
  width?: "default" | "narrow" | "wide";
};

/**
 * The padded, centred column inside `AppShell`. The page is a size container: what it holds
 * (`Columns`, list rows, toolbars) adapts to the page's width, not to the window's.
 */
export const Page = forwardRef(PageRender);

function PageRender(
  { variant, width: legacyWidth, as: Tag = "div", className, ...rest }: PageProps,
  forwardedRef: Ref<HTMLElement>,
) {
  const width = deprecatedProp("Page", "width", "variant", variant, legacyWidth) ?? "default";
  return (
    <Tag
      ref={forwardedRef}
      className={cx("t-page", width !== "default" && `t-page--${width}`, className)}
      {...rest}
    />
  );
}

export type ColumnsProps = BoxProps & {
  /**
   * `two` equal columns; `three` equal columns (two on a medium container); `main-side` a
   * flexible column beside a narrow one; `side-main` the same with the narrow one first.
   * Every layout is one column in a container narrower than the medium class.
   */
  layout?: "two" | "three" | "main-side" | "side-main";
  gap?: Space;
};

/**
 * Columns that follow the width of the nearest container (the page, a template, a pane), not
 * the window. Children stack in the source order when the container is narrow.
 */
export const Columns = forwardRef(ColumnsRender);

function ColumnsRender(
  { layout = "two", gap, as: Tag = "div", className, style, ...rest }: ColumnsProps,
  forwardedRef: Ref<HTMLElement>,
) {
  return (
    <Tag
      ref={forwardedRef}
      className={cx("t-cols", `t-cols--${layout}`, className)}
      style={{ gap: space(gap), ...style }}
      {...rest}
    />
  );
}
