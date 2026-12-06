import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { cvdDistance } from "../scripts/cvd.mjs";
import { readJSON } from "../scripts/resolve.mjs";
import { resolvedTokens } from "../dist/tokens.js";

const packageRoot = new URL("../", import.meta.url);
const report = readJSON(new URL("../dist/contrast.json", import.meta.url));
const pairs = readJSON(new URL("../contrast.pairs.json", import.meta.url));
const sets = ["facet-dark", "facet-light"];

function temporaryPackage(t) {
  const directory = mkdtempSync(join(tmpdir(), "facet-series-build-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  for (const entry of [
    "tokens",
    "scripts",
    "migration.source.json",
    "contrast.pairs.json",
    "public-tokens.snapshot.json",
  ]) {
    cpSync(new URL(entry, packageRoot), join(directory, entry), { recursive: true });
  }
  return directory;
}

function runBuild(directory) {
  return spawnSync(process.execPath, ["scripts/build.mjs"], { cwd: directory, encoding: "utf8" });
}

test("every series colour reaches 3:1 on every chart background in every set", () => {
  for (const set of sets) {
    const rows = report.sets[set].pairs.filter((row) => row.group === "series");
    // Four series on three chart backgrounds.
    assert.equal(rows.length, 12, set);
    for (const row of rows) {
      assert.ok(row.wcag >= 3, `${set}: ${row.foreground} on ${row.background} is ${row.wcag}:1`);
    }
  }
});

test("every set reports its series distances", () => {
  assert.deepEqual(Object.keys(report.seriesDistance.sets), sets);
  for (const set of sets) {
    const entry = report.seriesDistance.sets[set];
    // Six pairs under four visions.
    assert.equal(entry.checked, 24, set);
    assert.equal(entry.failed, 0, set);
  }
});

test("adjacent series stay apart for protan, deutan and tritan readers by the documented minimum", () => {
  const { adjacent } = pairs.seriesDistance;
  for (const set of sets) {
    for (let n = 1; n < 4; n += 1) {
      for (const vision of ["normal", "deutan", "protan", "tritan"]) {
        const distance = cvdDistance(
          resolvedTokens[set][`--t-series-${n}`],
          resolvedTokens[set][`--t-series-${n + 1}`],
          vision,
        );
        assert.ok(
          distance >= adjacent[vision],
          `${set}: series-${n} and series-${n + 1} are ${distance.toFixed(3)} apart for ${vision}`,
        );
      }
    }
  }
});

test("the simulation maps equal colours to distance zero and red against green to a small deutan distance", () => {
  assert.equal(cvdDistance("#336699", "#336699", "protan"), 0);
  assert.ok(cvdDistance("#d03030", "#30a030", "normal") > 0.25);
  assert.ok(
    cvdDistance("#d03030", "#30a030", "deutan") < cvdDistance("#d03030", "#30a030", "normal"),
  );
});

test("the build fails when two adjacent series become indistinguishable", (t) => {
  const directory = temporaryPackage(t);
  const path = join(directory, "tokens/roles/facet-dark.tokens.json");
  const source = readJSON(path);
  source.series["2"].$value = source.series["1"].$value;
  writeFileSync(path, JSON.stringify(source));
  const result = runBuild(directory);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /series colour pair\(s\) too close/);
  assert.match(
    result.stderr,
    /facet-dark: series-1 and series-2 are 0\.000 apart for normal vision/,
  );
});

test("the build fails when a series colour drops below 3:1 on a chart background", (t) => {
  const directory = temporaryPackage(t);
  const path = join(directory, "tokens/primitives.tokens.json");
  const source = readJSON(path);
  // The tone of series 4 in the light mode turns nearly white.
  source.ref.color.pink["40"].$value = source.ref.color.slate["97"].$value;
  writeFileSync(path, JSON.stringify(source));
  const result = runBuild(directory);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /facet-light: series pair series-4 on bg-/);
});
