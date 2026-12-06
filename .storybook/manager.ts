import { GLOBALS_UPDATED, SET_GLOBALS } from "storybook/internal/core-events";
import { addons, type API, type State } from "storybook/manager-api";
import { create, type ThemeVars } from "storybook/theming";
import { defaultConfig, type TagBadgeParameters } from "storybook-addon-tag-badges/manager-helpers";
import brand from "./generated/brand.json";
import { resolveMode, type statusTags } from "./mode";

/** The manager theme of each mode, generated from the design tokens. */
const themes: Record<"dark" | "light", ThemeVars> = {
  dark: create(brand.themes.dark as ThemeVars),
  light: create(brand.themes.light as ThemeVars),
};

const systemDark = window.matchMedia("(prefers-color-scheme: dark)");

/**
 * Lifecycle badges. Their colours are custom properties from the generated manager stylesheet,
 * so a badge changes with the mode like the rest of the manager. `stable` is the normal case:
 * it shows on the page it belongs to, not on every entry of the sidebar.
 */
const badge = (tag: (typeof statusTags)[number], text: string, tooltip: string) => ({
  tags: tag,
  badge: {
    text,
    tooltip,
    style: {
      color: `var(--facet-badge-${tag}-fg)`,
      backgroundColor: `var(--facet-badge-${tag}-bg)`,
    },
  },
  ...(tag === "stable" ? { display: { sidebar: false, toolbar: true, mdx: true } } : {}),
});

const tagBadges: TagBadgeParameters = [
  badge("new", "New", "Added in this release."),
  badge("beta", "Beta", "Usable, but the API may still change."),
  badge("deprecated", "Deprecated", "Do not use in new code."),
  badge("stable", "Stable", "Ready for production."),
  ...defaultConfig.filter((entry) => {
    const tags = [entry.tags].flat();
    return !tags.some((tag) => typeof tag === "string" && ["new", "deprecated"].includes(tag));
  }),
];

/** Docs pages are for reading: no toolbar and no addon panel. Stories keep both. */
const isDocs = (state: State) => state.viewMode === "docs";

addons.setConfig({
  theme: themes[resolveMode(undefined, systemDark.matches)],
  layout: { panelPosition: "bottom", bottomPanelHeight: 280 },
  layoutCustomisations: {
    showToolbar: (state: State, value: boolean) => (isDocs(state) ? false : value),
    showPanel: (state: State, value: boolean) => (isDocs(state) ? false : value),
  },
  ui: { enableShortcuts: true },
  sidebar: { showRoots: true, collapsedRoots: ["deprecated"] },
  tagBadges,
});

/**
 * The manager follows the `tMode` toolbar global and, in the `system` and side-by-side views,
 * the operating system. One global drives the manager, the canvas and the docs.
 */
addons.register("facet/mode", (api: API) => {
  let mode: unknown = api.getGlobals().tMode;
  const apply = () => {
    const resolved = resolveMode(mode, systemDark.matches);
    document.documentElement.dataset.facetMode = resolved;
    // `setConfig` keeps the theme when Storybook re-applies its initial options.
    addons.setConfig({ theme: themes[resolved] });
    api.setOptions({ theme: themes[resolved] });
  };
  const follow = ({ globals }: { globals?: Record<string, unknown> }) => {
    if (!globals || globals.tMode === mode) return;
    mode = globals.tMode;
    apply();
  };
  api.on(SET_GLOBALS, follow);
  api.on(GLOBALS_UPDATED, follow);
  systemDark.addEventListener("change", apply);
  apply();
});

/**
 * The browser tab names the design system, not the tool. Storybook writes "… ⋅ Storybook" into
 * the title on every navigation and offers no option for it, so the suffix is replaced after
 * each write.
 */
const tabTitle = brand.themes.dark.brandTitle;
const renameTab = () => {
  const renamed = document.title.replace(/(^|\s⋅\s)Storybook$/, `$1${tabTitle}`);
  if (renamed !== document.title) document.title = renamed;
};
new MutationObserver(renameTab).observe(document.head, {
  subtree: true,
  childList: true,
  characterData: true,
});
renameTab();
