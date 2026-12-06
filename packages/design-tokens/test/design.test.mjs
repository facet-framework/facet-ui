import assert from "node:assert/strict";
import { test } from "node:test";
import { computeRoleColours, themes } from "./browser.mjs";
import { readJSON } from "../scripts/resolve.mjs";
import { readBuiltStyles } from "../../../scripts/read-built-styles.mjs";
import { paintedValue } from "../scripts/colour.mjs";
import { resolvedTokens, resolvedTokensSrgb } from "../dist/tokens.js";

// The approved colour design: every role's sRGB value per theme and mode.
const design = readJSON(new URL("./fixtures/design-palette.json", import.meta.url));

// Component colour tokens point at a role or at an internal colour; the approved design names
// the public roles, not them.
const internal = readJSON(new URL("../dist/internal/tokens.dtcg.json", import.meta.url));
const componentColours = readJSON(
  new URL("../tokens/internal/component-color.tokens.json", import.meta.url),
);
const componentReferences = new Map(
  Object.entries(componentColours).flatMap(([component, tokens]) =>
    Object.entries(tokens).map(([key, token]) => [
      `--t-${component}-${key}`,
      `--t-${token.$value.slice(1, -1).replaceAll(".", "-")}`,
    ]),
  ),
);
// The sRGB value of every internal and public colour per mode, by CSS name.
const internalHexes = Object.fromEntries(
  Object.entries(internal).map(([themeMode, tree]) => {
    const flat = {};
    const walk = (group, path) => {
      for (const [key, entry] of Object.entries(group)) {
        if (key.startsWith("$")) continue;
        if (!("$value" in entry)) walk(entry, [...path, key]);
        else if (entry.$type === "color") {
          const { hex, alpha = 1 } = entry.$value;
          const byte = Math.round(alpha * 255);
          flat[`--t-${[...path, key].join("-")}`] =
            byte === 255 ? hex : `${hex}${byte.toString(16).padStart(2, "0")}`;
        }
      }
    };
    walk(tree, []);
    return [themeMode, flat];
  }),
);
const internalHex = (themeMode, name) => internalHexes[themeMode][name];

test("the approved design names exactly the public colour roles the build emits", () => {
  assert.deepEqual(Object.keys(design.sets).sort(), [...themes].sort());
  const dtcg = readJSON(new URL("../dist/tokens.dtcg.json", import.meta.url));
  for (const themeMode of themes) {
    const colourRoles = [];
    const walk = (group, path) => {
      for (const [key, entry] of Object.entries(group)) {
        if (entry.$type === "color") colourRoles.push(`--t-${[...path, key].join("-")}`);
        else if (!("$value" in entry)) walk(entry, [...path, key]);
      }
    };
    walk(dtcg[themeMode], []);
    assert.deepEqual(colourRoles.sort(), Object.keys(design.sets[themeMode]).sort(), themeMode);
  }
});

test("every component colour token resolves to the colour it points at, in every mode", () => {
  assert.ok(componentReferences.size > 0);
  for (const themeMode of themes) {
    for (const [name, role] of componentReferences) {
      if (role.startsWith("--t-shadow-")) continue;
      const expected = design.sets[themeMode][role] ?? internalHex(themeMode, role);
      assert.ok(expected, `${name} points at ${role}, which is no colour`);
      assert.equal(internalHex(themeMode, name), expected, name);
    }
  }
});

test("the colour primitives are the approved ramps, named by tone", () => {
  const { ref } = readJSON(new URL("../tokens/primitives.tokens.json", import.meta.url));
  const ramps = Object.fromEntries(
    Object.entries(ref.color).map(([ramp, tones]) => [
      ramp,
      Object.fromEntries(Object.entries(tones).map(([tone, token]) => [tone, token.$value.hex])),
    ]),
  );
  assert.deepEqual(ramps, design.primitives);
  for (const tones of Object.values(ref.color)) {
    for (const [tone, token] of Object.entries(tones)) {
      // Gamut mapping keeps the requested lightness within about one point.
      const lightness = token.$value.components[0] * 100;
      assert.ok(Math.abs(lightness - Number(tone)) < 1.5, token.$description);
    }
  }
});

test("the build resolves every colour role to the approved value", () => {
  for (const [themeMode, roles] of Object.entries(design.sets)) {
    for (const [name, value] of Object.entries(roles)) {
      assert.equal(paintedValue(resolvedTokens[themeMode][name]), value, `${themeMode} ${name}`);
      assert.equal(resolvedTokensSrgb[themeMode][name], value, `${themeMode} ${name}`);
    }
  }
});

test("Chromium paints every colour role, emitted as oklch(), as the approved value in every theme", (t) => {
  const css = readBuiltStyles().toString("utf8");
  const { browser, results } = computeRoleColours(css, design.sets);
  let count = 0;
  for (const [themeMode, roles] of Object.entries(design.sets)) {
    for (const name of Object.keys(roles)) {
      const { computed, actual, expected } = results[themeMode][name];
      assert.match(computed, /^oklch\(/, `${themeMode} ${name}`);
      assert.equal(actual, expected, `${themeMode} ${name}`);
      count += 1;
    }
  }
  const perSet = Object.values(design.sets).map((roles) => Object.keys(roles).length);
  t.diagnostic(
    `${browser}: ${perSet[0]} roles × ${perSet.length} sets = ${count} painted colours.`,
  );
});

test("only field and control outlines draw in border-strong; buttons and decoration use border-default", () => {
  const css = readBuiltStyles()
    .toString("utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  // A rule draws in border-strong when it reads the role or a component token that points at it.
  const strong = [
    "--t-border-strong",
    "--t-line-strong",
    ...[...componentReferences].filter(([, role]) => role === "--t-border-strong").map(([n]) => n),
  ];
  const reads = (value) =>
    [...value.matchAll(/var\((--t-[a-z0-9-]+)\)/g)].some(([, name]) => strong.includes(name));
  const selectors = new Set();
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const drawn = body.split(";").some((declaration) => {
      const [property, ...value] = declaration.split(":");
      return !property.trim().startsWith("--") && reads(value.join(":"));
    });
    if (drawn) selectors.add(selector.trim().replace(/\s+/g, " "));
  }
  // A button, a select and a chip are marked by their fill, label or chevron, so their edge is a
  // hairline. Text fields, the empty checkbox and the switch track have nothing inside that names
  // them as a control: their boundary keeps 3:1.
  assert.deepEqual([...selectors].sort(), [
    ".t-checkbox__face",
    ".t-input",
    ".t-search",
    ".t-search--hero",
    ".t-switch__track",
    ".t-textarea",
  ]);
});
