import { readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const SKIPPED_DIRECTORIES = new Set([
  "node_modules",
  "dist",
  "out",
  ".next",
  "coverage",
  "storybook-static",
  ".git",
]);
const SCRIPT_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx", ".mjs"]);
const COLOUR_FUNCTION = /(?<![\w#-])(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\(/gi;
const HEX = /#[\da-f]{8}\b|#[\da-f]{6}\b|#[\da-f]{4}\b|#[\da-f]{3}\b/gi;
const TOKEN_REFERENCE = /(?<![\w-])var\(\s*(--[\w-]+)\s*(?=[,)])/gi;
const DIMENSION = /(?<![\w.#%+-])([+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)(px|rem|em|ms|s)(?![\w-])/gi;
const DECLARATION = /^\s*((?:--|-?)[a-z_][\w-]*|--[\w-]+)\s*:/i;
const KINDS = ["colour", "length", "time"];

function blank(text) {
  return text.replace(/[^\r\n]/g, " ");
}

function normalizeHex(hex) {
  const digits = hex.slice(1).toLowerCase();
  return "#" + (digits.length <= 4 ? digits.replace(/./g, "$&$&") : digits);
}

function* colourLiterals(text) {
  for (const match of text.matchAll(HEX)) {
    yield { literal: match[0], value: normalizeHex(match[0]), index: match.index };
  }
  for (const match of text.matchAll(COLOUR_FUNCTION)) {
    let depth = 1;
    let end = match.index + match[0].length;
    while (end < text.length && depth > 0) {
      const char = text[end++];
      if (char === "(") depth++;
      if (char === ")") depth--;
    }
    const literal = text.slice(match.index, depth === 0 ? end : match.index + match[0].length);
    yield { literal, value: literal, index: match.index };
  }
}

function lineLookup(source) {
  const starts = [
    0,
    ...Array.from(source.matchAll(/\r\n|[\r\n]/g), (match) => match.index + match[0].length),
  ];
  return (index) => {
    let low = 0;
    let high = starts.length;
    while (high - low > 1) {
      const mid = (low + high) >>> 1;
      if (starts[mid] <= index) low = mid;
      else high = mid;
    }
    return low + 1;
  };
}

function* declarations(css) {
  let start = 0;
  let groupDepth = 0;
  let blockDepth = 0;
  for (const { 0: delimiter, index } of css.matchAll(/[[\]();{}]/g)) {
    if (delimiter === "(" || delimiter === "[") groupDepth++;
    else if (delimiter === ")" || delimiter === "]") groupDepth--;
    if (groupDepth > 0) continue;

    if (blockDepth > 0 && (delimiter === ";" || delimiter === "}")) {
      const declaration = css.slice(start, index).match(DECLARATION);
      if (declaration) {
        yield { property: declaration[1], start: start + declaration[0].length, end: index };
      }
    }
    if (delimiter === "{") blockDepth++;
    if (delimiter === "}") blockDepth--;
    if (delimiter === "{" || delimiter === "}" || delimiter === ";") start = index + 1;
  }
}

function emptyMetrics() {
  return {
    cssFiles: 0,
    hex: new Set(),
    hexAll: new Set(),
    colourFunctions: 0,
    literals: {
      inTokenDefinitions: { colour: 0, length: 0, time: 0 },
      inRules: { colour: 0, length: 0, time: 0 },
    },
    tokenReferences: 0,
    tokenNames: new Set(),
    deprecatedTokenReferences: 0,
    deprecatedTokenNames: new Set(),
    customProperties: { facet: new Set(), local: new Set() },
    inlineStyleColours: 0,
    inlineValues: new Set(),
  };
}

function analyzeCss(source, metrics, findings, deprecatedTokens) {
  // Replace comments and non-value text with whitespace to preserve source offsets.
  const css = source.replace(
    /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\/\*[\s\S]*?(?:\*\/|$)/g,
    (match) => (match.startsWith("/*") ? blank(match) : match),
  );
  const values = css.replace(
    /"(?:\\[\s\S]|[^"\\])*"|'(?:\\[\s\S]|[^'\\])*'|\burl\([^)]*\)/gi,
    blank,
  );
  metrics.cssFiles = 1;
  for (const match of css.matchAll(/#[0-9a-fA-F]{6}\b/g)) metrics.hex.add(match[0].toLowerCase());
  for (const match of css.matchAll(HEX)) metrics.hexAll.add(normalizeHex(match[0]));
  metrics.colourFunctions = Array.from(css.matchAll(COLOUR_FUNCTION)).length;

  const lineAt = lineLookup(source);
  for (const match of values.matchAll(TOKEN_REFERENCE)) {
    const name = match[1];
    if (name.startsWith("--t-")) {
      metrics.tokenReferences++;
      metrics.tokenNames.add(name);
    }
    if (deprecatedTokens.has(name)) {
      metrics.deprecatedTokenReferences++;
      metrics.deprecatedTokenNames.add(name);
      findings.push({
        kind: "deprecatedToken",
        line: lineAt(match.index),
        literal: name,
        index: match.index,
      });
    }
  }

  for (const { property, start, end } of declarations(values)) {
    const isToken = property.startsWith("--");
    if (isToken)
      metrics.customProperties[property.startsWith("--t-") ? "facet" : "local"].add(property);

    const counts = metrics.literals[isToken ? "inTokenDefinitions" : "inRules"];
    const value = values.slice(start, end);
    function record(kind, match) {
      counts[kind]++;
      if (!isToken) {
        const index = start + match.index;
        findings.push({
          kind,
          line: lineAt(index),
          literal: source.slice(index, index + match.literal.length),
          index,
        });
      }
    }

    for (const match of colourLiterals(value)) record("colour", match);
    for (const match of value.matchAll(DIMENSION)) {
      const isTime = /^(?:ms|s)$/i.test(match[2]);
      if (isTime || Number(match[1]) !== 0) {
        record(isTime ? "time" : "length", { literal: match[0], index: match.index });
      }
    }
  }
}

function analyzeScript(source, filename, metrics, findings) {
  const tree = ts.createSourceFile(filename, source, ts.ScriptTarget.Latest);
  function visit(node) {
    if (ts.isStringLiteral(node) || ts.isTemplateLiteralToken(node)) {
      const start = node.getStart(tree) + 1;
      const end = node.end - (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) ? 2 : 1);
      for (const match of colourLiterals(source.slice(start, end))) {
        metrics.inlineStyleColours++;
        metrics.inlineValues.add(match.value);
        const index = start + match.index;
        findings.push({
          kind: "inlineStyleColour",
          line: tree.getLineAndCharacterOfPosition(index).line + 1,
          literal: match.literal,
          index,
        });
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}

function addMetrics(total, file) {
  for (const key of Object.keys(total)) {
    if (total[key] instanceof Set) {
      for (const value of file[key]) total[key].add(value);
    } else if (typeof total[key] === "number") {
      total[key] += file[key];
    }
  }
  for (const group of ["inTokenDefinitions", "inRules"]) {
    for (const kind of KINDS) total.literals[group][kind] += file.literals[group][kind];
  }
  for (const group of ["facet", "local"]) {
    for (const property of file.customProperties[group])
      total.customProperties[group].add(property);
  }
}

function counts(metrics) {
  return {
    cssFiles: metrics.cssFiles,
    hexColours: metrics.hex.size,
    hexColoursAll: metrics.hexAll.size,
    colourFunctions: metrics.colourFunctions,
    literals: metrics.literals,
    tokenReferences: metrics.tokenReferences,
    tokenReferencesDistinct: metrics.tokenNames.size,
    deprecatedTokenReferences: metrics.deprecatedTokenReferences,
    deprecatedTokenReferencesDistinct: metrics.deprecatedTokenNames.size,
    customProperties: {
      facet: metrics.customProperties.facet.size,
      local: metrics.customProperties.local.size,
    },
    inlineStyleColours: metrics.inlineStyleColours,
    inlineStyleColoursDistinct: metrics.inlineValues.size,
  };
}

function isSnapshot(name) {
  return name.includes("__snapshots__");
}

export async function* sourceFiles(
  root,
  { extensions = SCRIPT_EXTENSIONS, skip = () => false } = {},
  relative = "",
) {
  const entries = await readdir(path.join(root, relative), { withFileTypes: true });
  entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    if (isSnapshot(entry.name)) continue;
    const filename = path.join(relative, entry.name);
    if (skip(filename, entry)) continue;
    if (entry.isDirectory() && !SKIPPED_DIRECTORIES.has(entry.name)) {
      yield* sourceFiles(root, { extensions, skip }, filename);
    }
    if (entry.isFile()) {
      const extension = path.extname(entry.name);
      if (extension === ".css" || extensions.has(extension)) yield filename;
    }
  }
}

/**
 * Audit named directories. Deprecated CSS token names come from the caller's token inventory.
 * File paths are relative to their root and findings use one-based source lines.
 */
export async function auditRoots(
  roots,
  { generatedAt = new Date().toISOString(), deprecatedTokens = [] } = {},
) {
  const deprecated = new Set(deprecatedTokens);
  const results = [];
  for (const root of roots) {
    const total = emptyMetrics();
    const files = [];
    if (!isSnapshot(path.resolve(root.path))) {
      for await (const filename of sourceFiles(root.path)) {
        const metrics = emptyMetrics();
        const findings = [];
        if (filename.endsWith(".css")) {
          analyzeCss(
            await readFile(path.join(root.path, filename), "utf8"),
            metrics,
            findings,
            deprecated,
          );
        } else if (!/\.(?:spec|test|stories)\.[^.]+$/.test(filename)) {
          analyzeScript(
            await readFile(path.join(root.path, filename), "utf8"),
            filename,
            metrics,
            findings,
          );
        }
        addMetrics(total, metrics);
        findings.sort((a, b) => a.index - b.index);
        files.push({
          path: filename.split(path.sep).join("/"),
          counts: counts(metrics),
          violations: findings.map(({ kind, line, literal }) => ({ kind, line, literal })),
        });
      }
    }
    results.push({ name: root.name, path: root.path, totals: counts(total), files });
  }
  return { generatedAt, roots: results };
}

export function formatMarkdown({ roots }) {
  const rows = [
    [
      "Root",
      "CSS files",
      "Distinct hex colours",
      "Colour literals in rules",
      "Length literals in rules",
      "Time literals in rules",
      "`var(--t-…)`",
      "Local custom properties",
      "Inline-style colours",
    ],
    [":---", ...Array(8).fill("---:")],
  ];
  for (const { name, totals } of roots) {
    rows.push([
      name.replace(/\|/g, "\\|").replace(/[\r\n]/g, " "),
      totals.cssFiles,
      totals.hexColours,
      totals.literals.inRules.colour,
      totals.literals.inRules.length,
      totals.literals.inRules.time,
      totals.tokenReferences,
      totals.customProperties.local,
      totals.inlineStyleColours,
    ]);
  }
  return rows.map((row) => "| " + row.join(" | ") + " |\n").join("");
}

class UsageError extends Error {}

async function parseArgs(args) {
  const outputs = new Map();
  const roots = [];
  for (let index = 0; index < args.length; index++) {
    const arg = args[index];
    if (arg === "--json" || arg === "--md") {
      const filename = args[++index];
      if (!filename || filename.startsWith("--"))
        throw new UsageError(`Missing output path for ${arg}`);
      outputs.set(arg, filename);
    } else {
      if (arg.startsWith("-")) throw new UsageError(`Unknown flag: ${arg}`);
      const separator = arg.indexOf("=");
      if (separator <= 0 || separator === arg.length - 1) {
        throw new UsageError(`Expected a root as <name>=<path>: ${arg}`);
      }
      const root = { name: arg.slice(0, separator), path: arg.slice(separator + 1) };
      const info = await stat(root.path).catch((error) => {
        if (error.code === "ENOENT" || error.code === "ENOTDIR") return undefined;
        throw error;
      });
      if (!info?.isDirectory()) throw new UsageError(`Root path is not a directory: ${root.path}`);
      roots.push(root);
    }
  }
  if (roots.length === 0) throw new UsageError("Provide at least one <name>=<path> root");
  return { outputs, roots };
}

async function main(args) {
  const { outputs, roots } = await parseArgs(args);
  const report = await auditRoots(roots);
  if (outputs.size === 0) process.stdout.write(formatMarkdown(report));
  for (const [flag, filename] of outputs) {
    await writeFile(
      filename,
      flag === "--json" ? JSON.stringify(report, null, 2) + "\n" : formatMarkdown(report),
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  }
}
