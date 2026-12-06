import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Every interaction state lives in states.css, so each state looks the same in every component
 * (docs/design-system/states.md). The component stylesheets keep only their rest styles.
 */
const read = (name: string) =>
  readFileSync(join(__dirname, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");

// The role a component token points at, from its source; a role stands for itself.
const componentSources = [
  "internal/component.tokens.json",
  "internal/component-color.tokens.json",
].map(
  (name) =>
    JSON.parse(
      readFileSync(join(__dirname, "../../../packages/design-tokens/tokens", name), "utf8"),
    ) as Record<string, Record<string, { $value: string }>>,
);
const references = new Map(
  componentSources.flatMap((tree) =>
    Object.entries(tree).flatMap(([component, tokens]) =>
      Object.entries(tokens)
        .filter(([key]) => !key.startsWith("$"))
        .map(([key, { $value }]) => [
          `--t-${component}-${key}`,
          `--t-${$value.slice(1, -1).replaceAll(".", "-")}`,
        ]),
    ),
  ),
);
const roleOf = (name: string) => references.get(name) ?? name;

const selectors = (css: string) =>
  [...css.matchAll(/([^{};]*)\{/g)].map((m) => m[1].replace(/\s+/g, " ").trim());

const statePattern =
  /:hover|:active|:focus|:disabled|\[disabled\]|\[aria-disabled|\[aria-invalid|\[readonly\]|\[aria-busy/;

// Rules that are not a component's interaction state: the ring itself, the depth deck and the
// shell's focus mode, which react to where the reader is, and a field whose box draws its ring.
const allowed = new Set([
  ".t-app :focus-visible",
  ":where(.t-app :focus-visible)",
  '.t-depth[data-depth="1"]:hover, .t-depth[data-depth="2"]:hover, .t-depth:focus-within',
  ".t-crumbs__find input:focus-visible",
  '.t-shell[data-focus="on"] .t-shell__main:has(:is(.t-page > *, .t-surface):is(:hover, :focus-within)):not( :has(.t-sheet, [role="dialog"]) ) :is(.t-page > *, .t-surface):not(:hover, :focus-within, .t-float, .t-scrim)',
]);

describe("interaction states", () => {
  it.each(["base.css", "patterns.css", "shell.css", "layout.css", "type.css"])(
    "%s draws no interaction state of its own",
    (name) => {
      const found = selectors(read(name)).filter((s) => statePattern.test(s) && !allowed.has(s));
      expect(found).toEqual([]);
    },
  );

  it("draws disabled in colour, never with opacity or a filter", () => {
    const css = read("states.css");
    const bodies = [...css.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]);
    expect(bodies.filter((body) => /(^|;|\s)(opacity|filter)\s*:/.test(body))).toEqual([]);
  });

  it("reads colours from roles, directly or through a component token", () => {
    const css = read("states.css");
    const colours = [...css.matchAll(/var\((--t-[a-z0-9-]+)\)/g)].map((m) => roleOf(m[1]));
    expect(colours.filter((name) => name.startsWith("--t-ref-"))).toEqual([]);
    // The signal draws selection bars and edges; the other intents never mark a state.
    expect(colours.filter((name) => /^--t-intent-(?!signal(?:-wash)?$)/.test(name))).toEqual([]);
  });
});
