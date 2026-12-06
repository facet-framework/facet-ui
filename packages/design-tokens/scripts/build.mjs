import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { readJSON, readSets, flatten, referencePath, resolve } from "./resolve.mjs";
import {
  cssColourToOklch,
  formatOklch,
  paintedHex,
  paintedValue,
  parseOklch,
  srgbPaintedValue,
} from "./colour.mjs";
import { describeFailure, measure } from "./contrast.mjs";
import { describeDistanceFailure, measureSeriesDistances } from "./cvd.mjs";
import {
  checkBudget,
  checkOnScale,
  checkSnapshot,
  checkUnusedPrimitives,
  publicGroup,
} from "./gates.mjs";

const root = new URL("../", import.meta.url);
const tokenFile = (name) => readJSON(new URL(`tokens/${name}`, root));
const resolver = readSets(new URL("tokens/resolver.json", root));
const migration = readJSON(new URL("migration.source.json", root));
const snapshot = readJSON(new URL("public-tokens.snapshot.json", root));
const classicSource = tokenFile("classic-compatibility.json");
// The Classic palette keeps its original sRGB values in the source; the CSS writes each colour
// as the `oklch()` that paints the same 8-bit value and alpha.
const classicRoles = Object.fromEntries(
  Object.entries(classicSource).map(([name, value]) => {
    const emitted = cssColourToOklch(value);
    if (!emitted) return [name, value];
    const [painted, expected] = [paintedValue(emitted), srgbPaintedValue(value)];
    if (painted !== expected) {
      throw new Error(
        `Classic "${name}" emits ${emitted}, which paints ${painted} instead of ${expected}.`,
      );
    }
    return [name, emitted];
  }),
);
const appAliases = [
  ["--t-glow", "var(--facet-app-glow)"],
  ["--t-dots", "var(--facet-app-dots)"],
];
const contrastPairs = readJSON(new URL("contrast.pairs.json", root));
const cssName = (path) => `--t-${path.replaceAll(".", "-")}`;
const cssVar = (name) => `var(${name})`;
const primitive = (path) => path.startsWith("ref.");
const json = (value) => JSON.stringify(value, null, 2);
const themeModes = resolver.contexts("theme-mode");

// The public contract is every token a `roles/` source declares; everything else that is not a
// primitive is internal to `@facet-tools/ui`. Primitives are never emitted.
const publicSources = {
  common: flatten([tokenFile("roles/foundation.tokens.json")]),
  ...Object.fromEntries(
    themeModes.map((themeMode) => [
      themeMode,
      flatten([tokenFile(`roles/${themeMode}.tokens.json`)]),
    ]),
  ),
};
const publicPaths = new Set(Object.values(publicSources).flatMap((source) => [...source.keys()]));
for (const themeMode of themeModes) {
  const names = [...publicSources[themeMode].keys()].sort().join();
  const first = [...publicSources[themeModes[0]].keys()].sort().join();
  if (names !== first) {
    throw new Error(
      `roles/${themeMode}.tokens.json declares other roles than roles/${themeModes[0]}.tokens.json.`,
    );
  }
}
const publicNames = new Set([...publicPaths].map(cssName));
// A declaration that is not a token, such as `color-scheme`, belongs to the public sheet.
const isPublic = (name) => !name.startsWith("--") || publicNames.has(name);

// Two paths must not meet in one custom property: `chart.legend-gap` and `chart-legend.gap`
// would both be `--t-chart-legend-gap`, and the later declaration would win unnoticed.
const themeSources = Object.fromEntries(
  themeModes.map((themeMode) => [
    themeMode,
    flatten(resolver.sources({ "theme-mode": themeMode })),
  ]),
);
for (const [themeMode, source] of Object.entries(themeSources)) {
  const seen = new Map();
  for (const path of source.keys()) {
    const name = cssName(path);
    if (seen.has(name)) {
      throw new Error(`"${seen.get(name)}" and "${path}" both emit ${name} in ${themeMode}.`);
    }
    seen.set(name, path);
  }
}

