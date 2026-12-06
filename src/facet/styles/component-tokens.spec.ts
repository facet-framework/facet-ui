import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import postcss, { type ChildNode, type Declaration, type Root } from "postcss";

/**
 * Component CSS reads a component's look through its component tokens, and a component token
 * points at a role (docs/design-system/component-tokens.md). The rules, checked on every
 * stylesheet of `src/facet/styles`:
 *
 * 1. No primitive: nothing reads a `--t-ref-*` token.
 * 2. No raw colour anywhere, and no raw pixel length in a spacing, radius or border property,
 *    except a declaration under a `stylelint-disable` comment for that literal, with its reason.
 * 3. A rule that styles a component reads no role of the categories its component tokens cover:
 *    surfaces, text, borders, depth, spacing and radius. Every component has tokens for each of
 *    them, so the rule reads `--t-btn-bg`, not `--t-bg-raised`. The role applicators below set
 *    a role by name and are the only rules that read these roles.
 * 4. Every component token that the CSS reads exists, and every component token in the source is
 *    read somewhere, so no token is left behind when a rule stops reading it.
 * 5. The component tokens of the two component sources point at a role: no raw value, no
 *    primitive and no other component's token.
 */

const styles = __dirname;
const tokenDir = join(__dirname, "../../../packages/design-tokens/tokens");
const srcDir = join(__dirname, "../..");

const stylesheets = readdirSync(styles)
  .filter((name) => name.endsWith(".css") && !["index.css", "tokens.css"].includes(name))
  .sort();
const parse = (name: string) => postcss.parse(readFileSync(join(styles, name), "utf8"));

/** The categories of the roles that component tokens cover. */
const covered = /^--t-(?:bg|fg|border|intent|shadow|space|radius)-|^--t-overlay-scrim$/;

/** The role categories of the naming grammar; every other first segment names a component. */
const roleCategories = new Set(
  "bg fg border intent series identity scale data syntax focus overlay shadow font text space size radius motion layer layout breakpoint".split(
    " ",
  ),
);

/**
 * Classes that apply a role by its name, so their modifier is the role: a text tone
 * (`.t-text--muted`, `.t-muted`), a text style (`.t-label`, `.t-meta`), an inset, a plane, an
 * edge or a rail of `Box`, and the panel padding and hairline helpers.
 */
const roleApplicators = new Set([
  "text",
  "muted",
  "ink2",
  "ok",
  "warn",
  "plan",
  "bad",
  "signal",
  "eyebrow",
  "label",
  "meta",
  "lead",
  "h1",
  "h2",
  "h3",
  "hero-number",
  "hero-sentence",
  "inset",
  "plane",
  "edge",
  "rail",
  "pad",
  "hair",
]);

type Leaf = { $value: unknown };
type Tree = { [key: string]: unknown };
const isLeaf = (node: unknown): node is Leaf =>
  typeof node === "object" && node !== null && "$value" in node;

function leaves(tree: Tree, path: string[] = []): [string, Leaf][] {
  return Object.entries(tree).flatMap(([key, node]) => {
    if (key.startsWith("$")) return [];
    if (isLeaf(node)) return [[[...path, key].join("."), node] as [string, Leaf]];
    return typeof node === "object" && node !== null ? leaves(node as Tree, [...path, key]) : [];
  });
}

const sources = readdirSync(tokenDir, { recursive: true })
  .map(String)
  .filter((name) => name.endsWith(".tokens.json"))
  .map((name) => [name, JSON.parse(readFileSync(join(tokenDir, name), "utf8")) as Tree] as const);
const cssName = (path: string) => `--t-${path.replaceAll(".", "-")}`;
const allTokens = new Set(sources.flatMap(([, tree]) => leaves(tree).map(([p]) => cssName(p))));
const componentTokens = new Set(
  sources.flatMap(([, tree]) =>
    leaves(tree)
      .map(([path]) => path)
      .filter((path) => !path.startsWith("ref.") && !roleCategories.has(path.split(".")[0]))
      .map(cssName),
  ),
);

/** Blocks named by the classes of a selector, outside `:not()` and `:has()`. */
function blocks(selector: string): string[] {
  const kept = selector.replace(/:(?:not|has)\((?:[^()]|\([^()]*\))*\)/g, "");
  return [...kept.matchAll(/\.t-([a-z0-9]+(?:-[a-z0-9]+)*)/g)].map(
    ([, name]) => name.split(/__|--/)[0],
  );
}

/** The rule's selector, or the at-rule a declaration sits in, for a readable failure. */
function where(decl: Declaration, file: string): string {
  const parent = decl.parent;
  const selector = parent && "selector" in parent ? String(parent.selector) : "?";
  return `${file}: ${selector.replace(/\s+/g, " ")} { ${decl.prop} }`;
}

/** Declarations with the stylelint rules disabled for each, from the source's comments. */
function declarationsWithDisables(root: Root): [Declaration, Set<string>][] {
  const out: [Declaration, Set<string>][] = [];
  const active = new Set<string>();
  const rulesIn = (text: string) =>
    text
      .replace(/--.*$/s, "")
      .replace(/^stylelint-(?:disable|enable)(?:-next-line)?/, "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  root.walk((node: ChildNode) => {
    if (node.type === "comment") {
      const text = node.text.trim();
      if (/^stylelint-disable(?!-next-line)/.test(text))
        rulesIn(text).forEach((r) => active.add(r));
      if (/^stylelint-enable/.test(text)) rulesIn(text).forEach((r) => active.delete(r));
      return;
    }
    if (node.type !== "decl") return;
    const disabled = new Set(active);
    const previous = node.prev();
    if (previous?.type === "comment" && /^stylelint-disable-next-line/.test(previous.text.trim())) {
      rulesIn(previous.text.trim()).forEach((r) => disabled.add(r));
    }
    out.push([node, disabled]);
  });
  return out;
}

