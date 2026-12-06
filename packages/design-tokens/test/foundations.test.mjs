import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import { measure, withPage } from "./browser.mjs";
import { readJSON } from "../scripts/resolve.mjs";
import { readBuiltStyles } from "../../../scripts/read-built-styles.mjs";
import { breakpoints, containerQueries, containers, mediaQueries } from "../dist/tokens.js";

const dtcg = readJSON(new URL("../dist/tokens.dtcg.json", import.meta.url));
const root = new URL("../../../", import.meta.url);
const stylesheets = ["base.css", "patterns.css", "shell.css", "layout.css", "states.css"].map(
  (name) => [name, readFileSync(new URL(`src/facet/styles/${name}`, root), "utf8")],
);
const baselineUrl = new URL("./fixtures/foundation-literals.baseline.json", import.meta.url);

const roles = dtcg["facet-dark"];
const role = (group, name) => roles[group][name];
const px = (token) => token.$value.value * (token.$value.unit === "rem" ? 16 : 1);
const constants = (name) =>
  readJSON(new URL(`../tokens/constants/${name}.tokens.json`, import.meta.url));

// Property groups whose raw lengths, durations and layers belong to a foundation role.
const categories = {
  spacing: /^(padding|margin|gap|row-gap|column-gap)(-[a-z]+)*$/,
  radius: /^border-radius$/,
  shadow: /^box-shadow$/,
  border: /^border(-(top|right|bottom|left|block|inline)(-(start|end))?)?$/,
  layer: /^z-index$/,
  motion: /^(animation|animation-delay|transition|transition-delay|transition-duration)$/,
};

/** Every declaration of a stylesheet as [property, value], comments removed. */
function declarations(css) {
  const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
  return [...code.matchAll(/(?<![\w-])([a-z-]+)\s*:([^;{}]*)(?=[;}])/g)].map(
    ([, property, value]) => [property, value],
  );
}