// Every colour is emitted as `oklch()` from its components. The components are gamut-mapped
// to sRGB, so the emitted value must paint the token's `hex`; the build fails otherwise, and
// the contrast check measures the pixel the emitted value paints.
function colour(path, value) {
  const emitted = formatOklch(value);
  const painted = paintedHex(parseOklch(emitted).components);
  if (painted !== value.hex.toLowerCase()) {
    throw new Error(`"${path}" emits ${emitted}, which paints ${painted} instead of ${value.hex}.`);
  }
  return emitted;
}

function channels(hex) {
  return hex
    .slice(1)
    .match(/../g)
    .map((channel) => Number.parseInt(channel, 16));
}

// The sRGB export for consumers that cannot read `oklch()`: a translucent role as eight-digit
// hex, whose alpha byte is the one a painted layer holds.
function srgbColour({ hex, alpha = 1 }) {
  if (alpha === 1) return hex;
  return `${hex}${Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0")}`;
}

// The sRGB export of a shadow colour keeps its exact alpha.
function srgbShadowColour({ hex, alpha = 1 }) {
  return alpha === 1 ? hex : `rgba(${channels(hex).join(", ")}, ${alpha})`;
}

function length({ value, unit }) {
  return `${value}${unit}`;
}

function shadow(path, value, srgb) {
  const entries = Array.isArray(value) ? value : [value];
  return entries
    .map(({ offsetX, offsetY, blur, spread, color, inset }) => {
      const lengths = [offsetX, offsetY, blur, ...(spread.value ? [spread] : [])];
      return [
        ...(inset ? ["inset"] : []),
        ...lengths.map((item) => (item.value ? length(item) : "0")),
        srgb ? srgbShadowColour(color) : colour(path, color),
      ].join(" ");
    })
    .join(", ");
}

function serialize(path, { $type, $value }, srgb) {
  switch ($type) {
    case "color":
      return srgb ? srgbColour($value) : colour(path, $value);
    case "dimension":
    case "duration":
      return length($value);
    case "shadow":
      return shadow(path, $value, srgb);
    case "cubicBezier":
      return `cubic-bezier(${$value.join(", ")})`;
    case "fontFamily":
      return (Array.isArray($value) ? $value : [$value])
        .map((name) =>
          /^-?[a-z][a-z\d-]*$/i.test(name) && !/^[A-Z].*-/.test(name) ? name : JSON.stringify(name),
        )
        .join(", ");
    case "fontWeight":
      return String($value);
    case "number":
      return path.endsWith("-tracking") || path.startsWith("ref.tracking.")
        ? `${$value}em`
        : String($value);
    default:
      throw new Error(`Unsupported token type "${$type}" in "${path}".`);
  }
}

