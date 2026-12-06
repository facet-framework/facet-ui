import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { measure, themes, withPage } from "./browser.mjs";
import { readJSON } from "../scripts/resolve.mjs";
import { readBuiltStyles } from "../../../scripts/read-built-styles.mjs";
import { paintedValue, srgbPaintedValue } from "../scripts/colour.mjs";

// The computed values before the colour roles, frozen in every scope. The fixture's shell scopes
// were measured at comfortable spacing and its nested scopes in the paper palette; a nested
// scope here switches to FACET light.
const fixture = readJSON(new URL("./fixtures/legacy-computed.json", import.meta.url));
const design = readJSON(new URL("./fixtures/design-palette.json", import.meta.url));
const targetName = (entry) => (typeof entry === "string" ? entry : entry.alias);
const baselineScopes = {
  "shell-full": "comfortable-full",
  "shell-reduced": "comfortable-reduced",
  "nested-reduced": "nested-compact-reduced",
};
const baselineScope = (scope) => baselineScopes[scope] ?? scope;

// The theme and mode whose roles each measured scope sees; root carries no theme.
function themeModeOf(scope) {
  if (scope === "root") return undefined;
  if (themes.includes(scope)) return scope;
  if (scope.startsWith("nested")) return "facet-light";
  return "facet-dark";
}

// The frozen values of one scope. A nested scope takes the values that differ between the
// two FACET modes from the frozen FACET light scope, and the rest from its own baseline.
function frozenValues(motion, scope) {
  const baseline = fixture.results[motion][baselineScope(scope)];
  if (!scope.startsWith("nested")) return baseline;
  const { "facet-dark": dark, "facet-light": light } = fixture.results[motion];
  const values = { ...baseline.values };
  for (const [name, value] of Object.entries(light.values)) {
    if (value !== dark.values[name]) values[name] = value;
  }
  // The fixture's reduced nested scope was measured at compact spacing; spacing has one scale.
  if (scope === "nested-reduced") {
    const { nested } = fixture.results[motion];
    for (const name of Object.keys(values)) {
      if (/^--t-(?:s|fs)-\d+$/.test(name)) values[name] = nested.values[name];
    }
    const sample = {
      ...nested.sample,
      "transition-duration": baseline.sample["transition-duration"],
    };
    return { ...baseline, values, sample };
  }
  return { ...baseline, values };
}

// The frozen values are sRGB (hex, rgb(), rgba()) and the build emits oklch(): each colour in a
// value is compared as the 8-bit pixel and alpha it paints.
// A length in rem is compared in pixels, at the browser's 16 px.
const painted = (text) =>
  text
    .replace(
      /oklch\([^)]*\)|rgba?\([^)]*\)|#[\da-f]{6}(?:[\da-f]{2})?\b/gi,
      (colour) => paintedValue(colour) ?? srgbPaintedValue(colour) ?? colour,
    )
    .replace(/^(-?[\d.]+)rem$/, (_, amount) => `${Number(amount) * 16}px`);
const paintedValues = (values) =>
  Object.fromEntries(Object.entries(values).map(([name, value]) => [name, painted(value)]));

