import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import type { DomProps } from "../../../component-dom";
import { Row, Stack as CurrentStack, type Space } from "../../../facet/primitives/layout";
import { cx, legacyLogic, warnClassic } from "../legacy";

export type StackDirection = "row" | "column";

/** The classic spacing keys. */
export type StackSpace = "s1" | "s2" | "s3" | "s4" | "s5" | "s6" | "s7";

export type WithStackProps = DomProps &
  Omit<HTMLAttributes<HTMLDivElement>, "style"> & {
    children?: ReactNode;
    /** Direction of the track. Default: `column`. */
    direction?: StackDirection;
    /** Gap in pixels or as a classic spacing key (`s1`…`s7`, steps 1 to 7 of the scale). */
    gap?: number | StackSpace;
    align?: CSSProperties["alignItems"];
    justify?: CSSProperties["justifyContent"];
    wrap?: boolean;
    /** The track fills the available space and may shrink (`min-width: 0`). */
    grow?: boolean;
    style?: CSSProperties;
  };

/** @deprecated Use `WithStackProps`. */
export type StackProps = WithStackProps;

/**
 * Layout track drawn by the current `Stack` (column) or `Row` (row). A pixel gap stays exact; a
 * spacing key takes its step of the spacing scale.
 *
 * @deprecated Use `Stack` or `Row` from `@facet-tools/ui` with a `Space` step.
 */
export const StackControl = forwardRef<HTMLDivElement, WithStackProps>(function StackControl(
  { direction = "column", gap = 0, align, justify, wrap, grow, className, style, ...rest },
  ref,
) {
  warnClassic("StackControl", "Stack or Row");
  const step = typeof gap === "number" ? undefined : (Number(gap.slice(1)) as Space);
  const own: CSSProperties = {
    ...(typeof gap === "number" ? { gap } : {}),
    ...(grow ? { flex: "1 1 auto" } : {}),
    ...style,
  };
  const classes = cx("t-shrink", className);
  if (direction === "row") {
    return (
      <Row
        ref={ref}
        gap={step}
        align={align ?? "normal"}
        justify={justify}
        wrap={wrap}
        className={classes}
        style={own}
        {...rest}
      />
    );
  }
  return (
    <CurrentStack
      ref={ref}
      gap={step}
      align={align}
      className={classes}
      style={{ justifyContent: justify, flexWrap: wrap ? "wrap" : undefined, ...own }}
      {...rest}
    />
  );
});

/** @deprecated Use `Stack` or `Row` from `@facet-tools/ui`. */
export const Stack = StackControl;

/** @deprecated Use `Stack` or `Row` from `@facet-tools/ui`. */
export const withStackLogic = legacyLogic("withStackLogic", "StackControl", StackControl);