function checkedCssValue(name, value) {
  if (/undefined|NaN|\[object/.test(value)) {
    throw new Error(`Invalid CSS value for "${name}": "${value}".`);
  }
  return value;
}

function cssValue(path, token, srgb = false) {
  return checkedCssValue(path, serialize(path, token, srgb));
}

function wrapMedia(css, media) {
  return media ? `${media} {\n${css.replace(/^.+/gm, "  $&")}\n}` : css;
}

function rule(selector, declarations) {
  const lines = declarations.map(([name, value]) => `  ${name}: ${checkedCssValue(name, value)};`);
  return lines.length ? `${selector} {\n${lines.join("\n")}\n}` : "";
}

function layer(name, rules, header = "Generated by the design token build.") {
  return `/* ${header} */\n@layer ${name} {\n${rules.filter(Boolean).join("\n\n").replace(/^.+/gm, "  $&")}\n}\n`;
}

// A declaration refers to the role it points at, so a role that a mode changes carries the
// change to every token that refers to it. A reference to a primitive is written as the value.
function declarationValue(path, source, resolved) {
  const reference = referencePath(source.$value);
  return reference && !primitive(reference) ? cssVar(cssName(reference)) : cssValue(path, resolved);
}

// One scope writes two rules with the same selector: the public roles into `tokens.css`, the
// internal tokens into `internal/components.css`.
const output = { public: [], internal: [], aliases: [] };
function emit(selector, declarations, media) {
  const split = { public: [], internal: [] };
  for (const declaration of declarations) {
    split[isPublic(declaration[0]) ? "public" : "internal"].push(declaration);
  }
  output.public.push(wrapMedia(rule(selector, split.public), media));
  output.internal.push(wrapMedia(rule(selector, split.internal), media));
}

// The scope selectors of one palette: the explicit pair, and for the default palette also the
// app root that sets no theme and sits in no themed scope.
function scopeSelectors(themeMode) {
  const [theme, mode] = themeMode.split("-");
  const explicit = `[data-t-theme="${theme}"][data-t-mode="${mode}"]`;
  return themeMode === "facet-dark"
    ? [`.t-app:not([data-t-theme]):not([data-t-theme] .t-app)`, explicit]
    : [explicit];
}

const common = flatten(resolver.setSources("common"));
const commonResolved = resolve(common);
const descriptions = new Map();
const commonDeclarations = [...commonResolved]
  .filter(([path]) => !primitive(path))
  .map(([path, token]) => {
    descriptions.set(cssName(path), token.$description);
    return [cssName(path), declarationValue(path, common.get(path), token)];
  });
emit(":root", commonDeclarations);
// The Classic roles are declared at the root of a standalone Classic page, so the root aliases
// cover them too.
output.aliases.push(
  rule(
    ":root",
    aliasDeclarations(
      new Set([...commonDeclarations.map(([n]) => n), ...Object.keys(classicRoles)]),
    ),
  ),
);

function aliasDeclarations(names) {
  return Object.entries(migration).flatMap(([name, entry]) => {
    const target = typeof entry === "string" ? entry : entry?.alias;
    return target !== name && names.has(target) ? [[name, cssVar(target)]] : [];
  });
}

function valuesIn(entries, srgb = false) {
  return Object.fromEntries(
    [...entries].map(([path, token]) => [cssName(path), cssValue(path, token, srgb)]),
  );
}

const resolvedValues = {};
const internalValues = {};
const srgbValues = {};
const resolvedByTheme = {};
let classicBase = [];
for (const themeMode of themeModes) {
  const source = themeSources[themeMode];
  const tokens = resolve(source);
  resolvedByTheme[themeMode] = tokens;
  const themed = [...tokens].filter(([path]) => !primitive(path) && !common.has(path));
  const declarations = themed.map(([path, token]) => {
    descriptions.set(cssName(path), token.$description);
    return [cssName(path), declarationValue(path, source.get(path), token)];
  });
  const selector = scopeSelectors(themeMode).join(",\n");
  if (themeMode === "facet-light") {
    classicBase = [...commonDeclarations, ...declarations];
  }
  emit(selector, [...declarations, ["color-scheme", themeMode.split("-")[1]]]);
  output.aliases.push(
    rule(selector, [
      ...aliasDeclarations(new Set(declarations.map(([name]) => name))),
      ...appAliases,
    ]),
  );
  const roles = [...tokens].filter(([path]) => !primitive(path));
  resolvedValues[themeMode] = valuesIn(roles.filter(([path]) => publicPaths.has(path)));
  srgbValues[themeMode] = valuesIn(
    roles.filter(([path]) => publicPaths.has(path)),
    true,
  );
  internalValues[themeMode] = valuesIn(roles);
}

// Forced colours: roles take system colours. The user agent already replaces most author
// colours; the roles matter where a component keeps its own (series, scrims, indicators).
const forced = tokenFile("forced-colors.json");
const forcedDeclarations = Object.entries(forced.roles).map(([path, entry]) => {
  if (!descriptions.has(cssName(path))) throw new Error(`Unknown forced-colors role "${path}".`);
  if (!entry.$description) throw new Error(`Missing description for forced-colors role "${path}".`);
  return [cssName(path), entry.$value];
});
// The rule comes after every palette rule and matches each palette scope, so system colours
// win over every palette value.
emit(
  [":root", ...themeModes.flatMap(scopeSelectors)].join(",\n"),
  forcedDeclarations,
  "@media (forced-colors: active)",
);

for (const name of Object.keys(classicRoles)) {
  if (!descriptions.has(name)) throw new Error(`Unknown classic compatibility role "${name}".`);
}
for (const [old, entry] of Object.entries(migration)) {
  if (old.startsWith("$")) continue;
  let targets;
  if (typeof entry === "string") {
    targets = [entry];
  } else if (
    entry &&
    typeof entry.report === "string" &&
    entry.report.trim() &&
    Object.keys(entry).every(
      (key) =>
        key === "report" || (key === "uiStyle" && entry.uiStyle === `--facet-app-${old.slice(4)}`),
    )
  ) {
    continue;
  } else if (
    entry &&
    typeof entry.alias === "string" &&
    (entry.candidates === undefined ||
      (entry.candidates &&
        typeof entry.candidates === "object" &&
        !Array.isArray(entry.candidates))) &&
    Object.keys(entry).every((key) => ["alias", "candidates", "valueChange"].includes(key))
  ) {
    targets = [entry.alias, ...Object.values(entry.candidates ?? {})];
  } else {
    throw new Error(`Invalid migration entry for "${old}".`);
  }
  if (entry.valueChange !== undefined && !/\S → \S/.test(entry.valueChange)) {
    throw new Error(`The valueChange of "${old}" must read "old → new".`);
  }
  for (const target of targets) {
    if (!publicNames.has(target)) {
      throw new Error(`Migration target "${target}" for "${old}" is not a public role.`);
    }
    if (Object.hasOwn(migration, target)) {
      throw new Error(`Migration target "${target}" for "${old}" is itself deprecated.`);
    }
  }
}

// A token in the common set that refers to a role a mode changes is computed where it is
// declared, on the root, and would keep the root's value. It is re-declared on the mode's
// selector, beside the role, so it follows the role there.
function dependsOn(path, source, targets) {
  for (let current = path, seen = 0; seen < 32; seen++) {
    const reference = referencePath(source.get(current)?.$value);
    if (!reference) return false;
    if (targets.has(reference)) return true;
    current = reference;
  }
  throw new Error(`Reference chain too long from "${path}".`);
}
const modes = [
  [":root", "system-reduced", "@media (prefers-reduced-motion: reduce)"],
  ['.t-shell[data-motion="reduced"]', "shell-reduced"],
  ['.t-shell[data-focus="on"] .t-shell__main', "focus"],
].map(([selector, name, media]) => ({
  selector,
  media,
  name,
  tokens: flatten([tokenFile(`modes/${name}.tokens.json`)]),
}));
const modeValues = {};
for (const { selector, media, name, tokens } of modes) {
  for (const path of tokens.keys()) {
    if (!common.has(path))
      throw new Error(`Mode "${name}" changes "${path}", which is not a common token.`);
  }
  for (const [themeMode, source] of Object.entries(themeSources)) {
    for (const path of source.keys()) {
      if (!common.has(path) && dependsOn(path, source, tokens)) {
        throw new Error(
          `"${path}" in ${themeMode} refers to a role mode "${name}" changes; declare it in the common set.`,
        );
      }
    }
  }
  const resolved = resolve(new Map([...common, ...tokens]));
  const dependents = [...common.keys()].filter(
    (path) => !primitive(path) && !tokens.has(path) && dependsOn(path, common, tokens),
  );
  const scoped = [
    ...[...tokens].map(([path, source]) => [
      cssName(path),
      declarationValue(path, source, resolved.get(path)),
    ]),
    ...dependents.map((path) => [
      cssName(path),
      declarationValue(path, common.get(path), commonResolved.get(path)),
    ]),
  ];
  modeValues[name] = valuesIn([...tokens].map(([path]) => [path, resolved.get(path)]));
  emit(selector, scoped, media);
  output.aliases.push(
    wrapMedia(rule(selector, aliasDeclarations(new Set(scoped.map(([n]) => n)))), media),
  );
}

// Build gates: the public list stays within its budget and matches its reviewed snapshot,
// every public scale value lies on its scale in every mode, and every primitive is used.
const publicList = [...publicNames].sort();
checkBudget(publicList);
checkSnapshot(publicList, snapshot);
checkOnScale([
  ...Object.entries(resolvedValues).map(([set, values]) => [set, values]),
  ...Object.entries(modeValues),
]);
checkUnusedPrimitives([...common.keys()].filter(primitive), [
  ...readdirSync(new URL("tokens/", root), { recursive: true })
    .filter((name) => name.endsWith(".tokens.json") && name !== "primitives.tokens.json")
    .map((name) => tokenFile(name)),
]);

const contrast = measure(contrastPairs, Object.fromEntries(Object.entries(internalValues)));
if (contrast.failures.length) {
  throw new Error(
    `${contrast.failures.length} declared colour pair(s) below target:\n` +
      contrast.failures.map((failure) => `  ${describeFailure(failure)}`).join("\n"),
  );
}
// Series colours must also stay apart for readers with a colour-vision deficiency.
const seriesDistances = { sets: {}, failures: [] };
for (const [set, values] of Object.entries(resolvedValues)) {
  const { rows, failures } = measureSeriesDistances(values, contrastPairs.seriesDistance, set);
  seriesDistances.sets[set] = { checked: rows.length, failed: failures.length, pairs: rows };
  seriesDistances.failures.push(...failures);
}
if (seriesDistances.failures.length) {
  throw new Error(
    `${seriesDistances.failures.length} series colour pair(s) too close for colour-vision deficiencies:\n` +
      seriesDistances.failures.map((failure) => `  ${describeDistanceFailure(failure)}`).join("\n"),
  );
}
const contrastReport = {
  $description: contrastPairs.$description,
  targets: contrastPairs.targets,
  summary: {
    checked: Object.values(contrast.sets).reduce((sum, set) => sum + set.checked, 0),
    failed: 0,
  },
  sets: contrast.sets,
  seriesDistance: {
    $description: contrastPairs.seriesDistance.$description,
    minimums: {
      adjacent: contrastPairs.seriesDistance.adjacent,
      any: contrastPairs.seriesDistance.any,
    },
    sets: seriesDistances.sets,
  },
};

// Custom properties cannot appear in a media query, so the breakpoints and the container scale
// ship as constants only. A breakpoint is the first width of its class; the class below ends
// one pixel earlier.
const constants = resolve(
  new Map([
    ...[...common].filter(([path]) => primitive(path)),
    ...flatten([
      tokenFile("constants/breakpoint.tokens.json"),
      tokenFile("constants/container.tokens.json"),
    ]),
  ]),
);
const scale = (prefix) =>
  Object.fromEntries(
    [...constants]
      .filter(([path]) => path.startsWith(prefix))
      .map(([path, token]) => [path.slice(prefix.length), token.$value.value])
      .sort((a, b) => a[1] - b[1]),
  );
const breakpoints = scale("breakpoint.");
const containers = scale("layout.container.");
const capitalised = (name) => name[0].toUpperCase() + name.slice(1);
const queries = (widths) =>
  Object.fromEntries(
    Object.entries(widths).flatMap(([name, width]) => [
      [`below${capitalised(name)}`, `(max-width: ${width - 1}px)`],
      [`atLeast${capitalised(name)}`, `(min-width: ${width}px)`],
    ]),
  );
const mediaQueries = queries(breakpoints);
const containerQueries = queries(containers);

// The value a public role takes in each mode that changes it.
function modesOf(name) {
  const changed = Object.entries(modeValues).filter(([, values]) => Object.hasOwn(values, name));
  return changed.length
    ? { modes: Object.fromEntries(changed.map(([mode, values]) => [mode, values[name]])) }
    : {};
}
const references = Object.fromEntries(publicList.map((name) => [name, cssVar(name)]));
const publicTokens = {
  $description:
    "The public token contract: every CSS custom property @facet-tools/design-tokens guarantees, with its group, meaning and value in each palette. Every other --t- name is internal to @facet-tools/ui and may change in any release.",
  budget: 100,
  count: publicList.length,
  tokens: Object.fromEntries(
    publicList.map((name) => {
      const path = [...publicPaths].find((candidate) => cssName(candidate) === name);
      const token = resolvedByTheme[themeModes[0]].get(path);
      return [
        name,
        {
          group: publicGroup(path),
          type: token.$type,
          description: token.$description,
          values: Object.fromEntries(
            themeModes.map((themeMode) => [themeMode, resolvedValues[themeMode][name]]),
          ),
          ...modesOf(name),
        },
      ];
    }),
  ),
};
const internalNames = [...descriptions.keys()].filter((name) => !publicNames.has(name)).sort();

// The DTCG export holds the public roles only, resolved for each palette.
const dtcg = Object.fromEntries(
  themeModes.map((themeMode) => {
    const tree = {};
    for (const path of [...publicPaths].sort()) {
      const token = resolvedByTheme[themeMode].get(path);
      const parts = path.split(".");
      const leaf = parts.pop();
      const group = parts.reduce((current, part) => (current[part] ??= {}), tree);
      group[leaf] = { $type: token.$type, $value: token.$value, $description: token.$description };
    }
    return [themeMode, tree];
  }),
);

// The documentation reads every token of each palette, internal ones included, with the token
// each one refers to. It is not part of the contract.
const internalDtcg = Object.fromEntries(
  themeModes.map((themeMode) => {
    const source = themeSources[themeMode];
    const tree = {};
    for (const [path, token] of resolvedByTheme[themeMode]) {
      if (primitive(path)) continue;
      const reference = referencePath(source.get(path)?.$value);
      const parts = path.split(".");
      const leaf = parts.pop();
      const group = parts.reduce((current, part) => (current[part] ??= {}), tree);
      group[leaf] = {
        $type: token.$type,
        $value: token.$value,
        $description: token.$description,
        ...(reference && !primitive(reference)
          ? {
              $extensions: {
                "tools.facet": { refersTo: reference, public: publicPaths.has(path) },
              },
            }
          : { $extensions: { "tools.facet": { public: publicPaths.has(path) } } }),
      };
    }
    return [themeMode, tree];
  }),
);

const js = `export const tokens = ${json(references)};
export const resolvedTokens = ${json(resolvedValues)};
export const resolvedTokensSrgb = ${json(srgbValues)};
export const breakpoints = ${json(breakpoints)};
export const mediaQueries = ${json(mediaQueries)};
export const containers = ${json(containers)};
export const containerQueries = ${json(containerQueries)};

export function readToken(element, name) {
  return element.ownerDocument.defaultView?.getComputedStyle(element).getPropertyValue(name).trim() ?? "";
}
`;
const typeDeclarations = publicList.map(
  (name) =>
    `  /** ${descriptions.get(name)} */\n  readonly ${JSON.stringify(name)}: ${JSON.stringify(cssVar(name))};`,
);
const constantType = (name, values, quote) =>
  `export declare const ${name}: {\n${Object.entries(values)
    .map(
      ([key, value]) =>
        `  readonly ${JSON.stringify(key)}: ${quote ? JSON.stringify(value) : value};`,
    )
    .join("\n")}\n};`;
const types = `export declare const tokens: {
${typeDeclarations.join("\n")}
};
export type TokenName = keyof typeof tokens;
export type ThemeMode = ${themeModes.map((name) => JSON.stringify(name)).join(" | ")};
${constantType("breakpoints", breakpoints)}
${constantType("mediaQueries", mediaQueries, true)}
${constantType("containers", containers)}
${constantType("containerQueries", containerQueries, true)}
export declare const resolvedTokens: Readonly<Record<ThemeMode, Readonly<Record<TokenName, string>>>>;
/** \`resolvedTokens\` in sRGB for canvas, WebGL and colour maths: hex, eight digits when translucent; shadow colours as \`rgba()\`. */
export declare const resolvedTokensSrgb: Readonly<Record<ThemeMode, Readonly<Record<TokenName, string>>>>;
export declare function readToken(element: Element, name: TokenName): string;
`;

const dist = new URL("dist/", root);
mkdirSync(new URL("internal/", dist), { recursive: true });
for (const [name, content] of Object.entries({
  "tokens.css": layer("facet.tokens", output.public),
  "internal/components.css": layer(
    "facet.internal",
    output.internal,
    "Generated by the design token build. Internal to @facet-tools/ui: these names may change in any release.",
  ),
  "internal/token-names.json": `${json(internalNames)}\n`,
  "internal/tokens.dtcg.json": `${json(internalDtcg)}\n`,
  "tokens-deprecated.css": layer("facet.tokens", output.aliases),
  "tokens-classic.css": layer("facet.tokens", [
    rule(":root:where(:not([data-t-theme]))", [
      ...classicBase.filter(([name]) => !(name in classicRoles)),
      ...Object.entries(classicRoles),
    ]),
  ]),
  "tokens.js": js,
  "tokens.d.ts": types,
  "tokens.dtcg.json": `${json(dtcg)}\n`,
  "public-tokens.json": `${json(publicTokens)}\n`,
  "contrast.json": `${json(contrastReport)}\n`,
  "migration.json": `${json(migration)}\n`,
}))
  writeFileSync(new URL(name, dist), content);
console.log(`Public tokens: ${publicList.length} of ${publicTokens.budget}.`);
