import * as root from "./index";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const changelog = readFileSync(join(__dirname, "../CHANGELOG.md"), "utf8");
const exported = new Set(Object.keys(root));

// An entry names its scope with a code span: an exported component, hook or
// function, a token (`--t-…`), a theme attribute (`data-…`), a CSS entry
// point or a package. See docs/design-system/governance.md.
function names(entry: string): boolean {
  const spans = [...entry.matchAll(/`([^`]+)`/g)].map((match) => match[1] ?? "");
  return spans.some((span) => {
    const head = /^[A-Za-z_$][\w$]*/.exec(span)?.[0];
    return (
      (head !== undefined && (exported.has(head) || /^[A-Z]/.test(head))) ||
      span.startsWith("--t-") ||
      span.startsWith("data-") ||
      span.startsWith("@facet-tools/") ||
      /\.css$/.test(span)
    );
  });
}

function entries(): string[] {
  const result: string[] = [];
  for (const line of changelog.split("\n")) {
    if (line.startsWith("- ")) result.push(line);
    else if (/^\s+\S/.test(line) && result.length > 0)
      result[result.length - 1] += ` ${line.trim()}`;
  }
  return result;
}

describe("CHANGELOG scopes", () => {
  it("has entries to check", () => {
    expect(entries().length).toBeGreaterThan(10);
  });
  it("names a component or foundation in every entry", () => {
    const unscoped = entries().filter((entry) => !names(entry));
    expect(unscoped).toEqual([]);
  });
});
