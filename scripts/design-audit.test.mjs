import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { auditRoots, formatMarkdown } from "./design-audit.mjs";
import { paintedValue } from "../packages/design-tokens/scripts/colour.mjs";
import { readBuiltStyles } from "./read-built-styles.mjs";

const scripts = fileURLToPath(new URL(".", import.meta.url));
const fixtures = path.join(scripts, "fixtures", "design-audit");
const generatedAt = "2026-11-26T00:00:00.000Z";
const fixtureRoot = { name: "fixture", path: fixtures };

function readFixture(name) {
  return readFile(path.join(fixtures, name), "utf8");
}

async function temporaryDirectory(t) {
  const directory = await mkdtemp(path.join(scripts, ".design-audit-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test("counts CSS literals and token use and preserves the source lines of rule violations", async () => {
  const css = await readFixture("audit.css");
  const repeated = await readFixture("nested/second.css");
  for (const premise of [
    "#abcdef rgb(10 10 10)",
    "--comment: 17px 10s var(--t-comment)",
    "--t-brand: #AbC 2px 100ms",
    "--local: #AABBCC rgba(1, 2, 3, 0.5) 1rem 1s",
    "#012345:hover",
    "color: #aBcD",
    "#AABBCCDD, rgb(",
    "hsl(",
    "hsla(",
    "oklch(",
    "oklab(",
    "lab(",
    "lch(",
    "color(srgb",
    "0px -0rem 0.0em .5em -2px 1REM 0 1vh",
    "0ms, 0.25s",
    "var( --t-brand , var(--t-fallback, #aabbcc))",
    "var(--t-brand)",
    "var(--obsolete)",
    'content: "fake; --quoted: 44px; }"',
    "url(example-7px.svg)",
    "@media (min-width: 800px)",
    "calc(100% - 2em)",
  ])
    assert.ok(css.includes(premise), premise);
  assert.match(repeated, /--t-brand: #aabbcc;\s*color: var\(--t-brand\)/);

  const report = await auditRoots([fixtureRoot], { generatedAt, deprecatedTokens: ["--obsolete"] });
  assert.equal(report.generatedAt, generatedAt);
  const [root] = report.roots;
  assert.equal(root.path, fixtureRoot.path);
  assert.deepEqual(root.totals, {
    cssFiles: 2,
    hexColours: 2,
    hexColoursAll: 3,
    colourFunctions: 9,
    literals: {
      inTokenDefinitions: { colour: 4, length: 2, time: 2 },
      inRules: { colour: 11, length: 4, time: 2 },
    },
    tokenReferences: 4,
    tokenReferencesDistinct: 2,
    deprecatedTokenReferences: 1,
    deprecatedTokenReferencesDistinct: 1,
    customProperties: { facet: 1, local: 1 },
    inlineStyleColours: 10,
    inlineStyleColoursDistinct: 3,
  });
  const file = root.files.find((file) => file.path === "audit.css");
  assert.equal(file.counts.tokenReferences, 3);
  assert.deepEqual(file.violations, [
    { kind: "colour", line: 10, literal: "#aBcD" },
    { kind: "colour", line: 11, literal: "#AABBCCDD" },
    { kind: "colour", line: 11, literal: "rgb(1 2 3)" },
    { kind: "colour", line: 11, literal: "hsl(1 2% 3%)" },
    { kind: "colour", line: 11, literal: "hsla(1, 2%, 3%, 0.5)" },
    { kind: "colour", line: 12, literal: "oklch(50% 0.1 20)" },
    { kind: "colour", line: 12, literal: "oklab(50% 0 0)" },
    { kind: "colour", line: 12, literal: "lab(50% 0 0)" },
    { kind: "colour", line: 12, literal: "lch(50% 0 0)" },
    { kind: "colour", line: 12, literal: "color(srgb 0 0 0)" },
    { kind: "length", line: 13, literal: ".5em" },
    { kind: "length", line: 13, literal: "-2px" },
    { kind: "length", line: 13, literal: "1REM" },
    { kind: "time", line: 14, literal: "0ms" },
    { kind: "time", line: 14, literal: "0.25s" },
    { kind: "colour", line: 15, literal: "#aabbcc" },
    { kind: "deprecatedToken", line: 17, literal: "--obsolete" },
    { kind: "length", line: 23, literal: "2em" },
  ]);
  assert.ok(root.files.some((file) => file.path === "nested/second.css"));
});

test("counts strings and template segments in all supported script types", async () => {
  const scripts = ["literals.js", "literals.jsx", "literals.ts", "literals.tsx"];
  for (const filename of scripts) assert.match(await readFixture(filename), /"#abc"/);
  assert.match(await readFixture("literals.jsx"), />"#BadBad"<\/div>/);
  const mjs = await readFixture("literals.mjs");
  for (const premise of [
    '// "#111111" rgb(9 9 9)',
    '/* "#222222" */',
    '/"#333333"/',
    '"#AbC"',
    '`#AABBCC ${"#aabbccdd"} rgb(1 2 3)`',
    "`color: ${`#abcd`} #abc`",
  ])
    assert.ok(mjs.includes(premise), premise);

  const {
    roots: [root],
  } = await auditRoots([fixtureRoot]);
  for (const filename of scripts) {
    const file = root.files.find((file) => file.path === filename);
    assert.equal(file.counts.inlineStyleColours, 1, filename);
    assert.deepEqual(file.violations, [{ kind: "inlineStyleColour", line: 1, literal: "#abc" }]);
  }
  const file = root.files.find((file) => file.path === "literals.mjs");
  assert.equal(file.counts.inlineStyleColours, 6);
  assert.equal(file.counts.inlineStyleColoursDistinct, 3);
  assert.deepEqual(file.violations, [
    { kind: "inlineStyleColour", line: 4, literal: "#AbC" },
    { kind: "inlineStyleColour", line: 5, literal: "#AABBCC" },
    { kind: "inlineStyleColour", line: 5, literal: "#aabbccdd" },
    { kind: "inlineStyleColour", line: 5, literal: "rgb(1 2 3)" },
    { kind: "inlineStyleColour", line: 6, literal: "#abcd" },
    { kind: "inlineStyleColour", line: 6, literal: "#abc" },
  ]);
});

test("skips ignored paths and records test and story files with zero findings", async (t) => {
  const excludedScripts = ["ignored.spec.js", "ignored.test.mjs", "ignored.stories.js"];
  const excludedPaths = ["__snapshots__/ignored.js", "fixture__snapshots__.js", "ignored.txt"];
  for (const filename of [...excludedScripts, ...excludedPaths]) {
    assert.match(await readFixture(filename), /#fafafa/);
  }

  const root = await temporaryDirectory(t);
  for (const dir of [
    "node_modules",
    "dist",
    "out",
    ".next",
    "coverage",
    "storybook-static",
    ".git",
  ]) {
    const destination = path.join(root, dir, "ignored.css");
    await mkdir(path.dirname(destination));
    await copyFile(path.join(fixtures, "ignored.txt"), destination);
    assert.match(await readFile(destination, "utf8"), /color: #fafafa/);
  }

  const result = await auditRoots([fixtureRoot, { name: "ignored directories", path: root }]);
  for (const filename of excludedScripts) {
    const file = result.roots[0].files.find((file) => file.path === filename);
    assert.equal(file.counts.inlineStyleColours, 0);
    assert.deepEqual(file.violations, []);
  }
  for (const filename of excludedPaths) {
    assert.ok(!result.roots[0].files.some((file) => file.path === filename), filename);
  }
  assert.deepEqual(result.roots[1].files, []);
});

test("CLI prints Markdown or writes both report formats", async (t) => {
  assert.match(await readFixture("audit.css"), /#AABBCC/);
  const directory = await temporaryDirectory(t);
  const json = path.join(directory, "audit.json");
  const md = path.join(directory, "audit.md");
  function run(args) {
    return spawnSync(
      process.execPath,
      [path.join(scripts, "design-audit.mjs"), ...args, `fixture=${fixtures}`],
      {
        encoding: "utf8",
      },
    );
  }

  const printed = run([]);
  assert.equal(printed.status, 0, printed.stderr);
  assert.equal(printed.stderr, "");
  assert.match(
    printed.stdout,
    /^\| Root .*\n\| :--- (\| ---: ){8}\|\n\| fixture \| 2 \| 2 \| 11 \| 4 \| 2 \| 4 \| 1 \| 10 \|\n$/,
  );

  const written = run(["--json", json, "--md", md]);
  assert.equal(written.status, 0, written.stderr);
  assert.equal(written.stdout, "");
  const report = JSON.parse(await readFile(json, "utf8"));
  assert.match(report.generatedAt, /^\d{4}-\d{2}-\d{2}T/);
  assert.deepEqual(report, await auditRoots([fixtureRoot], { generatedAt: report.generatedAt }));
  assert.equal(await readFile(md, "utf8"), printed.stdout);
  assert.equal(formatMarkdown(report), printed.stdout);
});

test("CLI reports usage errors on stderr with exit code 2", () => {
  const cases = [
    [[], /at least one/],
    [["--unknown"], /Unknown flag/],
    [["--json"], /Missing output path/],
    [["--md", "--json"], /Missing output path/],
    [["fixture="], /Expected a root/],
    [["fixture"], /Expected a root/],
    [[`fixture=${path.join(fixtures, "absent")}`], /Root path is not a directory/],
    [[`fixture=${path.join(fixtures, "audit.css")}`], /Root path is not a directory/],
  ];
  for (const [args, message] of cases) {
    const result = spawnSync(process.execPath, [path.join(scripts, "design-audit.mjs"), ...args], {
      encoding: "utf8",
    });
    assert.equal(result.status, 2, result.stderr);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, message);
  }
});

// The built styles carry the colours of the two FACET modes, resolved into their roles, and the
// Classic palette, and write every colour as oklch(): no six-digit colour is left, and the
// opaque oklch() values paint 62 distinct colours.
test("counts the colours of the built FACET UI CSS", async (t) => {
  const directory = await temporaryDirectory(t);
  await writeFile(path.join(directory, "styles.css"), readBuiltStyles());
  await copyFile(
    new URL("../packages/design-tokens/dist/tokens-classic.css", import.meta.url),
    path.join(directory, "classic.css"),
  );
  const report = await auditRoots([{ name: "facet-ui", path: directory }]);
  assert.equal(report.roots[0].totals.hexColours, 0);
  const css = `${readBuiltStyles()}${await readFile(path.join(directory, "classic.css"), "utf8")}`;
  const painted = new Set(
    [...css.matchAll(/oklch\([^)/]*\)/g)].map(([colour]) => paintedValue(colour)),
  );
  assert.equal(painted.size, 62);
});
