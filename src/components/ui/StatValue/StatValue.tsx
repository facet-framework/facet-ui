import { forwardRef, type CSSProperties, type ReactNode } from "react";
import type { DomProps } from "../../../component-dom";
import { deprecatedProp } from "../../../component-state";
import type { Meaning } from "../../../design-system/tokens";
import { Metric } from "../../../facet/primitives/display";
import { cx, intentTone, legacyLogic, warnClassic } from "../legacy";

export type StatSize = "compact" | "regular" | "stage";

export type WithStatValueProps = DomProps & {
  /** Factual label, e.g. "Overdue". */
  label: string;
  /** The value itself — number, share or a counter. */
  value: ReactNode;
  /** Classification below it, e.g. "of 38 promises". */
  hint?: string;
  tone?: Meaning;
  /** @deprecated Use tone. */
  meaning?: Meaning;
  /** `stage` is the large figure of an overview; `compact` and `regular` the default one. */
  size?: StatSize;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithStatValueProps`. */
export type StatValueProps = WithStatValueProps;

const NUMBER = /^-?\d+(?:\.\d+)?$/;

/**
 * Key figure drawn by `Metric`: the value, its label and the classification. A value that is not
 * a plain number (a share, a counter, a word) is drawn in the same places.
 *
 * @deprecated Use `Metric` from `@facet-tools/ui`.
 */
export const StatValueControl = forwardRef<HTMLDivElement, WithStatValueProps>(
  function StatValueControl(
    {
      label,
      value,
      hint,
      tone: givenTone,
      meaning: legacyName,
      size = "regular",
      className,
      ...rest
    },
    ref,
  ) {
    warnClassic("StatValueControl", "Metric");
    const meaning =
      deprecatedProp("StatValueControl", "meaning", "tone", givenTone, legacyName) ?? "neutral";
    const tone = intentTone(meaning);
    const metricTone = tone === "neutral" ? undefined : tone;
    const large = size === "stage";
    const number =
      typeof value === "number"
        ? value
        : typeof value === "string" && NUMBER.test(value.trim())
          ? Number(value)
          : undefined;
    if (number !== undefined) {
      return (
        <Metric
          ref={ref}
          label={label}
          value={number}
          detail={hint}
          tone={metricTone}
          size={large ? "large" : "default"}
          className={className}
          {...rest}
        />
      );
    }
    return (
      <div
        ref={ref}
        className={cx("t-metric", large && "t-metric--large", className)}
        data-measured="true"
        {...rest}
      >
        <span className={cx("t-metric__value", metricTone && `t-${metricTone}`)}>{value}</span>
        <span className="t-metric__label">{label}</span>
        {hint ? <span className="t-meta">{hint}</span> : null}
      </div>
    );
  },
);

/** @deprecated Use `Metric` from `@facet-tools/ui`. */
export const StatValue = StatValueControl;

/** @deprecated Use `Metric` from `@facet-tools/ui`. */
export const withStatValueLogic = legacyLogic(
  "withStatValueLogic",
  "StatValueControl",
  StatValueControl,
);
