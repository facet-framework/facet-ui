/** @deprecated Use the colour roles in CSS, e.g. `var(--t-fg-default)` for `color.ink`. */
export { color } from "./tokens";
/** @deprecated Use `var(--t-font-sans)` and `var(--t-font-mono)`, or the `t-mono` class. */
export { font } from "./tokens";
/** @deprecated Use a typography role class (`t-text-<role>`) or `Text` from `@facet-tools/ui`. */
export { fontSize } from "./tokens";
/** @deprecated Use the spacing roles `--t-space-inset-*` and `--t-space-section-*`. */
export { space } from "./tokens";
/** @deprecated Use the intent roles `--t-intent-<tone>` or the `tone` of a component. */
export { MEANING_COLOR } from "./tokens";
/** @deprecated Use the motion roles `--t-motion-ease-out` and `--t-motion-duration-*`. */
export { motion } from "./tokens";
/** @deprecated Use the wash roles `--t-intent-<tone>-wash` or the `tone` of a component. */
export { MEANING_SURFACE } from "./tokens";
/** @deprecated Use the `tone` of `Text` from `@facet-tools/ui`. */
export { TONE_COLOR } from "./typography";
/** @deprecated Use a typography role class (`t-text-<role>`) or `Text` from `@facet-tools/ui`. */
export { VARIANT_STYLE } from "./typography";
/** @deprecated Use `Text` from `@facet-tools/ui`, or a typography role class (`t-text-<role>`). */
export { textStyle } from "./typography";
export type { Meaning, Status } from "./tokens";
export type { TextStyleOptions, TextTone, TextVariant } from "./typography";
