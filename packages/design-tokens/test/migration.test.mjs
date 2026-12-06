import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { migrateSource, sourceFiles } from "../scripts/migration.mjs";
import { readJSON } from "../scripts/resolve.mjs";

const migration = readJSON(new URL("../dist/migration.json", import.meta.url));
const cli = fileURLToPath(new URL("../scripts/token-cli.mjs", import.meta.url));
const fixture = (file) =>
  readFileSync(new URL(`fixtures/migration/${file}`, import.meta.url), "utf8");

test("migrates CSS declarations by use and preserves similarly named properties", () => {
  const { output, issues } = migrateSource("sample.css", fixture("input.css.txt"), migration);
  assert.equal(output, fixture("expected.css"));
  assert.deepEqual(issues, []);
});

test("preserves a CSS byte order mark and quoted content while migrating a feature query", () => {
  const css = '\uFEFF@supports (color:var(--t-ink)){a{content:"var(--t-ink)";color:var(--t-ink)}}';
  const { output, issues } = migrateSource("sample.css", css, migration);
  assert.equal(output, css.replace(/(?<!")var\(--t-ink\)(?!")/g, "var(--t-fg-default)"));
  assert.deepEqual(issues, []);
});

test("migrates TSX strings and reports token names that require review", () => {
  const { output, issues } = migrateSource("sample.tsx", fixture("input.txt"), migration);
  assert.equal(output, fixture("expected.txt"));
  assert.deepEqual(
    issues.map(({ name }) => name),
    ["--t-dots", "--t-${…}"],
  );
  const repeated = migrateSource("sample.tsx", output, migration);
  assert.equal(repeated.output, output);
  assert.deepEqual(repeated.edits, []);
  assert.deepEqual(repeated.issues, issues);
});

test("template interpolations preserve CSS comments and dynamic references", () => {
  const input =
    "const style = `/* ${comment} var(--t-ink) */ color: var(--t-ink${suffix}); " +
    "background: var(--t-ink, ${fallback}); border-color: var(--t-identity-${id});`;";
  const { output, issues } = migrateSource("sample.ts", input, migration);
  assert.equal(output, input.replace("var(--t-ink,", "var(--t-fg-default,"));
  // Every identity colour is deprecated, so a dynamic identity name needs review too.
  assert.deepEqual(
    issues.map(({ name }) => name),
    ["--t-ink${…}", "--t-identity-${…}"],
  );
});

test("a property-specific role takes precedence over a selector match", () => {
  const input = ".gap .item { padding: var(--space-3) }";
  const mapping = {
    "--space-3": {
      alias: "--t-space-md",
      candidates: { padding: "--t-space-md", ".gap": "--t-space-lg" },
    },
  };
  assert.equal(
    migrateSource("sample.css", input, mapping, { classic: true }).output,
    ".gap .item { padding: var(--t-space-md) }",
  );
});

test("the CLI checks, previews and migrates files while skipping dependency and output paths", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "facet-token-migration-"));
  t.after(() => rmSync(directory, { force: true, recursive: true }));
  const css = fixture("input.css.txt");
  for (const name of ["node_modules", "dist"]) {
    mkdirSync(join(directory, name));
    writeFileSync(join(directory, name, "ignored.css"), css);
  }
  writeFileSync(join(directory, "sample.css"), css);
  writeFileSync(join(directory, "sample.ts"), "const token = '--t-faint';\n");
  writeFileSync(join(directory, "sample.js"), "const token = '--t-signal';\n");
  symlinkSync(join(directory, "dist"), join(directory, "linked"));
  const invoke = (...args) =>
    spawnSync(process.execPath, [cli, ...args], { cwd: directory, encoding: "utf8" });
  const before = invoke("check", ".");
  assert.equal(before.status, 1);
  assert.match(before.stdout, /sample\.css: --t-fs-12, --t-ink/);
  const dryRun = invoke("migrate", ".", "sample.css", "--dry-run");
  assert.equal(dryRun.status, 0, dryRun.stderr);
  assert.match(dryRun.stdout, /Would change 3 of 3 file\(s\)/);
  assert.equal(readFileSync(join(directory, "sample.css"), "utf8"), css);
  const applied = invoke("migrate", ".");
  assert.equal(applied.status, 0, applied.stderr);
  assert.equal(readFileSync(join(directory, "sample.css"), "utf8"), fixture("expected.css"));
  assert.equal(readFileSync(join(directory, "dist/ignored.css"), "utf8"), css);
  assert.equal(readFileSync(join(directory, "node_modules/ignored.css"), "utf8"), css);
  assert.equal(invoke("check", ".").status, 0);
  assert.match(invoke("migrate", ".").stdout, /Changed 0 of 3 file\(s\); 0 replacement/);
});

