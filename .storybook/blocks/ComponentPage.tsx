import { Controls, Primary, Stories, useOf } from "@storybook/addon-docs/blocks";
import { Fragment, type ReactNode } from "react";
import pkg from "../../package.json";
import { A11Y_CONTRACTS, type A11yContract } from "../../src/a11y/contracts";
import { Badge, Kbd, KeyValue, Text } from "../../src/facet";
import { docsComponents, nameClass } from "../docs";
import { CodeBlock } from "./CodeBlock";
import { docsPath, entryOf, titleOf } from "./catalogue";
import { DoDontList } from "./DoDont";
import type { Guidance } from "./guidance";
import { IndexList } from "./IndexList";

const { h1: H1, h2: H2, ul: List } = docsComponents;

/**
 * A guidance line with inline Markdown: text between backticks is set as code, and
 * `[label](?path=…)` is a link to another entry.
 */
export function inline(text: string): ReactNode {
  const Link = docsComponents.a;
  return text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\))/).map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`"))
      return (
        <code key={index} className={nameClass(part.slice(1, -1))}>
          {part.slice(1, -1)}
        </code>
      );
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);
    if (link) {
      return (
        <Link key={index} href={link[2]}>
          {link[1]}
        </Link>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

const statusTone = { stable: "ok", beta: "warn", new: "signal", deprecated: "bad" } as const;
type Status = keyof typeof statusTone;

/** The lifecycle badge of the page, from the tags of its story file. */
export function StatusBadge({ tags }: { tags: string[] }) {
  const status = (["deprecated", "beta", "new", "stable"] as Status[]).find((tag) =>
    tags.includes(tag),
  );
  if (!status) return null;
  return <Badge tone={statusTone[status]}>{status[0].toUpperCase() + status.slice(1)}</Badge>;
}

const focusLabel: Record<A11yContract["focus"]["model"], string> = {
  none: "Nothing inside takes focus.",
  native: "Native focus order.",
  roving: "One tab stop; the arrow keys move between the items.",
  trap: "Focus moves in, stays inside and returns to the opener.",
  return: "Focus moves in when it opens and returns to the opener when it closes.",
  slots: "No focus logic of its own; its content decides.",
};

const announcementLabel: Record<A11yContract["announcements"]["kind"], string> = {
  none: "Nothing.",
  status: "Politely, as a status.",
  alert: "At once, as an alert.",
};

/** The keys as key caps: `Home, End` becomes two caps. */
const keyCaps = (keys: string) => keys.split(/,\s*/).map((key) => <Kbd key={key}>{key}</Kbd>);

/** The accessibility contract of the component, read from `src/a11y/contracts.ts`. */
export function Accessibility({ contractKey }: { contractKey: string }) {
  const contract = A11Y_CONTRACTS[contractKey];
  if (!contract) return null;
  return (
    <>
      <dl className="facet-contract sb-unstyled">
        <KeyValue label="Role" value={<code>{contract.role}</code>} />
        <KeyValue label="Name" value={inline(contract.name.note)} />
        <KeyValue
          label="Focus"
          value={
            <>
              {focusLabel[contract.focus.model]} {inline(contract.focus.note)}
            </>
          }
        />
        <KeyValue
          label="Announces"
          value={
            <>
              {announcementLabel[contract.announcements.kind]}{" "}
              {contract.announcements.kind === "none" ? null : inline(contract.announcements.note)}
            </>
          }
        />
      </dl>
      {contract.keyboard.length ? (
        <dl className="facet-contract facet-contract--keys sb-unstyled" aria-label="Keyboard">
          {contract.keyboard.map((interaction) => (
            <KeyValue
              key={interaction.id}
              label={<span className="facet-keys">{keyCaps(interaction.keys)}</span>}
              value={inline(interaction.effect)}
            />
          ))}
        </dl>
      ) : (
        <Text as="p" variant="body" tone="secondary" className="facet-docs__p">
          It takes no keyboard input of its own.
        </Text>
      )}
    </>
  );
}

/** A list of guidance lines in the docs typography. */
const Lines = ({ lines }: { lines: string[] }) => (
  <List>
    {lines.map((line) => (
      <li key={line}>{inline(line)}</li>
    ))}
  </List>
);

/**
 * The page of every component: title and status, what it is for, the primary story with its
 * controls, when to use it, its rules, its accessibility contract, its props, every story, and
 * where to read on. The content comes from the story file (`parameters.facet`), the component's
 * JSDoc, the catalogue and the accessibility contract.
 */
export function ComponentPage() {
  const { preparedMeta } = useOf("meta", ["meta"]);
  const name = preparedMeta.title.split("/").pop() ?? preparedMeta.title;
  const classic = preparedMeta.title.startsWith("Deprecated/");
  const guidance = preparedMeta.parameters.facet as Guidance | undefined;
  const component = preparedMeta.component as
    { __docgenInfo?: { description?: string } } | undefined;
  const description =
    (preparedMeta.parameters.docs?.description?.component as string | undefined) ||
    component?.__docgenInfo?.description ||
    entryOf(name)?.purpose;
  const entry = classic ? `${pkg.name}/primitives` : pkg.name;
  const related = (guidance?.related ?? [])
    .map((other) => entryOf(other))
    .filter((other) => other !== undefined);
  return (
    <>
      <header className="facet-page-head">
        <div className="facet-page-head__title">
          <H1>{name}</H1>
          <StatusBadge tags={preparedMeta.tags ?? []} />
        </div>
        {description ? (
          <Text as="p" variant="body" className="facet-page-head__lead">
            {inline(description)}
          </Text>
        ) : null}
      </header>
      <CodeBlock code={`import { ${name} } from "${entry}";`} label="Copy import" />
      <Primary />
      <H2 id="props">Props</H2>
      <div className="facet-wide">
        <Controls />
      </div>
      {guidance ? (
        <>
          <H2 id="usage">Usage</H2>
          <div className="facet-columns">
            <section aria-labelledby="when-to-use">
              <h3 id="when-to-use" className="sb-unstyled facet-docs__h3 t-text t-text-heading">
                When to use
              </h3>
              <Lines lines={guidance.use} />
            </section>
            <section aria-labelledby="when-not">
              <h3 id="when-not" className="sb-unstyled facet-docs__h3 t-text t-text-heading">
                When not to use
              </h3>
              <Lines lines={guidance.avoid} />
            </section>
          </div>
        </>
      ) : null}
      {guidance?.rules?.length ? (
        <>
          <H2 id="do-and-dont">Do and don’t</H2>
          <DoDontList rules={guidance.rules} />
        </>
      ) : null}
      {A11Y_CONTRACTS[`${classic ? "primitives" : "root"}:${name}`] ? (
        <>
          <H2 id="accessibility">Accessibility</H2>
          <Accessibility contractKey={`${classic ? "primitives" : "root"}:${name}`} />
        </>
      ) : null}
      <Stories title={<H2 id="examples">Examples</H2>} includePrimary={false} />
      {related.length ? (
        <>
          <H2 id="related">Related</H2>
          <IndexList
            label={`Related to ${name}`}
            items={related.map((other) => ({
              title: other.name,
              sub: other.purpose,
              path: docsPath(titleOf(other)),
            }))}
          />
        </>
      ) : null}
    </>
  );
}
