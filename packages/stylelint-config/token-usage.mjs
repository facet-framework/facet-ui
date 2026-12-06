import { readFileSync } from "node:fs";
import valueParser from "postcss-value-parser";

export function readMigration() {
  return JSON.parse(
    readFileSync(new URL(import.meta.resolve("@facet-tools/design-tokens/migration.json")), "utf8"),
  );
}

const readPackageJSON = (path) =>
  JSON.parse(
    readFileSync(new URL(import.meta.resolve(`@facet-tools/design-tokens/${path}`)), "utf8"),
  );

/** The names of the public token contract. */
export function readPublicTokens() {
  return new Set(Object.keys(readPackageJSON("public-tokens.json").tokens));
}

/** The names that are internal to `@facet-tools/ui`. */
export function readInternalTokens() {
  return readPackageJSON("internal/token-names.json");
}

export function isDeprecatedToken(migration, name) {
  return Object.hasOwn(migration, name) && migration[name] !== name;
}

export function walkValue(value, visit) {
  valueParser(value).walk((part) => {
    if (part.type === "function" && part.value.toLowerCase() === "url") return false;
    return visit(part);
  });
}

export function walkValues(root, visit) {
  root.walkDecls((decl) => {
    walkValue(decl.raws.value?.raw ?? decl.value, (part) => {
      visit(
        decl,
        part,
        decl.prop.toLowerCase(),
        decl.prop.length + decl.raws.between.length + part.sourceIndex,
      );
    });
  });
}

export function tokenNames(root, visit) {
  walkValues(root, (decl, part, _prop, index) => {
    if (part.type === "word" && part.value.startsWith("--")) visit(decl, part.value, index);
  });
  root.walkDecls(/^--/, (decl) => visit(decl, decl.prop));
  root.walkAtRules(/^(?:property|supports|container)$/i, (atRule) => {
    walkValue(atRule.params, (part) => {
      if (part.type === "word" && part.value.startsWith("--")) visit(atRule, part.value);
    });
  });
}