const rgb = (hex) => {
  assert.match(hex, /^#[\da-f]{6}$/, "sample colours are opaque");
  return `rgb(${hex
    .slice(1)
    .match(/../g)
    .map((channel) => Number.parseInt(channel, 16))
    .join(", ")})`;
};

/**
 * What each legacy name must compute to: unchanged, unless the approved colour design gives
 * its target role a new value, or its migration entry declares the change in `valueChange`.
 */
function expectedValues(scope, baseline, migration, measured) {
  const themeMode = themeModeOf(scope);
  const values = { ...baseline.values };
  const roles = themeMode ? design.sets[themeMode] : {};
  for (const [old, entry] of Object.entries(migration)) {
    const target = targetName(entry);
    if (target && Object.hasOwn(roles, target)) values[old] = roles[target];
    // A declared change: the legacy name follows its target to the new value.
    if (target && entry.valueChange) values[old] = measured[target];
    // Focus mode moves only meta and base text up one step; a legacy size follows its role,
    // and the roles themselves are checked below.
    if (scope.endsWith("focus") && /^--t-text-[a-z]+-size$/.test(target ?? "")) {
      values[old] = measured[target];
    }
    // A name that became internal is reported by the codemod; no alias keeps it.
    if (entry.report && !entry.uiStyle) values[old] = "";
  }
  return values;
}

// The legacy names the sample element reads, by property (see browser.mjs).
const sampleTokens = {
  "font-size": "--t-fs-15",
  padding: "--t-s-3",
  "border-radius": "--t-r-ctl",
  "transition-duration": "--t-dur-enter",
};

function expectedSample(scope, baseline, values, migration) {
  const themeMode = themeModeOf(scope);
  const sample = { ...baseline.sample };
  // A declared value change reaches every property that reads the legacy name.
  for (const [property, token] of Object.entries(sampleTokens)) {
    if (migration[token]?.valueChange) sample[property] = painted(values[token]);
  }
  if (!themeMode) return sample;
  const roles = design.sets[themeMode];
  return {
    ...sample,
    color: rgb(roles["--t-fg-default"]),
    "background-color": rgb(roles["--t-bg-ground"]),
  };
}

test("Chromium computes every legacy name to its frozen or its approved value in every scope", (t) => {
  const css = readBuiltStyles().toString("utf8");
  const migration = readJSON(new URL("../dist/migration.json", import.meta.url));
  const { tokenNames, shellNames } = fixture;
  const names = [...new Set([...tokenNames, ...shellNames])].sort();
  assert.equal(
    tokenNames.length,
    69,
    "Frozen inventory of declarations in the baseline tokens.css",
  );
  const legacy = names.map((name) => [name, migration[name] ?? name]);
  const unchanged = tokenNames.filter((name) => !Object.hasOwn(migration, name));
  assert.deepEqual(unchanged, ["--t-series-1", "--t-series-2", "--t-series-3", "--t-series-4"]);
  const legacyMigration = Object.fromEntries(legacy);

  const paired = legacy.filter(([, entry]) => targetName(entry));
  const targetNames = [...new Set(paired.map(([, entry]) => targetName(entry)))];
  const { browser, results } = measure(css, [...names, ...targetNames], targetNames);
  const changed = {};
  const expectedChanged = {};
  for (const [motion, scopes] of Object.entries(results)) {
    for (const [scope, measured] of Object.entries(scopes)) {
      const { roles } = measured;
      const all = paintedValues(measured.values);
      const values = Object.fromEntries(names.map((name) => [name, all[name]]));
      const sample = paintedValues(measured.sample);
      const baseline = frozenValues(motion, scope);
      const expected = paintedValues(
        Object.fromEntries(
          Object.entries(expectedValues(scope, baseline, legacyMigration, measured.values)).filter(
            ([name]) => names.includes(name),
          ),
        ),
      );
      assert.deepEqual(values, expected, `${motion}/${scope} custom properties`);
      assert.deepEqual(
        sample,
        paintedValues(expectedSample(scope, baseline, expected, legacyMigration)),
        `${motion}/${scope} sample styles`,
      );
      if (scope.endsWith("focus")) {
        const size = (role) => painted(measured.values[`--t-text-${role}-size`]);
        assert.deepEqual(
          ["meta", "base", "body", "heading"].map(size),
          ["14px", "16px", "16px", "20px"],
          `${motion}/${scope} focus sizes`,
        );
      }
      if (scope.startsWith("nested")) {
        assert.ok(roles, `Missing nested roles in ${motion}/${scope}`);
        for (const [old, entry] of paired) {
          // The shell measures its bars into the chrome height; --t-head-h stays the head's 64 px.
          if (old === "--t-head-h" && scope !== "nested") continue;
          assert.equal(painted(roles[targetName(entry)]), values[old], `${motion}/${scope} ${old}`);
        }
      }
      if (!themeModeOf(scope)?.startsWith("facet")) continue;
      const themeMode = themeModeOf(scope);
      const diff = (source) =>
        tokenNames.filter((name) => source[name] !== painted(baseline.values[name])).sort();
      changed[themeMode] = [...new Set([...(changed[themeMode] ?? []), ...diff(values)])].sort();
      expectedChanged[themeMode] = [
        ...new Set([...(expectedChanged[themeMode] ?? []), ...diff(expected)]),
      ].sort();
    }
  }

  // No silent change: the names whose value changed are exactly those the design changed.
  assert.deepEqual(changed, expectedChanged);
  assert.ok(changed["facet-dark"].length > 0 && changed["facet-light"].length > 0);
  // Every name whose value changed outside the colour design declares it.
  const declared = tokenNames.filter((name) => legacyMigration[name]?.valueChange);
  assert.ok(declared.length > 0);
  for (const [themeMode, list] of Object.entries(changed)) {
    t.diagnostic(`${themeMode}: ${list.length} legacy names changed value: ${list.join(", ")}`);
  }
  const scopeCount = Object.values(results).reduce(
    (count, scopes) => count + Object.keys(scopes).length,
    0,
  );
  t.diagnostic(`${browser}: ${tokenNames.length} legacy names × ${scopeCount} scopes.`);
});

test("Chromium resolves app decoration without generated or app compatibility aliases", () => {
  const css = readBuiltStyles().toString("utf8");
  const aliases = readFileSync(new URL("../dist/tokens-deprecated.css", import.meta.url), "utf8");
  const decoration = ["glow", "dots"];
  const names = decoration.map((name) => `--facet-app-${name}`);
  const withoutAliases = css.replace(aliases, "");
  const { results } = measure(withoutAliases, names);
  for (const [motion, scopes] of Object.entries(results)) {
    for (const [scope, { values }] of Object.entries(scopes)) {
      const expected = frozenValues(motion, scope).values;
      for (const name of decoration) {
        assert.equal(
          painted(values[`--facet-app-${name}`]),
          painted(expected[`--t-${name}`]),
          `${motion}/${scope} ${name}`,
        );
      }
    }
  }
});

test("Chromium resolves every standalone Classic name to its pre-migration value", async () => {
  const referenceCss = readFileSync(
    new URL("./fixtures/classic-origin-main.css.txt", import.meta.url),
    "utf8",
  );
  const classic = readFileSync(new URL("../dist/tokens-classic.css", import.meta.url), "utf8");
  const compatibility = readJSON(new URL("../tokens/classic-compatibility.json", import.meta.url));
  const migration = readJSON(new URL("../dist/migration.json", import.meta.url));
  const roles = Object.keys(compatibility);
  // Every Classic name that a codemod rewrites to a compatibility role.
  const oldNames = Object.entries(migration)
    .filter(
      ([name, entry]) =>
        !name.startsWith("--t-") &&
        !name.startsWith("$") &&
        [targetName(entry), ...Object.values(entry.candidates ?? {})].some((target) =>
          roles.includes(target),
        ),
    )
    .map(([name]) => name);
  assert.ok(oldNames.length > 20, `${oldNames.length} Classic names`);
  const currentCss = readBuiltStyles().toString("utf8");
  const computed = (css, names) =>
    withPage(`<!doctype html><style>${css}</style><body>`, {}, (browser) =>
      browser.evaluate(`(() => {
      const style = getComputedStyle(document.documentElement);
      return ${JSON.stringify(names)}.map((name) => style.getPropertyValue(name).trim());
    })()`),
    );
  const expected = await computed(referenceCss, oldNames);
  assert.ok(expected.every(Boolean), "All original Classic properties resolve in Chromium");
  const values = await computed(`${currentCss}\n${classic}`, [...roles, ...oldNames]);
  for (const [index, role] of roles.entries()) {
    assert.ok(values[index], `${role} resolves in a Classic page`);
  }
  // A Classic name keeps its value unless its migration entry declares the change.
  const changed = [];
  for (const [index, name] of oldNames.entries()) {
    const actual = painted(values[roles.length + index]);
    if (actual === painted(expected[index])) continue;
    changed.push(name);
    assert.ok(
      migration[name].valueChange,
      `${name}: ${expected[index]} → ${values[roles.length + index]}`,
    );
  }
  assert.ok(changed.length < oldNames.length);
});
