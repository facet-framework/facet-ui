import type { CSSProperties } from "react";
import { warnDeprecated } from "../component-state";
import { color, font, fontSize } from "./tokens";

/**
 * The classic type steps and colour names of `TextControl`.
 *
 * @deprecated Use `Text` from `@facet-tools/ui` with a typography role and a tone.
 */
export type TextVariant =
  "hero" | "display" | "title" | "lead" | "body" | "meta" | "label" | "caption" | "micro";

/** @deprecated Use the `tone` of `Text` from `@facet-tools/ui`. */
export type TextTone =
  "ink" | "soft" | "dim" | "faint" | "signal" | "ok" | "plan" | "due" | "inherit";

/**
 * The colour role each classic text tone reads.
 *
 * @deprecated Use the `tone` of `Text` from `@facet-tools/ui`.
 */
export const TONE_COLOR: Record<TextTone, string> = {
  ink: color.ink,
  soft: color.soft,
  dim: color.dim,
  faint: color.faint,
  signal: color.signal,
  ok: color.ok,
  plan: color.plan,
  due: color.due,
  inherit: "inherit",
};

const caps = {
  lineHeight: 1.3,
  fontWeight: 500,
  textTransform: "uppercase",
} as const satisfies CSSProperties;

/**
 * Base style per classic variant. `label`, `caption` and `micro` are letter-spaced capitals.
 * The sizes read the typography roles that replaced the classic sizes.
 *
 * @deprecated Use a typography role class (`t-text-<role>`) or `Text` from `@facet-tools/ui`.
 */
export const VARIANT_STYLE: Record<TextVariant, CSSProperties> = {
  hero: { fontSize: fontSize.hero, lineHeight: 1.18, fontWeight: 300, letterSpacing: "-0.015em" },
  display: { fontSize: fontSize.display, lineHeight: 1.25, fontWeight: 300 },
  title: { fontSize: fontSize.title, lineHeight: 1.3, fontWeight: 400 },
  lead: { fontSize: fontSize.lead, lineHeight: 1.5, fontWeight: 400 },
  body: { fontSize: fontSize.base, lineHeight: 1.6, fontWeight: 400 },
  meta: { fontSize: fontSize.meta, lineHeight: 1.5, fontWeight: 400 },
  label: { ...caps, fontSize: fontSize.label, letterSpacing: "var(--t-text-label-caps-tracking)" },
  caption: {
    ...caps,
    fontSize: fontSize.caption,
    letterSpacing: "var(--t-text-label-caps-tracking)",
  },
  micro: { ...caps, fontSize: fontSize.micro, letterSpacing: "var(--t-text-micro-caps-tracking)" },
};

/** @deprecated Use the props of `Text` from `@facet-tools/ui`. */
export type TextStyleOptions = {
  variant: TextVariant;
  tone: TextTone;
  /** Mono for field values, IDs, paths and numbers. */
  mono?: boolean;
  /** Single line with an ellipsis. */
  truncate?: boolean;
  /** Truncate after n lines. */
  clamp?: number;
  align?: CSSProperties["textAlign"];
  weight?: CSSProperties["fontWeight"];
  nowrap?: boolean;
  /** Tabular figures for number columns. */
  tabular?: boolean;
};

/**
 * Builds an inline text style from a classic variant, tone and typeface. No component of this
 * package calls it.
 *
 * @deprecated Use `Text` from `@facet-tools/ui`, or a typography role class (`t-text-<role>`).
 */
export function textStyle(options: TextStyleOptions): CSSProperties {
  warnDeprecated(
    "[textStyle] is deprecated. Use Text from @facet-tools/ui or a t-text-<role> class instead.",
  );
  const { variant, tone, mono, truncate, clamp, align, weight, nowrap, tabular } = options;
  const style: CSSProperties = {
    ...VARIANT_STYLE[variant],
    color: TONE_COLOR[tone],
    fontFamily: mono ? font.mono : font.sans,
    margin: 0,
    minWidth: 0,
  };
  if (weight) style.fontWeight = weight;
  if (align) style.textAlign = align;
  if (nowrap) style.whiteSpace = "nowrap";
  if (tabular) style.fontVariantNumeric = "tabular-nums";
  if (truncate) {
    style.whiteSpace = "nowrap";
    style.overflow = "hidden";
    style.textOverflow = "ellipsis";
  }
  if (clamp && clamp > 0) {
    style.display = "-webkit-box";
    style.WebkitBoxOrient = "vertical";
    style.WebkitLineClamp = clamp;
    style.overflow = "hidden";
  }
  return style;
}