test("both commands share Classic package scope, local declarations and exclusions", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "facet-token-local-"));
  t.after(() => rmSync(directory, { force: true, recursive: true }));
  const source = join(directory, "src");
  mkdirSync(source);
  const css = [
    ":root { --line: black; }",
    ".gap .item { padding: var(--space-3); grid-gap: var(--space-3); row-gap: var(--space-3); column-gap: var(--space-3); }",
    "body { color: var(--t-ink); border-color: var(--line); }",
    "/* var(--t-ink) */",
  ].join("\n");
  writeFileSync(join(source, "sample.css"), css);
  writeFileSync(
    join(source, "sample.mts"),
    [
      'const style = { "--ink": "red" };',
      'const token = "--paper";',
      'const label = "The --t-ink token";',
      '// const token = "--t-ink";',
    ].join("\n"),
  );
  const invoke = (...args) =>
    spawnSync(process.execPath, [cli, ...args], {
      cwd: directory,
      encoding: "utf8",
    });
  assert.match(invoke("check", ".").stdout, /Found 1 deprecated token occurrence/);
  writeFileSync(join(directory, "package.json"), '{"dependencies":{"@facet-tools/ui":"*"}}');
  const before = invoke("check", "src");
  assert.equal(before.status, 1);
  assert.match(before.stderr, /src is narrower than its nearest package.json directory/);
  assert.match(before.stdout, /App-owned custom properties: --ink, --line/);
  assert.match(before.stdout, /Found 6 deprecated token occurrence/);
  const applied = invoke("migrate", ".");
  assert.equal(applied.status, 0, applied.stderr);
  assert.match(applied.stdout, /App-owned custom properties: --ink, --line/);
  assert.match(applied.stdout, /6 replacement/);
  const output = readFileSync(join(source, "sample.css"), "utf8");
  assert.match(
    output,
    /padding: var\(--t-space-md\); grid-gap: var\(--t-space-md\); row-gap: var\(--t-space-md\); column-gap: var\(--t-space-md\)/,
  );
  assert.match(output, /--line: black;[\s\S]*border-color: var\(--line\)/);
  assert.match(output, /\/\* var\(--t-ink\) \*\//);
  assert.match(
    readFileSync(join(source, "sample.mts"), "utf8"),
    /"--ink": "red";?[\s\S]*"--t-bg-ground"[\s\S]*"The --t-ink token"/,
  );
  assert.equal(invoke("check", ".").status, 0);
});

test("a Classic CSS import enables Classic names and UI styles enable the app-decoration replacements", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "facet-token-import-"));
  t.after(() => rmSync(directory, { force: true, recursive: true }));
  writeFileSync(join(directory, "index.cjs"), 'require("@facet-tools/ui/styles.css");');
  const css = [
    '@import url("@facet-tools/design-tokens/tokens-classic.css");',
    "a { color: var(--paper); background: var(--t-glow); }",
  ].join("\n");
  const path = join(directory, "sample.css");
  writeFileSync(path, css);
  const migrate = spawnSync(process.execPath, [cli, "migrate", directory], { encoding: "utf8" });
  assert.equal(migrate.status, 0, migrate.stderr);
  assert.equal(
    readFileSync(path, "utf8"),
    css.replace("--paper", "--t-bg-ground").replace("--t-glow", "--facet-app-glow"),
  );
});

test("output and VCS directory names only exclude paths below the scan root", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "facet-token-scan-"));
  t.after(() => rmSync(directory, { force: true, recursive: true }));
  const root = join(directory, "dist", ".git", "project");
  mkdirSync(join(root, "dist"), { recursive: true });
  mkdirSync(join(root, ".git"));
  for (const file of ["tokens.css", "dist/out.js", ".git/config.js"]) {
    writeFileSync(join(root, file), "");
  }
  assert.deepEqual(sourceFiles([root]), [join(root, "tokens.css")]);
});

test("UI styles and components use current token names", () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const hits = sourceFiles([join(root, "src")])
    .filter((file) => !/\.(?:spec|test)\.[^.]+$/.test(file))
    .flatMap((file) =>
      migrateSource(file, readFileSync(file, "utf8"), migration, {
        classic: true,
        check: true,
      }).matches.map((name) => [file, name]),
    );
  // The shell keeps the deprecated bar height following its measured chrome height.
  assert.deepEqual(hits, [[join(root, "src/facet/styles/shell.css"), "--t-bars-h"]]);
});
