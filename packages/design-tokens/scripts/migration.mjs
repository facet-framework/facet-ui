import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { basename, dirname, extname, join, relative, resolve, sep } from "node:path";
import postcss from "postcss";
import ts from "typescript";

const extensions = new Set([".css", ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".mts", ".cts"]);
const ignoredDirectories = new Set([".git", "node_modules", "dist"]);
const classicPackages = ["@facet-tools/ui", "@facet-tools/design-tokens"];
const classicStyles = new Set([
  "@facet-tools/ui/tokens.css",
  "@facet-tools/design-tokens/tokens-classic.css",
]);
const uiStyles = "@facet-tools/ui/styles.css";

const ignoredPath = (root, path) =>
  relative(root, path)
    .split(sep)
    .some((part) => ignoredDirectories.has(part));

export function sourceFiles(paths) {
  const files = new Set();
  function visit(root, path) {
    if (ignoredPath(root, path)) return;
    const stat = lstatSync(path);
    if (stat.isDirectory()) {
      for (const child of readdirSync(path)) visit(root, join(path, child));
    } else if (
      stat.isFile() &&
      extensions.has(extname(path)) &&
      basename(path) !== "tokens-deprecated.css"
    ) {
      files.add(realpathSync(path));
    }
  }
  for (const path of paths.map((path) => resolve(path))) visit(path, path);
  return [...files].sort();
}

function nearestPackage(directory) {
  while (!existsSync(join(directory, "package.json"))) {
    const parent = dirname(directory);
    if (parent === directory) return undefined;
    directory = parent;
  }
  return directory;
}

export function scanProjects(paths, migration) {
  const projects = new Map();
  const narrowRoots = new Set();
  const scanned = new Set();
  // The narrower input owns a file when explicitly requested roots overlap.
  const inputs = paths
    .map((path) => resolve(path))
    .sort((left, right) => right.length - left.length);
  for (const path of inputs) {
    const root = lstatSync(path).isDirectory() ? path : dirname(path);
    const packageRoot = nearestPackage(root);
    if (packageRoot && path !== packageRoot) narrowRoots.add(path);
    const key = packageRoot ?? root;
    if (!projects.has(key)) {
      const manifest = packageRoot
        ? JSON.parse(readFileSync(join(packageRoot, "package.json"), "utf8"))
        : {};
      const classic = [
        "dependencies",
        "devDependencies",
        "peerDependencies",
        "optionalDependencies",
      ].some((field) => classicPackages.some((name) => Object.hasOwn(manifest[field] ?? {}, name)));
      projects.set(key, {
        classic,
        uiStylesImported: false,
        sources: new Map(),
        localNames: new Set(),
      });
    }
    const project = projects.get(key);
    for (const file of sourceFiles([path])) {
      if (scanned.has(file)) continue;
      scanned.add(file);
      const text = readFileSync(file, "utf8");
      const source = readSource(file, text);
      project.sources.set(file, { ...source, text });
      project.classic ||= source.classicImport;
      project.uiStylesImported ||= source.uiStylesImported;
      for (const { name, kind } of source.occurrences) {
        if (kind === "declaration" && !name.startsWith("--t-") && Object.hasOwn(migration, name)) {
          project.localNames.add(name);
        }
      }
    }
  }
  return { projects, narrowRoots };
}

