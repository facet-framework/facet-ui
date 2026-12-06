import { forwardRef, type CSSProperties } from "react";
import type { DomProps } from "../../../component-dom";
import { useText } from "../../../facet/i18n/TextProvider";
import { Skeleton as CurrentSkeleton } from "../../../facet/primitives/display";
import { legacyLogic, warnClassic } from "../legacy";

export type WithSkeletonProps = DomProps & {
  /** Height in pixels — the final geometry of the line that will stand here later. */
  height?: number;
  /** Width as a CSS value. */
  width?: string | number;
  /** Plain text of what is being loaded right now. */
  label?: string;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithSkeletonProps`. */
export type SkeletonProps = WithSkeletonProps;

/**
 * Loading placeholder in the final geometry, drawn by the current `Skeleton` and announced as a
 * busy status with what is loading.
 *
 * @deprecated Use `Skeleton` from `@facet-tools/ui` inside a labelled busy region.
 */
export const SkeletonControl = forwardRef<HTMLSpanElement, WithSkeletonProps>(
  function SkeletonControl({ height = 14, width = "100%", label, style, ...rest }, ref) {
    warnClassic("SkeletonControl", "Skeleton");
    const { t } = useText();
    return (
      <CurrentSkeleton
        ref={ref}
        role="status"
        aria-busy="true"
        aria-label={label ?? t("elements.skeleton.loading")}
        aria-hidden={undefined}
        {...{ style: { width, height, ...style } }}
        {...rest}
      />
    );
  },
);

/** @deprecated Use `Skeleton` from `@facet-tools/ui`. */
export const Skeleton = SkeletonControl;

/** @deprecated Use `Skeleton` from `@facet-tools/ui`. */
export const withSkeletonLogic = legacyLogic(
  "withSkeletonLogic",
  "SkeletonControl",
  SkeletonControl,
);
