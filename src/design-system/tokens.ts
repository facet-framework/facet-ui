/**
 * Classic names for the role tokens of the token package, kept for at least the next minor
 * release so code that builds its own inline styles from them keeps working. Every value is a
 * reference to a role (`var(--t-…)`); the components of this package do not read them.
 *
 * @deprecated Read the roles in CSS (`var(--t-fg-default)`) or use the class of a component.
 */

/**
 * The classic colour names and the role each one reads.
 *
 * @deprecated Use the colour roles in CSS: `--t-bg-*`, `--t-fg-*`, `--t-border-*`,
 * `--t-intent-*`, `--t-overlay-scrim` and `--t-scale-seq-*`.
 */
export const color = {
  paper: "var(--t-bg-ground)",
  surface: "var(--t-bg-surface)",
  tint: "var(--t-bg-sunken)",
  tint2: "var(--t-bg-selected)",
  line: "var(--t-border-default)",
  line2: "var(--t-border-strong)",
  ink: "var(--t-fg-default)",
  soft: "var(--t-fg-secondary)",
  dim: "var(--t-fg-muted)",
  faint: "var(--t-fg-faint)",
  signal: "var(--t-intent-signal)",
  signalSoft: "var(--t-intent-signal-wash)",
  signalMid: "var(--t-intent-signal)",
  due: "var(--t-intent-bad)",
  dueSoft: "var(--t-intent-bad-wash)",
  ok: "var(--t-intent-ok)",
  okSoft: "var(--t-intent-ok-wash)",
  plan: "var(--t-intent-plan)",
  scrim: "var(--t-overlay-scrim)",
  heat1: "var(--t-scale-seq-1)",
  heat2: "var(--t-scale-seq-2)",
  heat3: "var(--t-scale-seq-3)",
  heat4: "var(--t-scale-seq-4)",
} as const;

/** @deprecated Use `--t-font-sans` and `--t-font-mono`, or the `t-mono` class. */
export const font = {
  sans: "var(--t-font-sans)",
  mono: "var(--t-font-mono)",
} as const;

/**
 * Classic names for the typography roles of the token package. Each entry points at the
 * size of the role that replaces the classic size. The three small capitals steps map
 * to three roles, so `label`, `caption` and `micro` stay distinct sizes (12, 11 and 10 px).
 *
 * @deprecated Use a typography role class (`t-text-<role>`) or `Text` from `@facet-tools/ui`.
 */
export const fontSize = {
  micro: "var(--t-text-meta-size)",
  caption: "var(--t-text-meta-size)",
  label: "var(--t-text-meta-size)",
  meta: "var(--t-text-meta-size)",
  body: "var(--t-text-base-size)",
  base: "var(--t-text-base-size)",
  lead: "var(--t-text-body-size)",
  title: "var(--t-text-heading-size)",
  display: "var(--t-text-title-size)",
  hero: "var(--t-text-display-size)",
} as const;

/** @deprecated Use the spacing roles `--t-space-2xs` to `--t-space-3xl`. */
export const space = {
  s1: "var(--t-space-xs)",
  s2: "var(--t-space-sm)",
  s3: "var(--t-space-md)",
  s4: "var(--t-space-lg)",
  s5: "var(--t-space-xl)",
  s6: "var(--t-space-2xl)",
  s7: "var(--t-space-3xl)",
} as const;

/**
 * The classic motion names and the role each one reads.
 *
 * @deprecated Use the motion roles in CSS: `--t-motion-ease-out` and `--t-motion-duration-*`.
 */
export const motion = {
  ease: "var(--t-motion-ease-out)",
  reveal: "var(--t-motion-duration-move)",
  fade: "var(--t-motion-duration-hit)",
  open: "var(--t-motion-duration-enter)",
  hit: "var(--t-motion-duration-hit)",
} as const;

/**
 * The four meaning colours. They never stand alone — rank, weight or position
 * carry the same statement a second time.
 *
 * @deprecated Use the intent vocabulary `neutral`, `signal`, `ok`, `warn`, `plan` and `bad`.
 */
export type Meaning = "neutral" | "signal" | "ok" | "plan" | "due";

/** @deprecated Use the intent roles `--t-intent-<tone>` or a component's `tone`. */
export const MEANING_COLOR: Record<Meaning, string> = {
  neutral: color.ink,
  signal: color.signal,
  ok: color.ok,
  plan: color.plan,
  due: color.due,
};

/** @deprecated Use the wash roles `--t-intent-<tone>-wash` or a component's `tone`. */
export const MEANING_SURFACE: Record<Meaning, string> = {
  neutral: color.tint,
  signal: color.signalSoft,
  ok: color.okSoft,
  plan: color.tint,
  due: color.dueSoft,
};

/**
 * The loading states of a classic view.
 *
 * @deprecated Use the `state` of the current components (`Skeleton`, `EmptyState`, `ErrorState`).
 */
export type Status = "ready" | "loading" | "empty" | "error";
