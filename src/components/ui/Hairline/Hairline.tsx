import { forwardRef, type CSSProperties } from "react";
import type { DomProps } from "../../../component-dom";
import { Divider } from "../../../facet/primitives/content";
import { legacyLogic, warnClassic } from "../legacy";

export type HairlineOrientation = "horizontal" | "vertical";

export type WithHairlineProps = Omit<DomProps, "role"> & {
  orientation?: HairlineOrientation;
  /** `line` for structure, `line2` for the stronger separation. */
  strength?: "line" | "line2";
  /** Space before and after the line in pixels. */
  inset?: number;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithHairlineProps`. */
export type HairlineProps = WithHairlineProps;

/**
 * Hairline drawn by `Divider`: `line` is the default strength, `line2` the strong one.
 *
 * @deprecated Use `Divider` from `@facet-tools/ui`.
 */
export const HairlineControl = forwardRef<HTMLDivElement, WithHairlineProps>(
  function HairlineControl(
    { orientation = "horizontal", strength = "line", inset = 0, style, ...rest },
    ref,
  ) {
    warnClassic("HairlineControl", "Divider");
    const margin: CSSProperties | undefined = inset
      ? orientation === "vertical"
        ? { marginBlock: inset }
        : { marginInline: inset }
      : undefined;
    return (
      <Divider
        ref={ref}
        orientation={orientation}
        strength={strength === "line2" ? "strong" : "default"}
        style={margin ? { ...margin, ...style } : style}
        {...rest}
      />
    );
  },
);

/** @deprecated Use `Divider` from `@facet-tools/ui`. */
export const Hairline = HairlineControl;

/** @deprecated Use `Divider` from `@facet-tools/ui`. */
export const withHairlineLogic = legacyLogic(
  "withHairlineLogic",
  "HairlineControl",
  HairlineControl,
);
