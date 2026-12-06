// @facet: design-system/conformance/report-app-adoption
// @facet-role: primary

import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import postcss from "postcss";
import {
  isDeprecatedToken,
  readMigration,
  tokenNames,
} from "../packages/stylelint-config/token-usage.mjs";
import { createScriptScanner, scriptExtensions } from "./conformance-script.mjs";
import { categories, inspectDeclaration } from "./conformance-values.mjs";
import { sourceFiles } from "./design-audit.mjs";

const kinds = [
  "rawValue",
  "primitiveToken",
  "deprecatedToken",
  "deprecatedComponent",
  "deprecatedProp",
];
const excludedDirectories = new Set([
  "build",
  "vendor",
  "test",
  "tests",
  "__tests__",
  "storybook-static",
]);

const emptyCoverage = () => ({
  eligible: 0,
  usingRole: 0,
  byCategory: Object.fromEntries(
    categories.map((category) => [category, { eligible: 0, usingRole: 0 }]),
  ),
});

function scanCss(source, file, roles, own, token) {
  let root;
  try {
    root = postcss.parse(source);
  } catch (error) {
    if (error.name !== "CssSyntaxError") throw error;
    file.diagnostics.push({ line: error.line, message: error.reason });
    return;
  }
  root.walkDecls((decl) => {
    if (decl.prop.startsWith("--")) own.add(decl.prop);
    const start = decl.positionInside(decl.prop.length + decl.raws.between.length);
    inspectDeclaration(
      decl.prop.startsWith("--") ? decl.prop : decl.prop.toLowerCase(),
      decl.raws.value?.raw ?? decl.value,
      roles,
      file,
      start.line,
    );
  });
  root.walkAtRules(/^property$/i, (atRule) => own.add(atRule.params.trim()));
  tokenNames(root, (node, name, index) => {
    token(name, index === undefined ? node.source.start.line : node.positionInside(index).line);
  });
}

function coverageShare({ usingRole, eligible }) {
  return { usingRole, eligible, ratio: eligible ? usingRole / eligible : null };
}

function summarize(coverage, findings, diagnostics) {
  const deviations = Object.fromEntries(kinds.map((kind) => [kind, 0]));
  for (const finding of findings) deviations[finding.kind]++;
  return {
    coverage: {
      ...coverageShare(coverage),
      byCategory: Object.fromEntries(
        categories.map((key) => [key, coverageShare(coverage.byCategory[key])]),
      ),
    },
    ...deviations,
    deviations: findings.length,
    parseErrors: diagnostics.length,
  };
}

function addCoverage(total, file) {
  total.eligible += file.eligible;
  total.usingRole += file.usingRole;
  for (const key of categories) {
    total.byCategory[key].eligible += file.byCategory[key].eligible;
    total.byCategory[key].usingRole += file.byCategory[key].usingRole;
  }
}

function skipSource(filename, entry) {
  return entry.isDirectory()
    ? excludedDirectories.has(entry.name) || entry.name.startsWith(".")
    : /\.(?:spec|test|stories|d|min)\.[^.]+$/.test(filename);
}

async function reportMetadata() {
  const { tokens } = await import("@facet-tools/design-tokens");
  const deprecations = JSON.parse(
    await readFile(new URL(import.meta.resolve("@facet-tools/ui/deprecations.json")), "utf8"),
  );
  return { roles: new Set(Object.keys(tokens)), deprecations, migration: readMigration() };
}

export async function reportApp(root, metadata) {
  const { roles, deprecations, migration } = metadata ?? (await reportMetadata());
  const scanScript = createScriptScanner({ roles, deprecations, migration });
  const own = new Set();
  const files = [];
  for await (const filename of sourceFiles(root, {
    extensions: scriptExtensions,
    skip: skipSource,
  })) {
    const source = await readFile(path.join(root, filename), "utf8");
    const file = {
      path: filename.split(path.sep).join("/"),
      coverage: emptyCoverage(),
      findings: [],
      diagnostics: [],
    };
    const token = (name, line) => {
      if (name.startsWith("--t-ref-")) {
        file.findings.push({ kind: "primitiveToken", line, literal: name });
      }
      if (isDeprecatedToken(migration, name)) {
        file.findings.push({ kind: "deprecatedToken", line, literal: name });
      }
    };
    if (filename.endsWith(".css")) scanCss(source, file, roles, own, token);
    else scanScript(source, file, own, token);
    files.push(file);
  }

  const coverage = emptyCoverage();
  const totals = { files: files.length, ...summarize(coverage, [], []) };
  for (const file of files) {
    const findings = file.findings.filter(
      (finding) => finding.kind !== "deprecatedToken" || !own.has(finding.literal),
    );
    findings.sort((a, b) => a.line - b.line);
    file.findings = findings;
    file.totals = summarize(file.coverage, findings, file.diagnostics);
    addCoverage(coverage, file.coverage);
    delete file.coverage;
    for (const key of [...kinds, "deviations", "parseErrors"]) totals[key] += file.totals[key];
  }
  totals.coverage = summarize(coverage, [], []).coverage;
  return { app: path.basename(path.resolve(root)), totals, files };
}

