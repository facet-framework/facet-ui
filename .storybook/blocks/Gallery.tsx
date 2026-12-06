import { composeStory } from "@storybook/react-vite";
import {
  Component,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useContext,
  useId,
  useState,
} from "react";
import { SearchField, Surface, Text, TextProvider } from "../../src/facet";
import { DocsMode, docsComponents } from "../docs";
import { navigate } from "../navigate";
import { StatusBadge } from "./ComponentPage";
import {
  byGroup,
  type GalleryEntry,
  galleryEntries,
  matches,
  type StoryModule,
} from "./galleryTiles";

const modules = import.meta.glob<StoryModule>("../../src/facet/stories/*.stories.tsx", {
  eager: true,
});

type Tile = GalleryEntry & { Story: ReturnType<typeof composeStory> };

/** Every tile with its story composed once, with the args, decorators and render of its file. */
const tiles: Tile[] = galleryEntries(modules).map((item) => {
  const module = modules[item.file];
  return {
    ...item,
    Story: composeStory(
      module[item.story] as Parameters<typeof composeStory>[0],
      module.default as Parameters<typeof composeStory>[1],
      undefined,
      item.story,
    ),
  };
});

/** One tile that fails to render leaves its preview empty instead of breaking the page. */
class TileBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * One component as a card: its primary story in a preview that takes no focus and no clicks,
 * then its name, status and purpose. The name is the link to the component's page; it covers
 * the whole card.
 */
function GalleryTile({ item }: { item: Tile }) {
  const { Story } = item;
  const mode = useContext(DocsMode);
  const describedBy = useId();
  // A stable component needs no badge; the others say what they are.
  const unstable = ["beta", "new", "deprecated"].some((tag) => item.tags.includes(tag));
  return (
    <li className="facet-gallery__item">
      <Surface variant="raised" pad={false} className="facet-gallery__card">
        <div className="facet-gallery__preview" inert>
          <div
            className="facet-gallery__stage"
            data-t-theme="facet"
            data-t-mode={mode}
            data-fill={item.fill || undefined}
            data-bleed={item.bleed || undefined}
            style={{ "--facet-gallery-scale": item.scale } as CSSProperties}
          >
            <TileBoundary>
              <Story {...item.args} />
            </TileBoundary>
          </div>
        </div>
        <div className="facet-gallery__body">
          <div className="facet-gallery__title">
            <a
              href={item.path}
              className="facet-gallery__link sb-unstyled t-text t-text-heading"
              aria-describedby={describedBy}
              onClick={(event: MouseEvent<HTMLAnchorElement>) => {
                // The component page opens in the manager, not inside the docs frame.
                event.preventDefault();
                navigate(item.path);
              }}
            >
              {item.entry.name}
            </a>
            {unstable ? <StatusBadge tags={item.tags} /> : null}
          </div>
          <Text
            as="p"
            id={describedBy}
            variant="meta"
            tone="secondary"
            className="facet-gallery__purpose"
          >
            {item.entry.purpose.replace(/`/g, "")}
          </Text>
        </div>
      </Surface>
    </li>
  );
}

const H2 = docsComponents.h2;

/**
 * Every component of the catalogue as a card with its live primary story, grouped by task in
 * the order of the sidebar. The tiles come from the story files, so a new component appears
 * here with its story file.
 */
export function ComponentGallery() {
  const [query, setQuery] = useState("");
  const groups = byGroup(tiles.filter((item) => matches(item, query)));
  return (
    <TextProvider locale="en">
      <div className="facet-gallery">
        <div className="facet-gallery__filter">
          <SearchField
            label="Filter components"
            placeholder="Filter by name"
            value={query}
            onValueChange={setQuery}
          />
        </div>
        {groups.map(({ group, entries: inGroup }) => {
          const id = `gallery-${group.toLowerCase().replace(/\s+/g, "-")}`;
          return (
            <section key={group} aria-labelledby={id}>
              <H2 id={id}>
                {group} <span className="facet-gallery__count">{inGroup.length}</span>
              </H2>
              <ul className="facet-gallery__grid sb-unstyled">
                {inGroup.map((item) => (
                  <GalleryTile key={item.entry.name} item={item} />
                ))}
              </ul>
            </section>
          );
        })}
        {groups.length === 0 ? (
          <Text as="p" variant="body" tone="secondary">
            No component is named like “{query}”.
          </Text>
        ) : null}
      </div>
    </TextProvider>
  );
}
