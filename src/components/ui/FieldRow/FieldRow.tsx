import { forwardRef, type CSSProperties, type ReactNode } from "react";
import type { DomProps } from "../../../component-dom";
import { deprecatedProp } from "../../../component-state";
import { KeyValue } from "../../../facet/primitives/content";
import { legacyLogic, warnClassic } from "../legacy";

export type WithFieldRowProps = DomProps & {
  /** Factual label in capitals, e.g. "CADENCE". */
  label: string;
  /** Value — text or a composite node. */
  value: ReactNode;
  /** Highlights the row — for the field that is currently missing or blocking. */
  emphasis?: boolean;
  /**
   * What the value means. `signal` means: something is missing here, `due`: a deadline has
   * passed. The tone colours the value in addition — the label and the weight carry the
   * statement, because colour never stands alone here.
   */
  tone?: "neutral" | "signal" | "due";
  /** @deprecated Use tone. */
  meaning?: "neutral" | "signal" | "due";
  /** Width of the label column in pixels. */
  labelWidth?: number;
  /** Multi-line values keep their line breaks (e.g. ID lists). */
  preserveLines?: boolean;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithFieldRowProps`. */
export type FieldRowProps = WithFieldRowProps;

/**
 * Field row drawn by `KeyValue`: the subject label and the value from the record. Place it in a
 * `dl`.
 *
 * @deprecated Use `KeyValue` from `@facet-tools/ui`.
 */
export const FieldRowControl = forwardRef<HTMLDivElement, WithFieldRowProps>(
  function FieldRowControl(
    { tone: givenTone, meaning: legacyName, labelWidth = 116, ...rest },
    ref,
  ) {
    warnClassic("FieldRowControl", "KeyValue");
    const meaning =
      deprecatedProp("FieldRowControl", "meaning", "tone", givenTone, legacyName) ?? "neutral";
    return (
      <KeyValue
        ref={ref}
        tone={meaning === "due" ? "bad" : meaning}
        labelWidth={labelWidth}
        {...rest}
      />
    );
  },
);

/** @deprecated Use `KeyValue` from `@facet-tools/ui`. */
export const FieldRow = FieldRowControl;

/** @deprecated Use `KeyValue` from `@facet-tools/ui`. */
export const withFieldRowLogic = legacyLogic(
  "withFieldRowLogic",
  "FieldRowControl",
  FieldRowControl,
);