/** Raw literals that bypass a role: non-zero lengths, any duration, any numeric z-index. */
function literals(property, value) {
  const found = [];
  const stripped = value.replace(/"[^"]*"/g, "");
  if (categories.layer.test(property)) {
    if (/^\s*-?\d+\s*$/.test(stripped)) found.push(stripped.trim());
    return found;
  }
  const pattern = categories.motion.test(property)
    ? /(?<![\w.#-])\d*\.?\d+(?:ms|s)\b/g
    : /(?<![\w.#-])-?\d*\.?\d+px\b/g;
  for (const match of stripped.matchAll(pattern)) {
    if (!/^-?0*\.?0+px$/.test(match[0])) found.push(match[0]);
  }
  return found;
}

function inventory() {
  const result = {};
  for (const [name, css] of stylesheets) {
    const counts = {};
    for (const [property, value] of declarations(css)) {
      if (property.startsWith("--")) continue;
      const category = Object.keys(categories).find((key) => categories[key].test(property));
      if (!category) continue;
      const count = literals(property, value).length;
      if (count) counts[category] = (counts[category] ?? 0) + count;
    }
    result[name] = counts;
  }
  return result;
}

test("raw spacing, radius, shadow, border, layer and motion literals stay within the baseline", () => {
  const actual = inventory();
  if (process.env.UPDATE_FOUNDATION_BASELINE) {
    writeFileSync(baselineUrl, `${JSON.stringify(actual, null, 2)}\n`);
    return;
  }
  const baseline = readJSON(baselineUrl);
  assert.deepEqual(Object.keys(actual).sort(), Object.keys(baseline).sort());
  for (const [file, counts] of Object.entries(actual)) {
    for (const category of new Set([...Object.keys(counts), ...Object.keys(baseline[file])])) {
      const now = counts[category] ?? 0;
      const allowed = baseline[file][category] ?? 0;
      assert.ok(
        now <= allowed,
        `${file}: ${now} raw ${category} literals, baseline ${allowed}. Use a role token from tokens.css.`,
      );
      assert.ok(
        now >= allowed,
        `${file}: ${now} raw ${category} literals, baseline ${allowed}. Lower the baseline in foundation-literals.baseline.json.`,
      );
    }
  }
});

test("the literal scan finds what component CSS must not contain", () => {
  const css = `.a { padding: 8px 0 12px; z-index: 70; gap: var(--t-space-gap-sm);
    box-shadow: inset 0 0 0 1px red; transition: opacity 120ms; margin: -6px; z-index: auto; }`;
  const found = declarations(css).flatMap(([property, value]) => literals(property, value));
  assert.deepEqual(found, ["8px", "12px", "70", "1px", "120ms", "-6px"]);
});

test("component media queries use only the breakpoints the tokens define", () => {
  const allowed = new Set(Object.values(mediaQueries));
  const used = new Set();
  for (const [name, css] of stylesheets) {
    for (const [, query] of css.matchAll(/@media\s*\((m(?:in|ax)-width:\s*\d+px)\)/g)) {
      used.add(`${name} (${query})`);
      assert.ok(allowed.has(`(${query})`), `${name}: (${query}) is not a token breakpoint`);
    }
  }
  assert.ok(used.size > 0);
});

test("the breakpoints are exported as constants and match their sources", () => {
  assert.deepEqual(
    Object.keys(constants("breakpoint").breakpoint).filter((n) => !n.startsWith("$")),
    ["medium", "wide"],
  );
  assert.deepEqual(breakpoints, { medium: 768, wide: 1024 });
  assert.equal(mediaQueries.belowMedium, "(max-width: 767px)");
  assert.equal(mediaQueries.atLeastMedium, "(min-width: 768px)");
  assert.equal(mediaQueries.atLeastWide, "(min-width: 1024px)");
  // Breakpoints are no CSS tokens: a custom property cannot appear in a media query.
  assert.ok(!Object.hasOwn(roles, "breakpoint"));
});

test("the space, text, radius and motion roles are the steps of the contract", () => {
  const values = (group) =>
    Object.fromEntries(Object.entries(roles[group]).map(([name, token]) => [name, px(token)]));
  assert.deepEqual(values("space"), {
    "2xs": 2,
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    "2xl": 32,
    "3xl": 48,
  });
  assert.deepEqual(
    Object.fromEntries(Object.entries(roles.text).map(([name, { size }]) => [name, px(size)])),
    { meta: 12, base: 14, body: 16, heading: 20, title: 28, display: 40, figure: 64 },
  );
  assert.deepEqual(values("radius"), { control: 6, panel: 12, sheet: 18, pill: 9999 });
  assert.deepEqual(
    Object.fromEntries(
      Object.entries(roles.motion.duration).map(([name, token]) => [name, token.$value.value]),
    ),
    { hit: 120, enter: 240, move: 360 },
  );
  assert.deepEqual(Object.keys(roles.motion.ease).sort(), ["out", "spring"]);
});

test("the layer roles are ordered from the page up to the toast", () => {
  const order = ["raised", "sticky", "dropdown", "modal", "toast"];
  assert.deepEqual(Object.keys(roles.layer).sort(), [...order].sort());
  const values = order.map((name) => role("layer", name).$value);
  assert.deepEqual(
    values,
    [...values].sort((a, b) => a - b),
  );
  assert.equal(new Set(values).size, values.length);
});

test("Chromium computes reduced motion, focus mode and layers for the foundation roles", () => {
  const css = readBuiltStyles().toString("utf8");
  const names = [
    "--t-space-md",
    "--t-space-2xs",
    "--t-motion-duration-hit",
    "--t-motion-duration-move",
    "--t-motion-stagger",
    "--t-motion-scale-press",
    "--t-layer-modal",
    "--t-radius-control",
    "--t-size-hairline",
    "--t-text-meta-size",
    "--t-text-base-size",
    "--t-text-body-size",
  ];
  const { results } = measure(css, names);
  const at = (motion, scope) => results[motion][scope].values;

  assert.equal(at("full", "shell-full")["--t-space-md"], "12px");
  assert.equal(at("full", "shell-full")["--t-space-2xs"], "2px");
  assert.equal(at("full", "shell-full")["--t-layer-modal"], "400");
  assert.equal(at("full", "default")["--t-radius-control"], "6px");
  assert.equal(at("full", "default")["--t-size-hairline"], "1px");

  assert.equal(at("full", "shell-full")["--t-motion-stagger"], "24ms");
  assert.equal(at("full", "shell-full")["--t-motion-scale-press"], "0.97");
  assert.equal(at("full", "shell-full")["--t-motion-duration-move"], "360ms");
  // Reduced motion: the shell attribute and the browser preference both remove movement.
  assert.equal(at("full", "shell-reduced")["--t-motion-stagger"], "0ms");
  assert.equal(at("full", "shell-reduced")["--t-motion-scale-press"], "1");
  assert.equal(at("full", "shell-reduced")["--t-motion-duration-move"], "0ms");
  assert.equal(at("full", "shell-reduced")["--t-motion-duration-hit"], "0ms");
  for (const scope of ["root", "default", "shell-full"]) {
    assert.equal(at("reduce", scope)["--t-motion-stagger"], "0ms", scope);
    assert.equal(at("reduce", scope)["--t-motion-scale-press"], "1", scope);
    // The browser preference keeps entrances and movements as a short fade.
    assert.equal(at("reduce", scope)["--t-motion-duration-hit"], "0ms", scope);
    assert.equal(at("reduce", scope)["--t-motion-duration-move"], "120ms", scope);
  }
  // Focus mode moves meta and base text up one step and leaves body text alone.
  const size = (scope, name) => at("full", scope)[`--t-text-${name}-size`];
  assert.deepEqual(
    ["meta", "base", "body"].map((name) => size("shell-full", name)),
    ["0.75rem", "0.875rem", "1rem"],
  );
  assert.deepEqual(
    ["meta", "base", "body"].map((name) => size("focus", name)),
    ["0.875rem", "1rem", "1rem"],
  );
});

test("Chromium resolves component spacing tokens to the role they point at, in nested scopes", async () => {
  const css = readBuiltStyles().toString("utf8");
  const html = `<!doctype html><meta charset="utf-8"><style>${css}</style>
    <div class="t-app">
      <div class="t-shell"><div id="shell"></div>
        <div data-t-theme="facet" data-t-mode="light"><div id="nested"></div></div>
      </div>
    </div>`;
  const pairs = [
    ["--t-btn-gap", "--t-space-sm"],
    ["--t-input-padding-inline", "--t-space-md"],
  ];
  await withPage(html, {}, async (browser) => {
    const values = await browser.evaluate(`(() => {
      const read = (id, name) =>
        getComputedStyle(document.getElementById(id)).getPropertyValue(name).trim();
      const ids = ["shell", "nested"];
      const names = ${JSON.stringify(pairs.flat())};
      return Object.fromEntries(ids.map((id) => [id, Object.fromEntries(names.map((n) => [n, read(id, n)]))]));
    })()`);
    for (const [component, target] of pairs) {
      for (const scope of ["shell", "nested"]) {
        assert.ok(values[scope][component], `${scope} ${component}`);
        assert.equal(values[scope][component], values[scope][target], `${scope} ${component}`);
      }
    }
  });
});

test("container queries use only the container scale the tokens define", () => {
  const allowed = new Set(Object.values(containerQueries));
  const used = new Set();
  for (const [name, css] of stylesheets) {
    for (const [, query] of css.matchAll(/@container\s*\((m(?:in|ax)-width:\s*\d+px)\)/g)) {
      used.add(`(${query})`);
      assert.ok(allowed.has(`(${query})`), `${name}: (${query}) is not a container class`);
    }
  }
  assert.ok(used.size >= 4, "the layout stylesheets use the container scale");
});

test("the container scale reuses the breakpoint widths and the width roles resolve", () => {
  assert.deepEqual(Object.keys(containers), ["small", "medium", "wide"]);
  for (const name of ["medium", "wide"]) assert.equal(containers[name], breakpoints[name]);
  assert.equal(containers.small, 480);
  const width = Object.fromEntries(
    Object.entries(roles.layout.width).map(([name, token]) => [name, px(token)]),
  );
  assert.deepEqual(width, { text: 768, reading: 1120, max: 1600 });
  assert.equal(px(roles.layout["chrome-height"]), 64);
});
