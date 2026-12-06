import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { fontSize } from "./tokens";

/**
 * Static scan: no stylesheet and no inline style under src/ sets a font size outside a
 * typography role of the token package (--t-text-{role}-size).
 */
const srcRoot = join(__dirname, "..");
const tokenSource = JSON.parse(
  readFileSync(
    join(__dirname, "../../packages/design-tokens/tokens/roles/foundation.tokens.json"),
    "utf8",
  ),
) as { text: Record<string, Record<string, unknown>> };
const roles = Object.keys(tokenSource.text).filter((role) => "size" in tokenSource.text[role]);
const roleSize = new RegExp(`^var\\(--t-text-(${roles.join("|")})-size\\)$`);

function walk(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === "__snapshots__" ? [] : walk(path);
    return [path];
  });
}

const files = walk(srcRoot);
const stylesheets = files.filter((file) => file.endsWith(".css"));
const sources = files.filter((file) => /\.tsx?$/.test(file) && !/\.spec\.tsx?$/.test(file));
const name = (file: string) => relative(srcRoot, file);

describe("typography roles", () => {
  it("defines the seven sizes of the scale", () => {
    expect(roles).toEqual(["meta", "base", "body", "heading", "title", "display", "figure"]);
  });

  it("sets every stylesheet font size through a role token", () => {
    const offenders: string[] = [];
    for (const file of stylesheets) {
      const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
      for (const [, value] of css.matchAll(/(?<![\w-])font-size\s*:\s*([^;}]+)/g)) {
        if (value.trim() !== "inherit" && !roleSize.test(value.trim())) {
          offenders.push(`${name(file)}: font-size: ${value.trim()}`);
        }
      }
      for (const [, value] of css.matchAll(/(?<![\w-])font\s*:\s*([^;}]+)/g)) {
        if (value.trim() !== "inherit") offenders.push(`${name(file)}: font: ${value.trim()}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("sets every inline font size through a role token", () => {
    const offenders: string[] = [];
    for (const file of sources) {
      const code = readFileSync(file, "utf8");
      for (const [, raw] of code.matchAll(/\bfontSize\s*:\s*(`[^`]*`|[^,}\n]+)/g)) {
        const expression = raw.trim();
        const literal = expression.replace(/^["'`]|["'`]$/g, "");
        const lookup = expression.match(/^(\w+)\[\w+\]$/);
        if (roleSize.test(literal)) continue;
        if (/^`var\(--t-text-\$\{\w+\([^)]*\)\}-size\)`$/.test(expression)) continue;
        if (/^fontSize\.(\w+)$/.test(expression)) {
          const key = expression.slice("fontSize.".length) as keyof typeof fontSize;
          if (roleSize.test(fontSize[key] ?? "")) continue;
        }
        if (lookup) {
          const table = code.match(new RegExp(`const ${lookup[1]}\\b[^=]*=\\s*\\{([^}]*)\\}`));
          const values = [...(table?.[1] ?? "").matchAll(/:\s*(fontSize\.\w+)/g)];
          if (
            values.length > 0 &&
            values.every(([, value]) => value.replace("fontSize.", "") in fontSize)
          ) {
            continue;
          }
        }
        offenders.push(`${name(file)}: fontSize: ${expression}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("points every classic size at a role", () => {
    for (const value of Object.values(fontSize)) expect(value).toMatch(roleSize);
  });

  it("gives every role a shorthand class and tabular figures to the digit columns", () => {
    const css = readFileSync(join(srcRoot, "facet/styles/type.css"), "utf8");
    for (const role of roles) {
      const block = css.match(new RegExp(`\\.t-text-${role} \\{([^}]*)\\}`))?.[1] ?? "";
      for (const part of ["size", "line"]) {
        expect(block).toContain(`var(--t-text-${role}-${part})`);
      }
      expect(block).toMatch(/font-weight: var\(--t-font-weight-(?:light|regular|medium)\)/);
      expect(block).not.toMatch(/(?<![\w-])font\s*:/);
    }
    expect(css).toMatch(/\.t-num,[\s\S]*font-variant-numeric: tabular-nums/);
  });
});
