import { forwardRef, type CSSProperties } from "react";
import type { DomProps } from "../../../component-dom";
import { useText } from "../../../facet/i18n/TextProvider";
import { Button } from "../../../facet/primitives/controls";
import { ErrorState as CurrentErrorState } from "../../../facet/primitives/display";
import { cx, legacyLogic, warnClassic } from "../legacy";

export type WithErrorStateProps = DomProps & {
  /** The error that occurred — an error may carry a zero-based line number. */
  error: unknown;
  /** File in which the error occurred. */
  path?: string;
  onRetry?: () => void;
  retryLabel?: string;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithErrorStateProps`. */
export type ErrorStateProps = WithErrorStateProps;

/**
 * Error state in the flow: the cause as the title, the origin (file and line) as the measured
 * reason, and the way back. Drawn by the current `ErrorState` in its inline form; a broken item
 * stays a broken item.
 *
 * @deprecated Use `ErrorState` from `@facet-tools/ui` with `title` and `reason`.
 */
export const ErrorStateControl = forwardRef<HTMLDivElement, WithErrorStateProps>(
  function ErrorStateControl({ error, path, onRetry, retryLabel, className, ...rest }, ref) {
    warnClassic("ErrorStateControl", "ErrorState");
    const { t } = useText();
    const headline =
      error instanceof Error
        ? error.message
        : typeof error === "string"
          ? error
          : t("elements.errorState.unknown");
    const line =
      error instanceof Error && "line" in error && typeof error.line === "number"
        ? error.line + 1
        : null;
    const origin =
      path && line != null
        ? `${path}:${line}`
        : (path ?? (line != null ? t("elements.errorState.line", { line }) : undefined));
    const retry = onRetry ? (
      <Button icon="refresh" onClick={onRetry}>
        {retryLabel ?? t("elements.errorState.retry")}
      </Button>
    ) : undefined;
    return (
      <CurrentErrorState
        ref={ref}
        title={headline}
        reason={origin}
        action={retry}
        className={cx("t-empty--inline", className)}
        {...rest}
      />
    );
  },
);

/** @deprecated Use `ErrorState` from `@facet-tools/ui`. */
export const ErrorState = ErrorStateControl;

/** @deprecated Use `ErrorState` from `@facet-tools/ui`. */
export const withErrorStateLogic = legacyLogic(
  "withErrorStateLogic",
  "ErrorStateControl",
  ErrorStateControl,
);
