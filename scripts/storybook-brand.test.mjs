import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { resolvedTokensSrgb } from "@facet-tools/design-tokens";
import {
  cssColor,
  generate,
  managerCss,
  managerTheme,
  modes,
  publicPalette,
  roles,
  themeVariables,
} from "./storybook-brand.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const contract = JSON.parse(
  readFileSync(join(root, "packages/design-tokens/dist/public-tokens.json"), "utf8"),
);
const palette = (mode) => publicPalette(contract, resolvedTokensSrgb, mode);

/** Every colour of the public contract in one FACET mode, as `cssColor` writes it. */
function tokenColours(mode) {
  return new Set(
    Object.values(palette(mode))
      .filter((value) => /^#[0-9a-f]{6,8}$/i.test(value))
      .map(cssColor),
  );
}

const colourPattern = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi;

test("cssColor writes opaque colours as hex and translucent ones as rgba", () => {
  assert.equal(cssColor("#0B0D12"), "#0b0d12");
  assert.equal(cssColor("#0b0d12ff"), "#0b0d12");
  assert.equal(cssColor("#ff800040"), "rgba(255, 128, 0, 0.251)");
  assert.throws(() => cssColor("red"), /Colour without hex/);
  assert.throws(() => cssColor(undefined), /Colour without hex/);
});

test("the brand reads only the public token contract", () => {
  assert.throws(() => publicPalette(contract, {}, "dark"), /no facet-dark palette/);
  assert.throws(
    () => publicPalette({ tokens: { "--t-missing": {} } }, resolvedTokensSrgb, "dark"),
    /--t-missing has no facet-dark value/,
  );
  const names = Object.keys(palette("dark"));
  assert.deepEqual(names, Object.keys(contract.tokens));
  assert.throws(() => roles({}, "dark"), /Missing public token --t-bg-ground/);
});

test("the theme of each mode sets every theme variable Storybook knows", async () => {
  const { themes } = await import("storybook/theming");
  const known = Object.keys(themes.light);
  for (const key of known) assert.ok(themeVariables.includes(key), `themeVariables lacks ${key}`);
  for (const mode of modes) {
    const theme = managerTheme(roles(palette(mode), mode), mode);
    for (const key of themeVariables) {
      assert.notEqual(theme[key], undefined, `${mode} theme leaves ${key} unset`);
      assert.notEqual(theme[key], "", `${mode} theme leaves ${key} empty`);
    }
    assert.equal(theme.base, mode);
    assert.equal(theme.brandTitle, "FACET Design System");
    assert.equal(theme.brandImage, `./brand/logo-${mode}.svg`);
  }
});

test("every colour of the theme and the manager CSS comes from the design tokens", () => {
  const role = Object.fromEntries(modes.map((mode) => [mode, roles(palette(mode), mode)]));
  for (const mode of modes) {
    const allowed = tokenColours(mode);
    const theme = managerTheme(role[mode], mode);
    const used = Object.values(theme)
      .filter((value) => typeof value === "string")
      .flatMap((value) => value.match(colourPattern) ?? []);
    assert.ok(used.length > 10, `${mode} theme uses too few colours to be checked`);
    for (const colour of used) {
      assert.ok(allowed.has(colour.toLowerCase()), `${mode} theme colour ${colour} is no token`);
    }
  }
  const css = managerCss(role);
  const [, dark, light] = css
    .split("\n")
    .slice(-3)
    .join("\n")
    .match(/\{([^}]*)\}\n.*\{([^}]*)\}/s);
  for (const [mode, block] of [
    ["dark", dark],
    ["light", light],
  ]) {
    const allowed = tokenColours(mode);
    for (const colour of block.match(colourPattern) ?? []) {
      assert.ok(
        allowed.has(colour.toLowerCase()),
        `${mode} manager CSS colour ${colour} is no token`,
      );
    }
  }
});

test("the generated brand leaves no Storybook default colour", () => {
  const output = mkdtempSync(join(tmpdir(), "facet-storybook-brand-"));
  try {
    generate(output);
    for (const file of ["brand.json", "manager.css", "static/favicon.svg"]) {
      assert.ok(existsSync(join(output, file)), `missing ${file}`);
    }
    for (const mode of modes) {
      assert.ok(existsSync(join(output, "static/brand", `logo-${mode}.svg`)));
      assert.ok(existsSync(join(output, "static/brand", `mark-${mode}.svg`)));
    }
    const text = ["brand.json", "manager.css", "static/favicon.svg"]
      .map((file) => readFileSync(join(output, file), "utf8"))
      .join("\n")
      .toLowerCase();
    // Storybook's pink, blue and gold defaults.
    for (const colour of ["#ff4785", "#029cfd", "#ffae00"]) {
      assert.ok(!text.includes(colour), `the brand still uses ${colour}`);
    }
  } finally {
    rmSync(output, { recursive: true, force: true });
  }
});
