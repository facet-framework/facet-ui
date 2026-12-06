import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import ts from "typescript";

const source = new URL("../src/", import.meta.url);
const dist = new URL("../dist/", import.meta.url);
const parse = (path) => {
  const file = new URL(path, source);
  return ts.createSourceFile(
    file.pathname,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
};

function calls(node, name) {
  const found = [];
  function visit(child) {
    if (
      ts.isCallExpression(child) &&
      ts.isIdentifier(child.expression) &&
      child.expression.text === name
    ) {
      found.push(child);
    }
    ts.forEachChild(child, visit);
  }
  visit(node);
  return found;
}

const props = { ".": new Map(), "./primitives": new Map() };
function addProp(args, file) {
  const [component, previous, replacement] = args;
  if (![component, previous, replacement].every((node) => node && ts.isStringLiteral(node))) {
    throw new Error(`Expected literal deprecation metadata in ${file}`);
  }
  const entry = file.startsWith("components/ui/") ? "./primitives" : ".";
  const components = props[entry];
  if (!components.has(component.text)) components.set(component.text, {});
  const aliases = components.get(component.text);
  if (aliases[previous.text] && aliases[previous.text] !== replacement.text) {
    throw new Error(`Conflicting replacements for ${component.text}.${previous.text}`);
  }
  aliases[previous.text] = replacement.text;
}

const components = { "./primitives": {}, "./tokens": {} };
// Every name of a deprecated export declaration in an entry's source, with its notice. In
// `./primitives` the view, the control and the logic wrapper share one declaration.
for (const [entry, file] of [
  ["./primitives", "primitives.ts"],
  ["./tokens", "design-system/index.ts"],
]) {
  for (const statement of parse(file).statements) {
    if (
      !ts.isExportDeclaration(statement) ||
      statement.isTypeOnly ||
      !statement.exportClause ||
      !ts.isNamedExports(statement.exportClause)
    )
      continue;
    const notice = ts.getJSDocTags(statement).find((tag) => tag.tagName.text === "deprecated");
    if (!notice) continue;
    for (const { name } of statement.exportClause.elements) {
      components[entry][name.text] = ts.getTextOfJSDocComment(notice.comment);
    }
  }
}

const files = readdirSync(source, { recursive: true })
  .sort()
  .filter((file) => /\.(?:ts|tsx)$/.test(file) && !/\.(?:spec|stories)\./.test(file))
  .map((file) => [file, parse(file)]);

const sharedAliases = new Map();
for (const [file, parsed] of files) {
  for (const call of calls(parsed, "deprecatedProp")) {
    const args = call.arguments.slice(0, 3);
    if (args.every(ts.isStringLiteral)) {
      addProp(args, file);
      continue;
    }
    // Shared component hooks forward identifiers from their parameters.
    let helper = call.parent;
    while (helper && !ts.isFunctionDeclaration(helper)) helper = helper.parent;
    const name = helper?.name?.text;
    if (!name) throw new Error(`Cannot resolve the deprecation helper in ${file}`);
    if (!sharedAliases.has(name)) sharedAliases.set(name, { helper, aliases: [] });
    if (sharedAliases.get(name).helper !== helper) {
      throw new Error(`Ambiguous deprecation helper ${name} in ${file}`);
    }
    sharedAliases.get(name).aliases.push(args);
  }
}
for (const [name, { helper, aliases }] of sharedAliases) {
  for (const [file, parsed] of files) {
    for (const call of calls(parsed, name)) {
      const parameters = new Map(
        helper.parameters.map((param, index) => [param.name.getText(), call.arguments[index]]),
      );
      for (const alias of aliases) {
        addProp(
          alias.map((arg) => (ts.isIdentifier(arg) ? parameters.get(arg.text) : arg)),
          file,
        );
      }
    }
  }
}

mkdirSync(dist, { recursive: true });
writeFileSync(
  new URL("deprecations.json", dist),
  `${JSON.stringify(
    {
      components,
      props: Object.fromEntries(
        Object.entries(props).map(([entry, components]) => [
          entry,
          Object.fromEntries([...components].sort(([a], [b]) => a.localeCompare(b))),
        ]),
      ),
    },
    null,
    2,
  )}\n`,
);
