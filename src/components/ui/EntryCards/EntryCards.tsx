import { forwardRef, type CSSProperties, type ReactNode } from "react";
import type { DomProps } from "../../../component-dom";
import { useText } from "../../../facet/i18n/TextProvider";
import { Grid } from "../../../facet/primitives/layout";
import { cx, legacyLogic, warnClassic } from "../legacy";

/** An entry point, as the caller knows it. */
export type EntryInput = {
  key: string;
  /** Subject term above the title, e.g. `PROMISES`. */
  tag: string;
  title: string;
  /** The number that matters, already formatted. */
  value: string;
  /** What it consists of — the number alone is not a statement. */
  valueMeta: string;
  /** One sentence: what there is to do here, or that there is nothing to do. */
  lead: string;
  /** Where it leads. If not given, the tile stays a piece of information. */
  action?: string;
  /** Custom drawing below the number — a bar, a band, a ring. */
  figure?: ReactNode;
  /** Something is outstanding here. Open entry points come first and carry a mark. */
  open?: boolean;
};

/** @deprecated Use `EntryInput`. */
export type EntryCard = EntryInput;

export type WithEntryCardsProps = DomProps & {
  entries: EntryInput[];
  onOpen?: (key: string) => void;
  emptyText?: string;
  /** Minimum width of a tile; the grid fills the rest itself. */
  cardWidth?: number;
  style?: CSSProperties;
  "data-testid"?: string;
};

/** @deprecated Use `WithEntryCardsProps`. */
export type EntryCardsProps = WithEntryCardsProps;

/**
 * Entry points as large surfaces in a `Grid`, each a `Surface` with the figure of a large
 * `Metric`. Open entry points come first; the sort is stable, so a field of tiles does not
 * reshuffle with every update.
 *
 * @deprecated Compose `Grid`, `Surface` and `Metric` from `@facet-tools/ui`.
 */
export const EntryCardsControl = forwardRef<HTMLDivElement, WithEntryCardsProps>(
  function EntryCardsControl(
    { entries, onOpen, emptyText, cardWidth = 260, className, ...rest },
    ref,
  ) {
    warnClassic("EntryCardsControl", "Grid, Surface and Metric");
    const { t } = useText();
    const sorted = entries
      .map((entry, index) => ({ entry, index }))
      .sort((a, b) => Number(!!b.entry.open) - Number(!!a.entry.open) || a.index - b.index)
      .map(({ entry }) => entry);
    return (
      <div ref={ref} className={cx("t-entry-cards", className)} {...rest}>
        {sorted.length ? (
          <Grid as="ul" min={cardWidth} gap={2} className="t-entry-cards__grid">
            {sorted.map((entry) => (
              <li key={entry.key}>
                <Card entry={entry} onOpen={onOpen} />
              </li>
            ))}
          </Grid>
        ) : (
          <p className="t-meta">{emptyText ?? t("elements.entryCards.empty")}</p>
        )}
      </div>
    );
  },
);

function Card({ entry, onOpen }: { entry: EntryInput; onOpen?: (key: string) => void }) {
  const className = cx(
    "t-surface t-pad t-entry-card",
    entry.open && "t-entry-card--open",
    onOpen && "t-interactive",
  );
  const body = (
    <>
      <span className="t-eyebrow t-entry-card__tag">
        {entry.open ? "▸ " : ""}
        {entry.tag}
      </span>
      <span className="t-h3">{entry.title}</span>
      <span className="t-metric t-metric--large">
        <span className="t-metric__value">{entry.value}</span>
        <span className="t-metric__label">{entry.valueMeta}</span>
      </span>
      {entry.figure ? <span>{entry.figure}</span> : null}
      <span className="t-text-meta t-entry-card__lead">{entry.lead}</span>
      {entry.action ? <span className="t-eyebrow t-entry-card__tag">{entry.action}</span> : null}
    </>
  );
  return onOpen ? (
    <button
      type="button"
      className={className}
      onClick={() => onOpen(entry.key)}
      data-entry={entry.key}
    >
      {body}
    </button>
  ) : (
    <div className={className} data-entry={entry.key}>
      {body}
    </div>
  );
}

/** @deprecated Compose `Grid`, `Surface` and `Metric` from `@facet-tools/ui`. */
export const EntryCards = EntryCardsControl;

/** @deprecated Compose `Grid`, `Surface` and `Metric` from `@facet-tools/ui`. */
export const withEntryCardsLogic = legacyLogic(
  "withEntryCardsLogic",
  "EntryCardsControl",
  EntryCardsControl,
);
