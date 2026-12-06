import contrastReport from "../../packages/design-tokens/dist/contrast.json";
import migrationMap from "../../packages/design-tokens/dist/migration.json";
import contract from "../../packages/design-tokens/dist/public-tokens.json";
import forcedSource from "../../packages/design-tokens/tokens/forced-colors.json";

/**
 * The token build output the docs read. Every value on a foundation or token page comes from
 * here, so a page can never disagree with the CSS the package ships.
 */

export const modes = ["dark", "light"] as const;
export type Mode = (typeof modes)[number];

export type TokenType =
  | "color"
  | "dimension"
  | "number"
  | "fontWeight"
  | "duration"
  | "shadow"
  | "fontFamily"
  | "cubicBezier";

export type PublicToken = {
  name: string;
  group: string;
  type: TokenType;
  description: string;
  values: Record<Mode, string>;
};

type ContractEntry = {
  group: string;
  type: string;
  description: string;
  values: Record<"facet-dark" | "facet-light", string>;
};

/** Every public role of `public-tokens.json`, in the order of the contract. */
export const publicTokens: PublicToken[] = Object.entries(
  contract.tokens as Record<string, ContractEntry>,
).map(([name, entry]) => ({
  name,
  group: entry.group,
  type: entry.type as TokenType,
  description: entry.description,
  values: { dark: entry.values["facet-dark"], light: entry.values["facet-light"] },
}));

export const tokenBudget = contract.budget;

/** One role by its custom property; a typo fails loudly instead of rendering an empty row. */
export function token(name: string): PublicToken {
  const found = publicTokens.find((entry) => entry.name === name);
  if (!found) throw new Error(`${name} is not a public role.`);
  return found;
}

/** The roles of the groups, in contract order. */
export const tokensOf = (...groups: string[]) =>
  publicTokens.filter((entry) => groups.includes(entry.group));

/**
 * Every role whose name starts with the prefix, e.g. `--t-space-`. A scale of numbers comes in
 * ascending order of its value, so a page reads from the smallest step to the largest.
 */
export function tokensNamed(prefix: string): PublicToken[] {
  const found = publicTokens.filter((entry) => entry.name.startsWith(prefix));
  const numeric = found.every((entry) => !Number.isNaN(Number.parseFloat(entry.values.dark)));
  return numeric
    ? [...found].sort((a, b) => Number.parseFloat(a.values.dark) - Number.parseFloat(b.values.dark))
    : found;
}

/** The groups of the contract, with how a reader names them. */
export const tokenGroups: { group: string; title: string }[] = [
  { group: "surface", title: "Surface" },
  { group: "text", title: "Text" },
  { group: "line", title: "Line" },
  { group: "accent", title: "Accent" },
  { group: "intent", title: "Intent" },
  { group: "data", title: "Data" },
  { group: "focus", title: "Focus" },
  { group: "space", title: "Space" },
  { group: "typography", title: "Typography" },
  { group: "radius", title: "Radius" },
  { group: "motion", title: "Motion" },
  { group: "elevation", title: "Elevation and layers" },
  { group: "layout", title: "Layout" },
];

/** The value of a role that is the same in both modes, e.g. a space step. */
export const valueOf = (name: string) => token(name).values.dark;

/** A size in rem as pixels at the default root size, e.g. `0.875rem` → `14px`. */
export function pixels(value: string): string {
  const rem = /^([\d.]+)rem$/.exec(value);
  return rem ? `${Number(rem[1]) * 16}px` : value;
}

export type MigrationEntry = {
  from: string;
  /** The role that replaces it; absent when the name is removed without one. */
  to?: string;
  /** Other targets by CSS property, e.g. `color` → `--t-intent-ok-text`. */
  candidates?: Record<string, string>;
  /** How the value changes on the way, when it does. */
  valueChange?: string;
  /** Why the name has no successor. */
  report?: string;
};

type RawMigration =
  | string
  | { alias?: string; candidates?: Record<string, string>; valueChange?: string; report?: string };

/** Every retired name of `migration.json` and what replaces it. */
export const migration: MigrationEntry[] = Object.entries(
  migrationMap as Record<string, RawMigration | Record<string, string>>,
)
  .filter(([from]) => from.startsWith("--"))
  .map(([from, raw]) => {
    const entry = raw as RawMigration;
    if (typeof entry === "string") return { from, to: entry };
    return {
      from,
      to: entry.alias,
      candidates: entry.candidates,
      valueChange: entry.valueChange,
      report: entry.report,
    };
  })
  .sort((a, b) => a.from.localeCompare(b.from));

/** Removed palettes and the palette that replaces each. */
export const retiredThemes = Object.entries(
  (migrationMap as { $themes: Record<string, string> }).$themes,
).filter(([name]) => !name.startsWith("$"));

export type ContrastPair = {
  group: string;
  foreground: string;
  background: string;
  foregroundValue: string;
  backgroundValue: string;
  wcag: number;
  apca: number;
  target?: number;
  pass?: boolean;
};

type ContrastSet = { checked: number; failed: number; pairs: ContrastPair[]; info: ContrastPair[] };

export const contrast = {
  targets: contrastReport.targets as Record<string, number>,
  summary: contrastReport.summary as { checked: number; failed: number },
  sets: {
    dark: contrastReport.sets["facet-dark"] as ContrastSet,
    light: contrastReport.sets["facet-light"] as ContrastSet,
  } satisfies Record<Mode, ContrastSet>,
};

/** The system colour each role takes under `forced-colors: active`, public roles only. */
export const forcedColors: { name: string; value: string; description: string }[] = Object.entries(
  forcedSource.roles as Record<string, { $value: string; $description?: string }>,
)
  .map(([path, role]) => ({
    name: `--t-${path.replaceAll(".", "-")}`,
    value: role.$value,
    description: role.$description ?? "",
  }))
  .filter((role) => publicTokens.some((entry) => entry.name === role.name));
