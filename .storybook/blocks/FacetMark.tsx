/**
 * The FACET mark: two equal blocks, offset. It takes its colours from the mode it stands in,
 * the ink from the default text and the offset block from the signal.
 */
export function FacetMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      className="facet-mark"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="0" y="0" width="44" height="78" fill="var(--t-fg-default)" />
      <rect x="56" y="22" width="44" height="78" fill="var(--t-intent-signal)" />
    </svg>
  );
}
