import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  BUDGET,
  SCALES,
  checkBudget,
  checkOnScale,
  checkSnapshot,
  checkUnusedPrimitives,
} from "../scripts/gates.mjs";
import { readJSON } from "../scripts/resolve.mjs";

const packageRoot = new URL("../", import.meta.url);
const contract = readJSON(new URL("dist/public-tokens.json", packageRoot));
const snapshot = readJSON(new URL("public-tokens.snapshot.json", packageRoot));

function temporaryPackage(t) {
  const directory = mkdtempSync(join(tmpdir(), "facet-token-gates-"));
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

function buildWith(t, file, change) {
  const directory = temporaryPackage(t);
  const path = join(directory, file);
  const source = readJSON(path);
  change(source);
  writeFileSync(path, JSON.stringify(source));
  return spawnSync(process.execPath, ["scripts/build.mjs"], { cwd: directory, encoding: "utf8" });
}

test("the public contract holds the reviewed names, within the budget of 100", () => {
  assert.equal(BUDGET, 100);
  assert.equal(contract.budget, BUDGET);
  assert.equal(contract.count, 87);
  assert.deepEqual(Object.keys(contract.tokens).sort(), snapshot.tokens);
  for (const [name, entry] of Object.entries(contract.tokens)) {
    assert.match(name, /^--t-[a-z0-9-]+$/);
    assert.ok(entry.group && entry.type && entry.description, name);
    assert.deepEqual(Object.keys(entry.values).sort(), ["facet-dark", "facet-light"], name);
  }
});

test("the budget gate fails above the budget and names the count", () => {
  const names = Array.from({ length: 101 }, (_, index) => `--t-name-${index}`);
  assert.doesNotThrow(() => checkBudget(names.slice(0, 100)));
  assert.throws(() => checkBudget(names), /has 101 names, above its budget of 100/);
});

test("the build fails when a new public role would exceed the budget", (t) => {
  const result = buildWith(t, "tokens/roles/foundation.tokens.json", (source) => {
    for (let index = 0; index < 14; index += 1) {
      source.layer[`extra-${index}`] = {
        $type: "number",
        $value: 600 + index,
        $description: "A layer above the others.",
      };
    }
  });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /has 101 names, above its budget of 100/);
});

test("the snapshot gate names every added and removed public name", () => {
  assert.doesNotThrow(() => checkSnapshot(["--t-a", "--t-b"], { tokens: ["--t-a", "--t-b"] }));
  assert.throws(
    () => checkSnapshot(["--t-a", "--t-c"], { tokens: ["--t-a", "--t-b"] }),
    /added: --t-c; removed: --t-b\)/,
  );
});

test("the build fails when a public role is added without updating the snapshot", (t) => {
  const result = buildWith(t, "tokens/roles/foundation.tokens.json", (source) => {
    source.layer.popover = { $type: "number", $value: 300, $description: "A popover." };
  });
  assert.equal(result.status, 1, result.stderr);
  assert.match(
    result.stderr,
    /differs from public-tokens\.snapshot\.json \(added: --t-layer-popover; removed: none\)/,
  );
});

test("the on-scale gate checks space, text size, radius and duration in every set", () => {
  assert.deepEqual(SCALES.space, [2, 4, 8, 12, 16, 24, 32, 48]);
  assert.deepEqual(SCALES.text, [12, 14, 16, 20, 28, 40, 64]);
  assert.deepEqual(SCALES.radius, [6, 12, 18, 9999]);
  assert.deepEqual(SCALES.duration, [0, 120, 240, 360]);
  assert.doesNotThrow(() =>
    checkOnScale([
      [
        "a",
        {
          "--t-space-md": "12px",
          "--t-text-body-size": "1rem",
          "--t-radius-pill": "9999px",
          "--t-motion-duration-hit": "0.12s",
          "--t-space-alias": "var(--t-space-md)",
          "--t-text-body-line": "1.6",
        },
      ],
    ]),
  );
  assert.throws(
    () =>
      checkOnScale([
        ["focus", { "--t-text-meta-size": "0.8125rem" }],
        ["facet-dark", { "--t-space-md": "10px", "--t-motion-duration-move": "520ms" }],
      ]),
    (error) =>
      /3 public role value\(s\) off their scale/.test(error.message) &&
      /--t-text-meta-size is 0\.8125rem in focus, off the text scale/.test(error.message) &&
      /--t-space-md is 10px in facet-dark, off the space scale/.test(error.message) &&
      /--t-motion-duration-move is 520ms in facet-dark, off the duration scale/.test(error.message),
  );
});

test("the build fails when a role or a mode moves a value off its scale", (t) => {
  const role = buildWith(t, "tokens/roles/foundation.tokens.json", (source) => {
    source.radius.panel.$value = { value: 10, unit: "px" };
  });
  assert.equal(role.status, 1, role.stderr);
  assert.match(role.stderr, /--t-radius-panel is 10px in facet-dark, off the radius scale/);
  const mode = buildWith(t, "tokens/modes/focus.tokens.json", (source) => {
    source.text.meta.size.$value = { value: 0.8125, unit: "rem" };
  });
  assert.equal(mode.status, 1, mode.stderr);
  assert.match(mode.stderr, /--t-text-meta-size is 0\.8125rem in focus, off the text scale/);
});

test("the unused-primitive gate names every primitive no token refers to", () => {
  const sources = [{ a: { $value: "{ref.space.12}" }, b: { $ref: "#/ref/color/slate/16/$value" } }];
  assert.doesNotThrow(() => checkUnusedPrimitives(["ref.space.12", "ref.color.slate.16"], sources));
  assert.throws(
    () => checkUnusedPrimitives(["ref.space.12", "ref.space.20"], sources),
    /1 primitive\(s\) that no token refers to; remove them from primitives\.tokens\.json: ref\.space\.20\./,
  );
});

test("the build fails on a primitive that no token reads", (t) => {
  const result = buildWith(t, "tokens/primitives.tokens.json", (source) => {
    source.ref.space["36"] = {
      $type: "dimension",
      $value: { value: 36, unit: "px" },
      $description: "An unused step.",
    };
  });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /primitive\(s\) that no token refers to.*ref\.space\.36/);
});
