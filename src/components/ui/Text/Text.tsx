import { forwardRef, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import type { DomProps } from "../../../component-dom";
import type { TextTone, TextVariant } from "../../../design-system/typography";
import {
  Text as CurrentText,
  type TextProps as CurrentTextProps,
  type TextRole,
} from "../../../facet/primitives/content";
import { legacyLogic, warnClassic } from "../legacy";

/** Elements `Text` may render — semantics stay the caller's business. */
export type TextElement = "p" | "span" | "div" | "h1" | "h2" | "h3" | "h4" | "dt" | "dd" | "li";

export type WithTextProps = DomProps &
  Omit<HTMLAttributes<HTMLElement>, "style"> & {
    /** Rendered element. Default: `span`. */
    as?: TextElement;
    children?: ReactNode;
    variant?: TextVariant;
    tone?: TextTone;
    /** Mono for field values, IDs, paths and numbers. */
    mono?: boolean;
    /** Single line with ellipsis — mandatory for answer lines, paths and dates. */
    truncate?: boolean;
    /** Truncate after n lines (descriptions). */
    clamp?: number;
    align?: CSSProperties["textAlign"];
    weight?: CSSProperties["fontWeight"];
    nowrap?: boolean;
    /** Tabular figures for number columns. */
    tabular?: boolean;
    /** Additions that override the role's style. */
    style?: CSSProperties;
  };

/** @deprecated Use `WithTextProps`. */
export type TextProps = WithTextProps;

/** Each classic step keeps its size: it names the role its size came from. */
const ROLE: Record<TextVariant, TextRole> = {
  hero: "display",
  display: "title",
  title: "heading",
  lead: "lead",
  body: "base",
  meta: "meta",
  label: "label",
  caption: "caption",
  micro: "micro",
};

const TONE: Record<TextTone, CurrentTextProps["tone"]> = {
  ink: "neutral",
  soft: "secondary",
  dim: "muted",
  faint: "faint",
  signal: "signal",
  ok: "ok",
  plan: "plan",
  due: "bad",
  inherit: undefined,
};

/**
 * Text drawn by the current `Text`: the classic step names the typography role whose size it
 * had, and `label`, `caption` and `micro` stay letter-spaced capitals.
 *
 * @deprecated Use `Text` from `@facet-tools/ui` with a typography role.
 */
export const TextControl = forwardRef<HTMLElement, WithTextProps>(function TextControl(
  { variant = "body", tone = "ink", align, weight, style, ...rest },
  ref,
) {
  warnClassic("TextControl", "Text");
  const own = align || weight ? { textAlign: align, fontWeight: weight, ...style } : style;
  return (
    <CurrentText
      ref={ref}
      variant={ROLE[variant]}
      tone={TONE[tone]}
      caps={variant === "label" || variant === "caption" || variant === "micro"}
      style={own}
      {...rest}
    />
  );
});

/** @deprecated Use `Text` from `@facet-tools/ui`. */
export const Text = TextControl;

/** @deprecated Use `Text` from `@facet-tools/ui`. */
export const withTextLogic = legacyLogic("withTextLogic", "TextControl", TextControl);
