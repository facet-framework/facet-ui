import {
  catalogue,
  type CatalogueEntry,
  type ComponentGroup,
  componentGroups,
  docsPath,
  titleOf,
} from "./catalogue";

/**
 * How a story file shows its component on the gallery, set as `parameters.gallery` on its meta.
 * Without it the tile renders the `Primary` story, or the first story of the file.
 */
export type GalleryTile = {
  /** The export name of the story the tile renders, e.g. a `Gallery` story made for the tile. */
  story?: string;
  /**
   * Renders the story at this fraction of its size, for a page or a large chart that needs more
   * room than a tile has. The story is laid out at the tile width divided by the scale.
   */
  scale?: number;
  /** The story takes the full width of the tile, as a field, a bar or a chart does. */
  fill?: boolean;
  /** The story fills the tile edge to edge without the tile's padding, as an app frame does. */
  bleed?: boolean;
  /** Args the tile sets over the story's own, e.g. to let a shell follow the mode of the page. */
  args?: Record<string, unknown>;
};

/** A story file as a module: its meta as the default export and one export per story. */
export type StoryModule = {
  default: { title?: string; tags?: string[]; parameters?: { gallery?: GalleryTile } };
  /** The story exports in source order; Storybook's CSF compiler adds it. */
  __namedExportsOrder?: string[];
  [name: string]: unknown;
};

export type GalleryEntry = {
  entry: CatalogueEntry;
  /** The story file the tile comes from. */
  file: string;
  /** The export name of the story the tile renders. */
  story: string;
  tags: string[];
  scale: number;
  fill: boolean;
  bleed: boolean;
  args: Record<string, unknown>;
  /** The component's docs page. */
  path: string;
};

/** The story a tile renders: the one `parameters.gallery` names, else `Primary`, else the first. */
export function tileStory(module: StoryModule): string | undefined {
  const named = module.default.parameters?.gallery?.story;
  const stories =
    module.__namedExportsOrder ??
    Object.keys(module).filter((key) => key !== "default" && !key.startsWith("__"));
  if (named) return stories.includes(named) ? named : undefined;
  return stories.includes("Primary") ? "Primary" : stories[0];
}

/**
 * One tile per catalogue entry, in the order of the catalogue, from the story files whose title
 * belongs to a component. A story file without a catalogue entry is left out; an entry without a
 * story file, or whose tile story does not exist, fails loudly.
 */
export function galleryEntries(modules: Record<string, StoryModule>): GalleryEntry[] {
  const byTitle = new Map(
    Object.entries(modules)
      .filter(([, module]) => module.default?.title)
      .map(([file, module]) => [module.default.title as string, { file, module }]),
  );
  return catalogue.map((entry) => {
    const found = byTitle.get(titleOf(entry));
    if (!found) throw new Error(`${entry.name} has no story file titled ${titleOf(entry)}.`);
    const { file, module } = found;
    const story = tileStory(module);
    if (!story) throw new Error(`${file} has no story for its gallery tile.`);
    const tile = module.default.parameters?.gallery ?? {};
    return {
      entry,
      file,
      story,
      tags: module.default.tags ?? [],
      scale: tile.scale ?? 1,
      fill: tile.fill ?? false,
      bleed: tile.bleed ?? false,
      args: tile.args ?? {},
      path: docsPath(titleOf(entry)),
    };
  });
}

/** The entries by group, in the order of the sidebar; a group without entries is left out. */
export function byGroup<T extends GalleryEntry>(entries: T[]) {
  return componentGroups
    .map((group: ComponentGroup) => ({
      group,
      entries: entries.filter(({ entry }) => entry.group === group),
    }))
    .filter(({ entries: inGroup }) => inGroup.length > 0);
}

/** Whether an entry's name contains the query, ignoring case and spaces. */
export function matches(entry: GalleryEntry, query: string) {
  const needle = query.replace(/\s+/g, "").toLowerCase();
  return entry.entry.name.toLowerCase().includes(needle);
}
