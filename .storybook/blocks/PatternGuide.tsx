import { Icon } from "../../src/facet";
import { docsComponents } from "../docs";
import { docsPath, entryOf, titleOf } from "./catalogue";
import { inline } from "./ComponentPage";
import { IndexList } from "./IndexList";

const { h2: H2, h3: H3, ul: List } = docsComponents;

const Lines = ({ lines }: { lines: string[] }) => (
  <List>
    {lines.map((line) => (
      <li key={line}>{inline(line)}</li>
    ))}
  </List>
);

/** The rules of a pattern: what to do beside what to avoid. */
export function RuleColumns({ dos, donts }: { dos: string[]; donts: string[] }) {
  return (
    <div className="facet-columns">
      <section aria-labelledby="rules-do">
        <H3 id="rules-do">
          <span className="facet-rule-head facet-rule-head--do">
            <Icon name="check" size={16} /> Do
          </span>
        </H3>
        <Lines lines={dos} />
      </section>
      <section aria-labelledby="rules-dont">
        <H3 id="rules-dont">
          <span className="facet-rule-head facet-rule-head--dont">
            <Icon name="close" size={16} /> Don’t
          </span>
        </H3>
        <Lines lines={donts} />
      </section>
    </div>
  );
}

export type Pattern = {
  /** How the parts work together, one statement each. */
  solution: string[];
  whenNot: string[];
  dos: string[];
  donts: string[];
  /** The keys and the focus order of the whole pattern. */
  keyboard: string[];
  /** The exports it is made of. */
  components: string[];
};

/** Everything a pattern page says below its live example, in a fixed order. */
export function PatternGuide({ solution, whenNot, dos, donts, keyboard, components }: Pattern) {
  const parts = components.map((name) => entryOf(name)).filter((entry) => entry !== undefined);
  return (
    <>
      <H2 id="solution">Solution</H2>
      <Lines lines={solution} />
      <H2 id="rules">Rules</H2>
      <RuleColumns dos={dos} donts={donts} />
      <H2 id="when-not">When not to use it</H2>
      <Lines lines={whenNot} />
      <H2 id="keyboard">Keyboard</H2>
      <Lines lines={keyboard} />
      <H2 id="components">Made of</H2>
      <IndexList
        label="Components of the pattern"
        items={parts.map((entry) => ({
          title: entry.name,
          sub: entry.purpose,
          path: docsPath(titleOf(entry)),
        }))}
      />
    </>
  );
}
