import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/react-vite";
import remarkGfm from "remark-gfm";

const generated = (file: string) => fileURLToPath(new URL(`./generated/${file}`, import.meta.url));
const source = (file: string) => fileURLToPath(new URL(`../src/${file}`, import.meta.url));

/**
 * The FACET Storybook: the documentation home of the design system. It shows the FACET
 * components, their patterns and templates, and the classic components under `Deprecated`.
 * `scripts/storybook-brand.mjs` writes `./generated/` from the design-token build first.
 */
const config: StorybookConfig = {
  stories: [
    "./pages/**/*.mdx",
    "../src/facet/**/*.stories.@(ts|tsx)",
    "../src/components/**/*.stories.@(ts|tsx)",
  ],
  // The favicon, the logos and the manager fonts; Storybook takes `favicon.svg` from here.
  staticDirs: [generated("static")],
  addons: [
    {
      name: "@storybook/addon-docs",
      options: { mdxPluginOptions: { mdxCompileOptions: { remarkPlugins: [remarkGfm] } } },
    },
    "@storybook/addon-a11y",
    "storybook-addon-tag-badges",
  ],
  framework: { name: "@storybook/react-vite", options: {} },
  typescript: { reactDocgen: "react-docgen-typescript" },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  // No onboarding checklist in the sidebar or the menu: this Storybook is documentation, not a
  // project being set up.
  features: {
    backgrounds: false,
    sidebarOnboardingChecklist: false,
    menuOnboardingChecklist: false,
  },
  tags: {
    deprecated: { defaultFilterSelection: "exclude" },
  },
  // A code sample on a docs page imports the package by its name, as an application does.
  viteFinal: (vite) => {
    const given = vite.resolve?.alias ?? [];
    const aliases = Array.isArray(given)
      ? given
      : Object.entries(given).map(([find, replacement]) => ({ find, replacement }));
    return {
      ...vite,
      resolve: {
        ...vite.resolve,
        alias: [
          { find: /^@facet-tools\/ui\/primitives$/, replacement: source("primitives.ts") },
          { find: /^@facet-tools\/ui$/, replacement: source("index.ts") },
          ...aliases,
        ],
      },
    };
  },
  managerHead: (head) => `${head}
    <meta name="color-scheme" content="dark light" />
    <style>${readFileSync(generated("manager.css"), "utf8")}</style>
    <style>${readFileSync(fileURLToPath(new URL("./storybook-chrome.css", import.meta.url)), "utf8")}</style>`,
};

export default config;
