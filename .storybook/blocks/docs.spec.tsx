import { render, screen, within } from "@testing-library/react";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { A11Y_CONTRACTS } from "../../src/a11y/contracts";
import * as primitives from "../../src/primitives";
import * as root from "../../src/index";
import { exportedComponents } from "../../test/exported-components";
import { Overview } from "../pages/introduction/FirstPage";
import { catalogue, componentGroups, titleOf } from "./catalogue";
import { Accessibility } from "./ComponentPage";
import { linkTarget } from "./DocMarkdown";
import { galleryEntries, matches, type StoryModule, tileStory } from "./galleryTiles";
import { forcedColors, migration, publicTokens, token, tokenBudget, tokenGroups } from "./tokens";

// The Storybook runtime ships as ES modules and needs a running manager; the blocks under test
// only need their names.
jest.mock("@storybook/addon-docs/blocks", () => {
  const Stub = () => null;
  return {
    ArgTypes: Stub,
    Controls: Stub,
    DocsContainer: Stub,
    Markdown: Stub,
    Primary: Stub,
    Stories: Stub,
    useOf: () => ({}),
  };
});
jest.mock("@mdx-js/react", () => ({
  MDXProvider: ({ children }: { children: unknown }) => children,
}));
jest.mock("storybook/theming", () => ({ create: (vars: unknown) => vars }));
jest.mock("storybook/preview-api", () => ({
  addons: { getChannel: () => ({ on() {}, off() {}, emit() {} }) },
}));
jest.mock("storybook/internal/core-events", () => ({
  GLOBALS_UPDATED: "globalsUpdated",
  NAVIGATE_URL: "navigateUrl",
  SET_GLOBALS: "setGlobals",
}));

const repository = join(__dirname, "../..");

// The package entries, read from source so the test needs no build.
const components = exportedComponents((file) => {
  if (file.endsWith("/dist/index.cjs")) return root as Record<string, unknown>;
  if (file.endsWith("/dist/primitives.cjs")) return primitives as Record<string, unknown>;
  return {};
});

/** Every `title:` of a story file below the folder. */
function storyTitles(dir: string): string[] {
  return readdirSync(join(repository, dir), { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".stories.tsx"))
    .flatMap((file) => {
      const source = readFileSync(join(repository, dir, file), "utf8");
      const title =
        /^\s+title: "((?:Components|Foundations|Patterns|Templates|Deprecated)\/[^"]+)"/m.exec(
          source,
        );
      return title ? [title[1]] : [];
    });
}

describe("component catalogue", () => {
  const rootNames = components
    .filter(({ key }) => !key.startsWith("./primitives/"))
    .map(({ name }) => name);
  const titles = new Set(storyTitles("src"));

  it("lists every component of the root entry, and nothing else", () => {
    expect(rootNames.length).toBeGreaterThan(50);
    expect(catalogue.map(({ name }) => name).sort()).toEqual([...rootNames].sort());
  });

  it("files every component under a group", () => {
    for (const entry of catalogue) expect(componentGroups).toContain(entry.group);
  });

  it.each(catalogue)("$name has a story file under its title", (entry) => {
    expect(titles).toContain(titleOf(entry));
  });

  it("gives every story file of a component its own title", () => {
    const all = storyTitles("src");
    expect(all.length).toBe(new Set(all).size);
  });
});

describe("component gallery", () => {
  // The folder `Gallery.tsx` globs; the gallery reads every story file in it.
  const folder = "src/facet/stories";
  const modules: Record<string, StoryModule> = Object.fromEntries(
    readdirSync(join(repository, folder))
      .filter((file) => file.endsWith(".stories.tsx"))
      .map((file) => [file, jest.requireActual(join(repository, folder, file)) as StoryModule]),
  );
  const entries = galleryEntries(modules);
  const rootNames = components
    .filter(({ key }) => !key.startsWith("./primitives/"))
    .map(({ name }) => name);

  it("reads the story files from the folder the test reads", () => {
    const source = readFileSync(join(__dirname, "Gallery.tsx"), "utf8");
    expect(source).toContain(`import.meta.glob<StoryModule>("../../${folder}/*.stories.tsx"`);
  });

  it("shows every public component exactly once", () => {
    const names = entries.map(({ entry }) => entry.name);
    expect(new Set(names).size).toBe(names.length);
    expect([...names].sort()).toEqual([...rootNames].sort());
  });

  it.each(entries.map((item) => [item.entry.name, item] as const))(
    "%s shows a story of its own file at a scale that fits",
    (_name, item) => {
      expect(modules[item.file][item.story]).toEqual(expect.any(Object));
      expect(item.scale).toBeGreaterThan(0);
      expect(item.scale).toBeLessThanOrEqual(1);
    },
  );

  it("takes the story the file names for its tile, else Primary, else the first", () => {
    const meta = { title: "Components/Actions/Button" };
    expect(tileStory({ default: meta, Primary: {}, Other: {} })).toBe("Primary");
    expect(tileStory({ default: meta, __namedExportsOrder: ["First", "Second"] })).toBe("First");
    expect(
      tileStory({
        default: { ...meta, parameters: { gallery: { story: "Gallery" } } },
        Gallery: {},
      }),
    ).toBe("Gallery");
    expect(
      tileStory({
        default: { ...meta, parameters: { gallery: { story: "Missing" } } },
        Primary: {},
      }),
    ).toBeUndefined();
  });

  it("fails loudly for a component without a story file", () => {
    const { ["Button.stories.tsx"]: _button, ...rest } = modules;
    expect(() => galleryEntries(rest)).toThrow("Button has no story file");
  });

  it("filters by name, ignoring case and spaces", () => {
    const names = (query: string) =>
      entries.filter((item) => matches(item, query)).map(({ entry }) => entry.name);
    expect(names("chart")).toEqual(["BarChart", "LineChart", "BandChart"]);
    expect(names("Text input")).toEqual(["TextInput"]);
    expect(names("")).toHaveLength(entries.length);
  });
});

