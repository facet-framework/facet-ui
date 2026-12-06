import { forwardRef, type CSSProperties } from "react";
import type { DomProps } from "../../../component-dom";
import { cx, legacyLogic, warnClassic } from "../legacy";

export type WithCounterProps = DomProps & {
  /** Final value. */
  value: number;
  /** Unit after the number, e.g. `%`. */
  unit?: string;
  /** Duration of the count-up in milliseconds; the flight duration role by default. */
  duration?: number;
  /** Turn the count-up off — for values that change often. */
  animate?: boolean;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithCounterProps`. */
export type CounterProps = WithCounterProps;

/**
 * A number that counts up once on first appearance, with the count-up of `Metric` (`.t-counter`,
 * drawn by CSS): later changes jump to the new value and reduced motion shows it at once. Screen
 * readers get the final value immediately. A value the count-up cannot draw (negative or not a
 * whole number) is shown as it is.
 *
 * @deprecated Use `Metric` from `@facet-tools/ui` with `count`.
 */
export const CounterControl = forwardRef<HTMLSpanElement, WithCounterProps>(function CounterControl(
  { value, unit = "", duration, animate = true, className, style, ...rest },
  ref,
) {
  warnClassic("CounterControl", "Metric count");
  const reduced =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const counts = animate && !reduced && Number.isInteger(value) && value >= 0;
  const final = `${value}${unit}`;
  return (
    <span ref={ref} className={cx("t-mono t-num", className)} style={style} {...rest}>
      {counts ? (
        <span aria-hidden="true">
          <span
            className="t-counter"
            style={
              {
                "--t-counter-target": value,
                animationDuration: duration != null ? `${duration}ms` : undefined,
              } as CSSProperties
            }
          />
          {unit}
        </span>
      ) : (
        <span aria-hidden="true">{final}</span>
      )}
      <span className="t-sr-only">{final}</span>
    </span>
  );
});

/** @deprecated Use `Metric` from `@facet-tools/ui` with `count`. */
export const Counter = CounterControl;

/** @deprecated Use `Metric` from `@facet-tools/ui` with `count`. */
export const withCounterLogic = legacyLogic("withCounterLogic", "CounterControl", CounterControl);
