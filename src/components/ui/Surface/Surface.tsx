import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import type { DomProps } from "../../../component-dom";
import { deprecatedProp } from "../../../component-state";
import { Surface as CurrentSurface } from "../../../facet/primitives/display";
import { cx, legacyLogic, warnClassic } from "../legacy";

/** `paper` is the background, `surface` carries content, `tint` marks context zones. */
export type SurfaceTone = "paper" | "surface" | "tint" | "tint2" | "transparent";

/** The classic spacing keys. */
export type SurfaceSpace = "s1" | "s2" | "s3" | "s4" | "s5" | "s6" | "s7";

export type WithSurfaceProps = DomProps &
  Omit<HTMLAttributes<HTMLDivElement>, "style"> & {
    children?: ReactNode;
    variant?: SurfaceTone;
    /** @deprecated Use variant. */
    tone?: SurfaceTone;
    /** Padding in pixels or as a classic spacing key. */
    padding?: number | SurfaceSpace;
    /** Hairline on one edge. The legacy left/right values mean inline start/end. */
    edge?: "top" | "bottom" | "left" | "right" | "none";
    /** Coloured rail at inline start, e.g. for the lifecycle of a row. */
    rail?: string;
    /** Its own surface scrolls itself instead of lengthening the page. */
    scroll?: boolean;
    style?: CSSProperties;
  };

/** @deprecated Use `WithSurfaceProps`. */
export type SurfaceProps = WithSurfaceProps;

const INSET: Record<SurfaceSpace, string> = {
  s1: "t-inset--xs",
  s2: "t-inset--sm",
  s3: "t-inset--md",
  s4: "t-inset--lg",
  s5: "t-inset--xl",
  s6: "t-inset--section-sm",
  s7: "t-inset--section-md",
};

const EDGE = {
  top: "t-edge--block-start",
  bottom: "t-edge--block-end",
  left: "t-edge--inline-start",
  right: "t-edge--inline-end",
  none: undefined,
} as const;

/**
 * Surface drawn by the current `Surface`: `surface` is the panel, `tint` and `tint2` the sunken
 * well. `paper`, `tint2` and `transparent` are flat planes without the panel's radius and
 * shadow.
 *
 * @deprecated Use `Surface` from `@facet-tools/ui`.
 */
export const SurfaceControl = forwardRef<HTMLDivElement, WithSurfaceProps>(function SurfaceControl(
  {
    variant: givenVariant,
    tone: legacyName,
    padding = 0,
    edge = "none",
    rail,
    scroll,
    className,
    style,
    children,
    ...rest
  },
  ref,
) {
  warnClassic("SurfaceControl", "Surface");
  const tone =
    deprecatedProp("SurfaceControl", "tone", "variant", givenVariant, legacyName) ?? "surface";
  const classes = cx(
    "t-shrink",
    typeof padding === "string" && INSET[padding],
    rail ? "t-rail" : EDGE[edge],
    scroll && "t-scroll",
    className,
  );
  const own = {
    ...(typeof padding === "number" && padding ? { padding } : {}),
    ...(rail ? { "--t-rail-color": rail } : {}),
    ...style,
  } as CSSProperties;
  if (tone === "surface" || tone === "tint") {
    return (
      <CurrentSurface
        ref={ref}
        variant={tone === "surface" ? "surface" : "sunken"}
        pad={false}
        className={classes}
        style={own}
        {...rest}
      >
        {children}
      </CurrentSurface>
    );
  }
  return (
    <div
      ref={ref}
      className={cx(
        "t-plane",
        tone === "paper" && "t-plane--ground",
        tone === "tint2" && "t-plane--selected",
        classes,
      )}
      style={own}
      {...rest}
    >
      {children}
    </div>
  );
});

/** @deprecated Use `Surface` from `@facet-tools/ui`. */
export const Surface = SurfaceControl;

/** @deprecated Use `Surface` from `@facet-tools/ui`. */
export const withSurfaceLogic = legacyLogic("withSurfaceLogic", "SurfaceControl", SurfaceControl);