describe("accessibility section of a component page", () => {
  const contracts = Object.entries(A11Y_CONTRACTS);

  it.each(contracts.filter(([, contract]) => contract.keyboard.length))(
    "%s shows its role and every key of its contract",
    (key, contract) => {
      const { container, unmount } = render(<Accessibility contractKey={key} />);
      const keys = within(container).getByLabelText("Keyboard");
      expect(within(keys).getAllByRole("term")).toHaveLength(contract.keyboard.length);
      expect(container).toHaveTextContent(contract.role);
      unmount();
    },
  );

  it.each(contracts.filter(([, contract]) => !contract.keyboard.length))(
    "%s shows its role and says it takes no keys",
    (key, contract) => {
      const { container, unmount } = render(<Accessibility contractKey={key} />);
      expect(within(container).queryByLabelText("Keyboard")).toBeNull();
      expect(container).toHaveTextContent("It takes no keyboard input of its own.");
      expect(container).toHaveTextContent(contract.role);
      unmount();
    },
  );

  it("renders nothing for an export without a contract", () => {
    const { container } = render(<Accessibility contractKey="root:Unknown" />);
    expect(container).toBeEmptyDOMElement();
  });
});

describe("document links", () => {
  it("opens a document with a page as that page", () => {
    expect(linkTarget("principles.md", "docs/design-system")).toBe(
      "?path=/docs/introduction-principles--docs",
    );
    expect(linkTarget("../accessibility.md#contrast", "docs/design-system")).toBe(
      "?path=/docs/foundations-accessibility--docs#contrast",
    );
  });

  it("opens any other file of the repository on GitHub", () => {
    expect(linkTarget("../../src/a11y/contracts.ts", "docs/design-system")).toBe(
      "https://github.com/facet-framework/facet-ui/blob/main/src/a11y/contracts.ts",
    );
  });

  it("leaves web addresses, anchors and Storybook paths as they are", () => {
    for (const href of ["https://www.w3.org/", "#rules", "?path=/docs/tokens-reference--docs"]) {
      expect(linkTarget(href, "docs")).toBe(href);
    }
  });
});

describe("token build output on the docs pages", () => {
  it("shows exactly the public roles, within the budget", () => {
    expect(publicTokens.length).toBeGreaterThan(0);
    expect(publicTokens.length).toBeLessThanOrEqual(tokenBudget);
    expect(new Set(publicTokens.map(({ group }) => group))).toEqual(
      new Set(tokenGroups.map(({ group }) => group)),
    );
  });

  it("writes each colour as the oklch() the build emits, in both modes", () => {
    for (const role of publicTokens.filter(({ type }) => type === "color")) {
      expect(role.values.dark).toMatch(/^oklch\(/);
      expect(role.values.light).toMatch(/^oklch\(/);
    }
  });

  it("fails loudly for a name that is not public", () => {
    expect(() => token("--t-not-a-role")).toThrow("--t-not-a-role is not a public role.");
  });

  it("maps forced colours for public roles only", () => {
    const names = new Set(publicTokens.map(({ name }) => name));
    expect(forcedColors.length).toBeGreaterThan(0);
    for (const role of forcedColors) expect(names).toContain(role.name);
  });

  it("lists retired names only, never a public role", () => {
    const names = new Set(publicTokens.map(({ name }) => name));
    expect(migration.length).toBeGreaterThan(0);
    for (const entry of migration) expect(names).not.toContain(entry.from);
  });
});

describe("get started", () => {
  it("renders the first page it shows", () => {
    render(<Overview />);
    expect(screen.getByRole("heading", { level: 1, name: "Overview" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Areas" })).toBeInTheDocument();
    expect(screen.getByTestId("app-shell")).toHaveAttribute("data-t-theme", "facet");
  });

  it("imports from the package alone", () => {
    const code = readFileSync(join(__dirname, "../pages/introduction/FirstPage.tsx"), "utf8");
    const modules = [...code.matchAll(/from "([^"]+)"/g)].map((match) => match[1]);
    expect(modules).toEqual(["@facet-tools/ui"]);
  });

  it("tells the reader to import the stylesheet the package exports", () => {
    const page = readFileSync(join(__dirname, "../pages/introduction/GetStarted.mdx"), "utf8");
    const exported = JSON.parse(readFileSync(join(repository, "package.json"), "utf8")).exports;
    expect(Object.keys(exported)).toContain("./styles.css");
    expect(page).toContain("/styles.css");
  });
});
