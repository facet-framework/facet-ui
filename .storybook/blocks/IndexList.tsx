import type { MouseEvent } from "react";
import { Icon, type IconName, ListRow, Surface } from "../../src/facet";
import { isStorybookPath, navigate } from "../navigate";
import { catalogue, type ComponentGroup, docsPath, titleOf } from "./catalogue";

export type IndexItem = {
  title: string;
  /** One sentence on what the page is for. */
  sub?: string;
  /** A Storybook path, e.g. `?path=/docs/foundations-colour--docs`. */
  path: string;
  icon?: IconName;
};

/** A link to another entry opens it in the manager, not inside the docs frame. */
function followInManager(event: MouseEvent<HTMLElement>) {
  const link = (event.target as HTMLElement).closest("a");
  const href = link?.getAttribute("href") ?? undefined;
  if (!isStorybookPath(href) || event.defaultPrevented) return;
  event.preventDefault();
  navigate(href);
}

/** Pages as FACET list rows on a flush surface: the look of every index in the system. */
export function IndexList({ items, label }: { items: IndexItem[]; label: string }) {
  return (
    // The rows are links; the surface only routes their clicks to the manager.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions
    <nav aria-label={label} className="facet-index sb-unstyled" onClick={followInManager}>
      <Surface pad={false}>
        {items.map((item) => (
          <ListRow
            key={item.path}
            href={item.path}
            title={item.title}
            sub={item.sub}
            lead={item.icon ? <Icon name={item.icon} size={18} /> : undefined}
            trail={<Icon name="forward" size={16} />}
          />
        ))}
      </Surface>
    </nav>
  );
}

/** The components of one task group as an index list. */
export function ComponentIndex({ group }: { group: ComponentGroup }) {
  const items = catalogue
    .filter((entry) => entry.group === group)
    .map((entry) => ({ title: entry.name, sub: entry.purpose, path: docsPath(titleOf(entry)) }));
  return <IndexList label={group} items={items} />;
}
