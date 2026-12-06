#!/usr/bin/env node
import { readFileSync, writeFileSync } from "node:fs";
import { relative } from "node:path";
import { migrateSource, scanProjects } from "./migration.mjs";

const usage = "Usage: design-tokens check <paths…> | design-tokens migrate <paths…> [--dry-run]";
const [command, ...args] = process.argv.slice(2);
const dryRun = command === "migrate" && args.includes("--dry-run");
const paths = dryRun ? args.filter((arg) => arg !== "--dry-run") : args;

function run() {
  const migration = JSON.parse(
    readFileSync(new URL("../dist/migration.json", import.meta.url), "utf8"),
  );
  const { projects, narrowRoots } = scanProjects(paths, migration);
  for (const root of narrowRoots) {
    console.error(
      `Warning: ${relative(process.cwd(), root) || "."} is narrower than its nearest package.json directory. Scan the package root to detect all local declarations.`,
    );
  }
  let scanned = 0;
  let changed = 0;
  let issueCount = 0;
  let deprecated = 0;
  const counts = new Map();
  const appNames = new Set();

  for (const { sources, classic, uiStylesImported, localNames } of projects.values()) {
    for (const name of localNames) appNames.add(name);
    for (const [file, source] of sources) {
      scanned++;
      const path = relative(process.cwd(), file);
      const { output, edits, issues, matches } = migrateSource(file, source.text, migration, {
        classic,
        uiStylesImported,
        localNames,
        source,
        check: command === "check",
      });
      if (command === "check") {
        deprecated += matches.length;
        if (matches.length) console.log(`${path}: ${[...new Set(matches)].sort().join(", ")}`);
        for (const { line, name, reason } of issues) {
          if (reason !== "dynamic token name") continue;
          issueCount++;
          console.log(`${path}:${line}: ${name} — ${reason}`);
        }
        continue;
      }
      for (const { line, name, reason } of issues) {
        console.log(`${path}:${line}: ${name} — ${reason}`);
      }
      issueCount += issues.length;
      if (!edits.length) continue;
      if (!dryRun) writeFileSync(file, output);
      changed++;
      for (const { name, replacement } of edits) {
        const pair = `${name} → ${replacement}`;
        counts.set(pair, (counts.get(pair) ?? 0) + 1);
      }
    }
  }

  if (appNames.size) console.log(`App-owned custom properties: ${[...appNames].sort().join(", ")}`);
  if (command === "check") {
    console.log(
      `Found ${deprecated} deprecated token occurrence(s) in ${scanned} scanned file(s).`,
    );
    if (issueCount) console.log(`${issueCount} dynamic token name(s) for manual review.`);
    return deprecated ? 1 : 0;
  }
  for (const [pair, count] of [...counts].sort(([left], [right]) => left.localeCompare(right))) {
    console.log(`  ${pair}: ${count}`);
  }
  // A replacement whose target paints a different value is listed apart, so the visible changes
  // are known before the files are written.
  const valueChanges = [...counts.keys()]
    .map((pair) => pair.split(" → ")[0])
    .filter((name, index, names) => names.indexOf(name) === index && migration[name]?.valueChange);
  if (valueChanges.length) {
    console.log("Value changes:");
    for (const name of valueChanges.sort()) {
      console.log(`  ${name}: ${migration[name].valueChange}`);
    }
  }
  const replacements = [...counts.values()].reduce((sum, count) => sum + count, 0);
  console.log(
    `${dryRun ? "Would change" : "Changed"} ${changed} of ${scanned} file(s); ${replacements} replacement(s), ${issueCount} item(s) for manual review.`,
  );
  return 0;
}

if (!args.length && ["--help", "-h"].includes(command)) {
  console.log(usage);
} else if (
  !["check", "migrate"].includes(command) ||
  !paths.length ||
  paths.some((path) => path.startsWith("-"))
) {
  console.error(usage);
  process.exitCode = 2;
} else {
  try {
    process.exitCode = run();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
