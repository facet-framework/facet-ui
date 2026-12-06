import { forwardRef, type CSSProperties, type ReactNode } from "react";
import type { DomProps } from "../../../component-dom";
import { EmptyState as CurrentEmptyState } from "../../../facet/primitives/display";
import { cx, legacyLogic, warnClassic } from "../legacy";

export type WithEmptyStateProps = DomProps & {
  /** What is missing — as a sentence, not as an empty panel. */
  headline: string;
  /** What it depends on and what it means. */
  body?: string;
  /** Optional way forward. */
  action?: ReactNode;
  /** `quiet` is the normal case, `open` marks an open task. */
  tone?: "quiet" | "open";
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithEmptyStateProps`. */
export type EmptyStateProps = WithEmptyStateProps;

/**
 * Empty state as a sentence in the flow: the current `EmptyState` in its inline form, without
 * the art of a whole empty view.
 *
 * @deprecated Use `EmptyState` from `@facet-tools/ui`.
 */
export const EmptyStateControl = forwardRef<HTMLDivElement, WithEmptyStateProps>(
  function EmptyStateControl({ headline, tone = "quiet", className, ...rest }, ref) {
    warnClassic("EmptyStateControl", "EmptyState");
    return (
      <CurrentEmptyState
        ref={ref}
        title={headline}
        plain
        className={cx("t-empty--inline", tone === "open" && "t-empty--open", className)}
        {...rest}
      />
    );
  },
);

/** @deprecated Use `EmptyState` from `@facet-tools/ui`. */
export const EmptyState = EmptyStateControl;

/** @deprecated Use `EmptyState` from `@facet-tools/ui`. */
export const withEmptyStateLogic = legacyLogic(
  "withEmptyStateLogic",
  "EmptyStateControl",
  EmptyStateControl,
);