const namePattern = /(?<![\w\u0080-\uFFFF-])--[a-z][\w\u0080-\uFFFF-]*/gi;
const exactName = /^--[a-z][\w\u0080-\uFFFF-]*$/i;
const cssSyntax = /\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'/g;
const interpolation = "\0";
const masked = (fragment) =>
  fragment.replace(/\/\*[\s\S]*?\*\//g, (comment) => " ".repeat(comment.length));

function readValue(raw, start, occurrences, context = {}, embedded = false, dynamic = []) {
  const css = raw.replace(cssSyntax, (fragment, index) => {
    if (!fragment.startsWith("/*") && exactName.test(fragment.slice(1, -1))) {
      occurrences.push({
        index: start + index + 1,
        name: fragment.slice(1, -1),
        kind: "literal",
        ...context,
      });
    }
    return " ".repeat(fragment.length);
  });
  for (const { 0: name, index } of css.matchAll(namePattern)) {
    const before = css.slice(0, index);
    const after = css.slice(index + name.length);
    const inVar = /\bvar\(\s*$/i.test(before);
    const atDeclaration = embedded && /(?:^|[;{])\s*$/.test(before);
    if (after.startsWith(interpolation) && name.startsWith("--t-")) {
      if (inVar || (atDeclaration && /^(?:\0\s*|[\w-])*(?:\s*:|$)/.test(after))) {
        dynamic.push({ index: start + index, prefix: name });
      }
      continue;
    }
    const variable = inVar && /^\s*[,)]/.test(after);
    const declaration = atDeclaration && /^\s*:/.test(after);
    if (variable || declaration) {
      const property = /([\w-]+)\s*:[^;{}]*$/.exec(before)?.[1];
      occurrences.push({
        ...context,
        property: context.property || property,
        index: start + index,
        name,
        kind: variable ? "variable" : "declaration",
      });
    }
  }
}

function literalContext(node) {
  for (let current = node.parent; current; current = current.parent) {
    if (ts.isPropertyAssignment(current) || ts.isJsxAttribute(current)) {
      return { property: current.name.getText().replace(/^['"]|['"]$/g, "") };
    }
  }
  return {};
}

export function readSource(file, text) {
  const occurrences = [];
  const dynamic = [];
  let classicImport = false;
  let uiStylesImported = false;
  function importStyle(specifier) {
    classicImport ||= classicStyles.has(specifier);
    uiStylesImported ||= specifier === uiStyles;
  }
  if (extname(file) === ".css") {
    const stylesheet = postcss.parse(text, { from: file });
    const bom = stylesheet.source.input.hasBOM ? 1 : 0;
    stylesheet.walkDecls((declaration) => {
      const start = declaration.source.start.offset + bom;
      const end = declaration.source.end.offset + bom;
      const context = {
        property: declaration.prop.toLowerCase(),
        selector: declaration.parent.selector ?? "",
      };
      if (exactName.test(declaration.prop)) {
        occurrences.push({ index: start, name: declaration.prop, kind: "declaration", ...context });
      }
      readValue(
        text.slice(start + declaration.prop.length, end),
        start + declaration.prop.length,
        occurrences,
        context,
      );
    });
    stylesheet.walkAtRules("property", (rule) => {
      if (!exactName.test(rule.params)) return;
      const index =
        rule.source.start.offset + bom + 1 + rule.name.length + rule.raws.afterName.length;
      occurrences.push({ index, name: rule.params, kind: "declaration" });
    });
    stylesheet.walkAtRules("supports", (rule) => {
      const start = rule.source.start.offset + bom;
      const end =
        start +
        1 +
        rule.name.length +
        (rule.raws.afterName ?? "").length +
        (rule.raws.params?.raw ?? rule.params).length;
      readValue(text.slice(start, end), start, occurrences);
    });
    stylesheet.walkAtRules("import", (rule) => {
      const specifier = /^(?:url\(\s*)?(?:"([^"]+)"|'([^']+)'|([^\s)]+))/.exec(
        masked(rule.params).trim(),
      );
      if (specifier) importStyle(specifier[1] ?? specifier[2] ?? specifier[3]);
    });
  } else {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
    function visit(node) {
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
        const index = node.getStart() + 1;
        const raw = text.slice(index, node.end - 1);
        const parent = node.parent;
        if (classicStyles.has(raw) || raw === uiStyles) {
          const imported = ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent);
          const loaded =
            ts.isCallExpression(parent) &&
            parent.arguments[0] === node &&
            (parent.expression.kind === ts.SyntaxKind.ImportKeyword ||
              parent.expression.getText() === "require");
          if (imported || loaded) importStyle(raw);
        }
        if (exactName.test(raw)) {
          const declaration = ts.isPropertyAssignment(parent) && parent.name === node;
          occurrences.push({ index, name: raw, kind: declaration ? "declaration" : "literal" });
        } else {
          readValue(raw, index, occurrences, literalContext(node), true);
        }
      } else if (ts.isTemplateExpression(node)) {
        const start = node.getStart() + 1;
        let offset = start;
        let previous = node.head;
        let raw = "";
        for (const { literal } of node.templateSpans) {
          const expressionStart = previous.end - 2;
          const expressionEnd = literal.getStart() + 1;
          raw += text.slice(offset, expressionStart);
          raw += interpolation + " ".repeat(expressionEnd - expressionStart - 1);
          offset = expressionEnd;
          previous = literal;
        }
        raw += text.slice(offset, node.end - 1);
        readValue(raw, start, occurrences, literalContext(node), true, dynamic);
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  return { occurrences, dynamic, classicImport, uiStylesImported };
}

function candidate(entry, property = "", selector = "") {
  if (typeof entry === "string") return entry;
  const cssProperty = property
    .replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
    .toLowerCase();
  const group =
    /^(padding|margin)(?:-|$)/.exec(cssProperty)?.[1] ??
    (/^(?:grid-)?(?:(?:row|column)-)?gap$/.test(cssProperty) ? "gap" : cssProperty);
  if (entry.candidates?.[group]) return entry.candidates[group];
  const classes = new Set(selector.match(/\.[\w-]+/g));
  const selected = Object.keys(entry.candidates ?? {}).filter((key) => classes.has(key));
  return selected.length === 1 ? entry.candidates[selected[0]] : entry.alias;
}

export function migrateSource(
  file,
  text,
  migration,
  {
    classic = false,
    uiStylesImported = false,
    localNames = new Set(),
    source = readSource(file, text),
    check = false,
  } = {},
) {
  const edits = [];
  const issues = [];
  const matches = [];
  function report(index, name, reason) {
    issues.push({ line: text.slice(0, index).split("\n").length, name, reason });
  }

  for (const { index, name, property, selector } of source.occurrences) {
    if (!Object.hasOwn(migration, name) || localNames.has(name)) continue;
    if (!classic && !name.startsWith("--t-")) continue;
    const entry = migration[name];
    matches.push(name);
    const replacement = entry.report
      ? uiStylesImported
        ? entry.uiStyle
        : undefined
      : candidate(entry, property, selector);
    if (!replacement) report(index, name, entry.report);
    else if (!check) edits.push({ index, name, replacement });
  }
  if (source.dynamic.length) {
    const deprecatedNames = Object.keys(migration);
    for (const { index, prefix } of source.dynamic) {
      if (deprecatedNames.some((name) => name.startsWith(prefix))) {
        report(index, `${prefix}\${…}`, "dynamic token name");
      }
    }
  }

  let output = text;
  for (const { index, name, replacement } of edits.toSorted(
    (left, right) => right.index - left.index,
  )) {
    output = output.slice(0, index) + replacement + output.slice(index + name.length);
  }
  return { output, edits, issues, matches };
}