function formatCoverage({ usingRole, eligible }) {
  return eligible
    ? `${usingRole}/${eligible} (${((usingRole * 100) / eligible).toFixed(1)}%)`
    : "—";
}

const escapeCell = (value) =>
  value
    .replace(/[&<>]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[char])
    .replace(/([|\\`*_[\]])/g, "\\$1")
    .replace(/[\r\n]/g, " ");

export function formatConformance({ app, totals, files }) {
  const table = (rows) => rows.map((row) => "| " + row.join(" | ") + " |").join("\n");
  const cells = (row) => [
    formatCoverage(row.coverage),
    ...kinds.map((kind) => row[kind]),
    row.deviations,
    row.parseErrors,
  ];
  const header = [
    "Scope",
    "Role coverage",
    "Raw values",
    "Primitive tokens",
    "Deprecated tokens",
    "Deprecated components",
    "Deprecated props",
    "Deviations",
    "Parse errors",
  ];
  const output = [
    `# Conformance report for ${escapeCell(app)}`,
    "",
    `Scanned ${files.length} source files. JSON lists findings and parse diagnostics with source locations.`,
    "",
    table([
      header,
      [":---", ...Array(header.length - 1).fill("---:")],
      ["Total", ...cells(totals)],
    ]),
    "",
    "## Role coverage by category",
    "",
    table([
      ["Category", "Role coverage"],
      [":---", "---:"],
      ...categories.map((category) => [
        category === "zIndex" ? "z-index" : category,
        formatCoverage(totals.coverage.byCategory[category]),
      ]),
    ]),
    "",
    "## Per file",
    "",
    table([
      header,
      [":---", ...Array(header.length - 1).fill("---:")],
      ...files.map((file) => [escapeCell(file.path), ...cells(file.totals)]),
    ]),
    "",
  ];
  for (const file of files) {
    for (const { line, message } of file.diagnostics) {
      output.push(
        `- Parse error at ${escapeCell(file.path)} line ${line ?? "unknown"} — ${escapeCell(message)}`,
      );
    }
  }
  return output.join("\n") + (totals.parseErrors ? "\n" : "");
}

function formatJson({ app, totals, files }) {
  const rows = files.map((file) => "    " + JSON.stringify(file)).join(",\n");
  return (
    `{\n  "app": ${JSON.stringify(app)},\n  "totals": ${JSON.stringify(totals)},\n` +
    `  "files": [\n${rows ? rows + "\n" : ""}  ]\n}\n`
  );
}

async function main(args) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      json: { type: "string" },
      md: { type: "string" },
      "max-deviations": { type: "string" },
    },
  });
  const [root] = positionals;
  if (positionals.length !== 1 || !(await stat(root)).isDirectory()) {
    throw new Error("Usage: pnpm conformance <path> [--json out] [--md out] [--max-deviations N]");
  }
  const limit = values["max-deviations"];
  if (limit !== undefined && (!/^\d+$/.test(limit) || !Number.isSafeInteger(Number(limit)))) {
    throw new Error("--max-deviations requires a non-negative safe integer.");
  }
  const report = await reportApp(root);
  if (values.json) await writeFile(values.json, formatJson(report));
  if (values.md) await writeFile(values.md, formatConformance(report));
  if (!values.json && !values.md) process.stdout.write(formatConformance(report));
  if (limit !== undefined && report.totals.deviations > Number(limit)) {
    process.stderr.write(
      `Found ${report.totals.deviations} deviations, above the limit of ${limit}.\n`,
    );
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 2;
  }
}
