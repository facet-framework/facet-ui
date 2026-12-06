import type { ReactNode } from "react";
import { Icon } from "../../src/facet";

export type DoDontSide = {
  /** Says what the example shows, so the caption reads without the picture. */
  caption: string;
  /** The live example, made of FACET components. */
  render: () => ReactNode;
};

/** One rule: a heading, one sentence why, and a rendered pair. */
export type DoDontRule = { rule: string; why: string; do: DoDontSide; dont: DoDontSide };

/**
 * A rule as a heading, one sentence on why, and the right and the wrong way side by side.
 * Both sides are live components. The don't side is marked by its caption, its edge and an icon,
 * never by colour alone.
 */
export function DoDont({ rule, why, do: good, dont: bad }: DoDontRule) {
  return (
    <section className="facet-dodont sb-unstyled" aria-label={rule}>
      <h3 className="facet-dodont__rule t-text t-text-heading">{rule}</h3>
      <p className="facet-dodont__why t-text t-text-body">{why}</p>
      <div className="facet-dodont__pair">
        <Side verdict="Do" side={good} />
        <Side verdict="Don't" side={bad} />
      </div>
    </section>
  );
}

function Side({ verdict, side }: { verdict: "Do" | "Don't"; side: DoDontSide }) {
  const dont = verdict === "Don't";
  return (
    <figure className={`facet-dodont__side${dont ? " facet-dodont__side--dont" : ""}`}>
      <div className="facet-dodont__stage">{side.render()}</div>
      <figcaption className="facet-dodont__caption t-text t-text-base">
        <span className="facet-dodont__verdict">
          <Icon name={dont ? "close" : "check"} size={14} />
          {verdict}
        </span>
        <span>{side.caption}</span>
      </figcaption>
    </figure>
  );
}

/** Every rule of a page, in order. */
export function DoDontList({ rules }: { rules: DoDontRule[] }) {
  return (
    <>
      {rules.map((rule) => (
        <DoDont key={rule.rule} {...rule} />
      ))}
    </>
  );
}
