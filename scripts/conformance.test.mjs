import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { formatConformance, reportApp } from "./conformance.mjs";

const fixture = fileURLToPath(new URL("./fixtures/conformance/app/", import.meta.url));
const cli = fileURLToPath(new URL("./conformance.mjs", import.meta.url));

async function scratch(t) {
  const directory = await mkdtemp(join(tmpdir(), "facet-conformance-test-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

test("counts role use and deviations per file and for the app", async () => {
  const { totals, files } = await reportApp(fixture);
  assert.deepEqual(
    files.map((file) => file.path),
    ["00-styles.css", "01-inline.tsx", "02-owned.css", "03-owned.mjs"],
  );
  const [css, script, owned] = files;
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(totals.coverage.byCategory).map(([name, count]) => [
        name,
        [count.usingRole, count.eligible],
      ]),
    ),
    {
      colour: [5, 11],
      size: [2, 7],
      spacing: [1, 3],
      radius: [1, 2],
      shadow: [1, 2],
      duration: [1, 2],
      zIndex: [1, 3],
    },
  );
  assert.equal(totals.coverage.eligible, 29);
  assert.equal(totals.coverage.usingRole, 11);
  assert.equal(totals.coverage.ratio, 11 / 29);
  assert.equal(totals.rawValue, 14);
  assert.equal(totals.primitiveToken, 2);
  assert.equal(totals.deprecatedToken, 2);
  assert.equal(totals.deprecatedComponent, 1);
  assert.equal(totals.deprecatedProp, 1);
  assert.equal(totals.parseErrors, 0);
  assert.equal(totals.deviations, 20);
  assert.equal(
    totals.deviations,
    files.reduce((sum, file) => sum + file.totals.deviations, 0),
  );
  assert.equal(owned.totals.coverage.ratio, null);
  assert.equal(owned.totals.rawValue, 1);
  assert.deepEqual(
    css.findings.filter((finding) => finding.kind === "deprecatedToken"),
    [
      { kind: "deprecatedToken", line: 27, literal: "--t-glow" },
      { kind: "deprecatedToken", line: 28, literal: "--t-muted" },
    ],
  );
  assert.deepEqual(
    script.findings
      .filter((finding) => finding.kind === "rawValue")
      .map((finding) => finding.literal),
    ["12", "-2", "#abc"],
  );
  assert.match(
    script.findings.find((finding) => finding.kind === "deprecatedProp").message,
    /Button.busy.*loading/,
  );
  assert.match(formatConformance({ app: "app", totals, files }), /11\/29 \(37\.9%\)/);
});

test("treats viewport and container units as proportions, not raw values", async (t) => {
  const app = await scratch(t);
  await writeFile(
    join(app, "layout.css"),
    ".page { min-block-size: 100dvh; inline-size: min(40rem, 80vw); max-height: 76vh; padding-inline: 2cqi; }\n",
  );
  const { totals, files } = await reportApp(app);
  assert.deepEqual(
    files[0].findings.filter((finding) => finding.kind === "rawValue").map((f) => f.literal),
    ["40rem"],
  );
  assert.equal(totals.rawValue, 1);
});

test("records syntax errors and still measures the other files", async (t) => {
  const directory = await scratch(t);
  await writeFile(join(directory, "broken.css"), "a { color: #abc");
  await writeFile(join(directory, "broken.ts"), "const =");
  await writeFile(join(directory, "valid.css"), "a { color: #abc }");
  const report = await reportApp(directory);
  assert.equal(report.totals.parseErrors, 2);
  assert.equal(report.totals.rawValue, 1);
  assert.equal(report.totals.deviations, 1);
  assert.match(formatConformance(report), /Parse error at broken\.css line 1/);
});

test("writes both report formats and gates only when the deviation limit is exceeded", async (t) => {
  const directory = await scratch(t);
  const json = join(directory, "report.json");
  const md = join(directory, "report.md");
  const run = (...args) =>
    spawnSync(process.execPath, [cli, fixture, ...args], { encoding: "utf8" });
  const output = run();
  assert.equal(output.status, 0, output.stderr);
  assert.equal(run("--max-deviations", "20").status, 0);
  assert.equal(run("--max-deviations", "1.5").status, 2);
  const limited = run("--json", json, "--md", md, "--max-deviations", "19");
  assert.equal(limited.status, 1, limited.stderr);
  assert.match(limited.stderr, /Found 20 deviations/);
  assert.deepEqual(JSON.parse(await readFile(json, "utf8")), await reportApp(fixture));
  assert.equal(await readFile(md, "utf8"), output.stdout);
});