/**
 * Values a component receives at runtime through `style`. They carry the `--t-` prefix from
 * before the `--_t-` convention for component inputs, and no token declares them.
 */
const inputs = [
  "--t-avatar",
  "--t-counter-target",
  "--t-grid-min",
  "--t-indicator-o",
  "--t-indicator-w",
  "--t-indicator-x",
  "--t-key-value-label",
  "--t-pyramid-w",
  "--t-rail-color",
  "--t-tip-arrow",
  "--t-toast-duration",
  "--t-value",
];

const parsed = stylesheets.map((name) => [name, parse(name)] as const);
const reads = (value: string) => [...value.matchAll(/var\((--t-[a-z0-9-]+)/g)].map(([, n]) => n);

const colourLiteral = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;
const lengthProperties =
  /^(?:padding|margin|gap|row-gap|column-gap)(?:-[a-z]+)*$|^border(?:-[a-z]+)*-radius$|^border(?:-(?:top|right|bottom|left|block|inline)(?:-(?:start|end))?)?(?:-width)?$/;
const pxLiteral = /(?<![\w.#-])-?\d*\.?\d+px\b/g;

describe("component tokens", () => {
  it("covers every stylesheet of the component CSS", () => {
    expect(stylesheets).toEqual([
      "base.css",
      "content.css",
      "forced-colors.css",
      "layout.css",
      "patterns.css",
      "shell.css",
      "states.css",
      "type.css",
    ]);
  });

  it("reads no primitive", () => {
    const found = parsed.flatMap(([file, root]) => {
      const hits: string[] = [];
      root.walkDecls((decl) => {
        if (reads(decl.value).some((name) => name.startsWith("--t-ref-")))
          hits.push(where(decl, file));
      });
      return hits;
    });
    expect(found).toEqual([]);
  });

  it("writes no raw colour, and no raw length in a spacing, radius or border property", () => {
    const found = parsed.flatMap(([file, root]) =>
      declarationsWithDisables(root).flatMap(([decl, disabled]) => {
        const value = decl.value.replace(/"[^"]*"/g, "");
        const hits: string[] = [];
        if (colourLiteral.test(value) && !disabled.has("facet/no-raw-color"))
          hits.push(`${where(decl, file)}: ${value}`);
        const lengths = lengthProperties.test(decl.prop)
          ? [...value.matchAll(pxLiteral)].filter(([px]) => !/^-?0*\.?0+px$/.test(px))
          : [];
        if (lengths.length && !disabled.has("facet/no-raw-px"))
          hits.push(`${where(decl, file)}: ${value}`);
        return hits;
      }),
    );
    expect(found).toEqual([]);
  });

  it("reads surface, text, border, depth, spacing and radius roles only in role applicators", () => {
    const found = parsed.flatMap(([file, root]) => {
      const hits: string[] = [];
      root.walkDecls((decl) => {
        const roles = reads(decl.value).filter((name) => covered.test(name));
        if (!roles.length) return;
        const parent = decl.parent;
        const selector = parent && "selector" in parent ? String(parent.selector) : "";
        const component = blocks(selector).some((block) => !roleApplicators.has(block));
        if (component) hits.push(`${where(decl, file)}: ${roles.join(", ")}`);
      });
      return hits;
    });
    expect(found).toEqual([]);
  });

  it("reads only component tokens that exist", () => {
    const found = parsed.flatMap(([file, root]) => {
      const hits: string[] = [];
      root.walkDecls((decl) => {
        for (const name of reads(decl.value)) {
          const component = !roleCategories.has(name.slice(4).split("-")[0]);
          if (component && !name.startsWith("--t-ref-") && !allTokens.has(name))
            hits.push(`${where(decl, file)}: ${name}`);
        }
      });
      return hits;
    });
    expect(found.filter((hit) => !inputs.some((input) => hit.endsWith(`: ${input}`)))).toEqual([]);
    // A name that a token declares is not an input.
    expect(inputs.filter((name) => allTokens.has(name))).toEqual([]);
  });

  it("reads every component token somewhere", () => {
    const code = [
      ...parsed.map(([, root]) => root.toString()),
      ...readdirSync(srcDir, { recursive: true })
        .map(String)
        .filter((file) => /\.(?:ts|tsx)$/.test(file) && !/\.(?:spec|stories)\./.test(file))
        .map((file) => readFileSync(join(srcDir, file), "utf8")),
    ].join("\n");
    const unread = [...componentTokens].filter((name) => !code.includes(name)).sort();
    expect(unread).toEqual([]);
  });

  it("points every token of the component sources at a role", () => {
    const wrong = [
      "internal/component.tokens.json",
      "internal/component-color.tokens.json",
    ].flatMap((file) => {
      const tree = sources.find(([name]) => name === file)?.[1];
      if (!tree) return [`${file} is missing`];
      return leaves(tree).flatMap(([path, { $value }]) => {
        const target = typeof $value === "string" ? $value.match(/^\{([^{}]+)\}$/)?.[1] : null;
        const role = target && roleCategories.has(target.split(".")[0]);
        return role ? [] : [`${path}: ${JSON.stringify($value)}`];
      });
    });
    expect(wrong).toEqual([]);
  });
});
