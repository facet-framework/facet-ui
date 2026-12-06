import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { formatOklch, paintedValue, parseOklch } from "../scripts/colour.mjs";
import { composite, expandPairs, wcag } from "../scripts/contrast.mjs";
import { flatten, readJSON, resolve } from "../scripts/resolve.mjs";
import { readToken, resolvedTokens, resolvedTokensSrgb, tokens } from "../dist/tokens.js";

const packageRoot = new URL("../", import.meta.url);
const files = [
  "contrast.json",
  "internal",
  "internal/components.css",
  "internal/token-names.json",
  "internal/tokens.dtcg.json",
  "migration.json",
  "public-tokens.json",
  "tokens-classic.css",
  "tokens-deprecated.css",
  "tokens.css",
  "tokens.d.ts",
  "tokens.dtcg.json",
  "tokens.js",
];

function temporaryPackage(t) {
  const directory = mkdtempSync(join(tmpdir(), "facet-token-build-"));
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

test("resolves DTCG aliases, JSON Pointers, and nested values", () => {
  const result = resolve(
    flatten([
      {
        scale: {
          $type: "dimension",
          $root: { $value: { value: 4, unit: "px" }, $description: "Base spacing." },
          alias: { $value: "{scale}", $description: "Spacing alias." },
          pointer: { $ref: "#/scale/alias", $description: "Spacing pointer." },
        },
        size: {
          $type: "dimension",
          $value: { value: { $ref: "#/scale/pointer/$value/value" }, unit: "px" },
          $description: "Size by JSON Pointer.",
        },
      },
    ]),
  );
  for (const path of ["scale.alias", "scale.pointer", "size"]) {
    assert.deepEqual(result.get(path).$value, { value: 4, unit: "px" });
  }
  assert.throws(
    () =>
      resolve(
        flatten([
          {
            a: { $type: "number", $value: "{b}", $description: "First number." },
            b: { $type: "number", $value: "{a}", $description: "Second number." },
          },
        ]),
      ),
    /Circular token reference: a → b → a/,
  );
});

test("the build fails with the reference and owning token when a target is missing", (t) => {
  const directory = temporaryPackage(t);
  const path = join(directory, "tokens/roles/facet-light.tokens.json");
  const source = readJSON(path);
  source.bg.ground.$value = "{ref.color.absent}";
  writeFileSync(path, JSON.stringify(source));
  const result = runBuild(directory);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /Missing token reference "ref.color.absent" from "bg.ground"/);
});

test("the build rejects malformed resolved values with their token paths", (t) => {
  const directory = temporaryPackage(t);
  const path = join(directory, "tokens/roles/foundation.tokens.json");
  const source = readJSON(path);
  const cases = [
    ["dimension", '"ref.radius.6px"'],
    ["dimension", '{"value":1e999,"unit":"px"}'],
    ["dimension", '{"value":6,"unit":"vh"}'],
    ["duration", '{"value":120,"unit":"px"}'],
    ["duration", '{"value":-1,"unit":"ms"}'],
    ["number", '"NaN"'],
    ["number", "1e999"],
    ["color", '{"colorSpace":"oklch","components":[0,0,"none"],"hex":"#broken"}'],
    ["color", '{"colorSpace":"oklch","components":[0,0,0],"hex":"#000000","alpha":2}'],
    ["fontFamily", '["system-ui",42]'],
    ["fontFamily", "[]"],
    ["fontWeight", "0"],
    ["fontWeight", '"heavyish"'],
    ["cubicBezier", "[0.2,0.3,0.4]"],
    ["cubicBezier", "[0.2,0.3,1.1,0.7]"],
    ["shadow", "[]"],
    ["shadow", '{"offsetX":{"value":0,"unit":"px"}}'],
  ];
  for (const [type, value] of cases) {
    source.radius.control.$type = type;
    source.radius.control.$value = "REPLACE_VALUE";
    writeFileSync(
      path,
      JSON.stringify(source).replace('"REPLACE_VALUE"', () => value),
    );
    const result = runBuild(directory);
    assert.equal(result.status, 1, `${type} ${value}: ${result.stderr}`);
    assert.ok(
      result.stderr.includes(`Invalid ${type} value for token "radius.control".`),
      result.stderr,
    );
  }
});

test("the build rejects broken CSS markers even in structurally valid values", (t) => {
  const directory = temporaryPackage(t);
  const path = join(directory, "tokens/primitives.tokens.json");
  const source = readJSON(path);
  for (const marker of ["undefined", "NaN", "[object Object]"]) {
    source.ref.font.sans.$value = [marker];
    writeFileSync(path, JSON.stringify(source));
    const result = runBuild(directory);
    assert.equal(result.status, 1, result.stderr);
    // Primitives are resolved into the roles: the message names the role that reads one.
    assert.ok(result.stderr.includes('Invalid CSS value for "font.sans"'), result.stderr);
    assert.ok(result.stderr.includes(marker), result.stderr);
  }
});

test("reported migration entries reject a rewrite target", (t) => {
  const directory = temporaryPackage(t);
  const path = join(directory, "migration.source.json");
  const source = readJSON(path);
  source["--t-glow"].alias = "--t-bg-ground";
  source["--t-glow"].candidates = { background: "--t-bg-ground" };
  writeFileSync(path, JSON.stringify(source));
  const result = runBuild(directory);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /Invalid migration entry for "--t-glow"/);
});

test("fresh and repeated builds match all distribution artifacts byte for byte", (t) => {
  const directory = temporaryPackage(t);
  for (let run = 0; run < 2; run += 1) {
    const result = runBuild(directory);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(readdirSync(join(directory, "dist"), { recursive: true }).sort(), files);
    for (const name of files) {
      assert.deepEqual(
        name === "internal" ? undefined : readFileSync(join(directory, "dist", name)),
        name === "internal" ? undefined : readFileSync(new URL(`dist/${name}`, packageRoot)),
        name,
      );
    }
  }
});

test("the migration covers every legacy name and its targets resolve", () => {
  const { tokenNames } = readJSON(new URL("test/fixtures/legacy-computed.json", packageRoot));
  const migration = readJSON(new URL("dist/migration.json", packageRoot));
  const aliases = readFileSync(new URL("dist/tokens-deprecated.css", packageRoot), "utf8");
  // A legacy name either kept its public name or has a migration entry; a public name never
  // triggers the deprecation check.
  for (const name of tokenNames) {
    assert.ok(Object.hasOwn(tokens, name) !== Object.hasOwn(migration, name), name);
  }
  for (const name of Object.keys(tokens)) assert.ok(!Object.hasOwn(migration, name), name);
  // Tokens that nothing reads, mapped in the migration map.
  const retired = {
    "--t-focus-offset-fine": "--t-focus-ring-offset",
    "--t-focus-offset-wide": "--t-focus-ring-offset",
    "--t-interactive-lift": null,
    "--t-linechart-axis-baseline-offset": null,
  };
  for (const [name, replacement] of Object.entries(retired)) {
    assert.ok(!Object.hasOwn(tokens, name), `${name} is not emitted as a token`);
    if (replacement) assert.equal(migration[name], replacement, name);
    else assert.deepEqual(Object.keys(migration[name]), ["report"], name);
  }
  assert.deepEqual(
    Object.keys(migration).filter((name) => name.startsWith("--text-")),
    [
      "--text-base",
      "--text-body",
      "--text-caption",
      "--text-display",
      "--text-hero",
      "--text-label",
      "--text-lead",
      "--text-meta",
      "--text-micro",
      "--text-title",
    ],
  );
  assert.deepEqual(
    Object.keys(migration).filter((name) => !/^(?:--t-|--text-|\$)/.test(name)),
    [
      "--dim",
      "--due",
      "--due-soft",
      "--faint",
      "--font-mono",
      "--font-sans",
      "--heat-1",
      "--heat-2",
      "--heat-3",
      "--heat-4",
      "--ink",
      "--line",
      "--line-2",
      "--motion-ease",
      "--motion-fade",
      "--motion-hit",
      "--motion-open",
      "--motion-reveal",
      "--ok",
      "--ok-soft",
      "--paper",
      "--plan",
      "--scrim",
      "--sig-mid",
      "--sig-soft",
      "--signal",
      "--soft",
      "--space-1",
      "--space-2",
      "--space-3",
      "--space-4",
      "--space-5",
      "--space-6",
      "--space-7",
      "--surface",
      "--tint",
      "--tint-2",
      "--tracking-caps",
      "--tracking-wide",
    ],
  );
  for (const [old, entry] of Object.entries(migration)) {
    if (old.startsWith("$")) continue;
    if (["--t-dots", "--t-glow"].includes(old)) {
      assert.deepEqual(Object.keys(entry), ["report", "uiStyle"]);
      assert.match(entry.report, /geometry is defined in FACET UI CSS/);
      assert.ok(aliases.includes(`${old}: var(${entry.uiStyle});`), old);
      continue;
    }
    if (Object.hasOwn(entry, "report")) {
      // Removed without a replacement: the codemod reports it, and no alias keeps it.
      assert.ok(!aliases.includes(`${old}:`), old);
      continue;
    }
    const target = typeof entry === "string" ? entry : entry.alias;
    assert.ok(aliases.includes(`${old}: var(${target});`), old);
    assert.ok(Object.hasOwn(tokens, target), target);
  }
});

test("the package exposes role names, resolved theme values, and an element reader", () => {
  const root = readJSON(new URL("../../package.json", packageRoot));
  const manifest = readJSON(new URL("package.json", packageRoot));
  assert.equal(manifest.version, root.version);
  assert.equal(manifest.license, root.license);
  assert.equal(manifest.repository.url, root.repository.url);
  assert.equal(tokens["--t-bg-ground"], "var(--t-bg-ground)");
  assert.equal(tokens["--t-layer-modal"], "var(--t-layer-modal)");
  const css = readFileSync(new URL("dist/tokens.css", packageRoot), "utf8");
  assert.doesNotMatch(css, /--t-(?:glow|dots):|--facet-app-/);
  assert.equal(resolvedTokens["facet-dark"]["--t-bg-hover"], "oklch(0.9393 0.0116 264.51 / 0.06)");
  assert.equal(resolvedTokensSrgb["facet-dark"]["--t-bg-hover"], "#e7ebf30f");
  assert.deepEqual(Object.keys(resolvedTokens), ["facet-dark", "facet-light"]);
  // Primitives are resolved when the tokens are built and never reach the CSS.
  assert.doesNotMatch(css, /--t-ref-|graphite|paper|data-t-contrast|data-density/);
  assert.match(css, /\[data-t-theme="facet"\]\[data-t-mode="light"\]/);
  assert.match(css, /@layer facet\.tokens/);
  assert.equal(resolvedTokens["facet-dark"]["--t-text-heading-line"], "1.3");
  assert.equal(resolvedTokens["facet-dark"]["--t-text-body-size"], "1rem");
  // The public module and the public stylesheet hold exactly the names of the contract.
  const contract = readJSON(new URL("dist/public-tokens.json", packageRoot));
  const declared = new Set([...css.matchAll(/(--t-[\w-]+):/g)].map(([, name]) => name));
  assert.deepEqual([...declared].sort(), Object.keys(contract.tokens).sort());
  assert.deepEqual(Object.keys(tokens).sort(), Object.keys(contract.tokens).sort());
  assert.equal(contract.count, Object.keys(contract.tokens).length);
  // Component tokens live in their own layer, outside the contract.
  const internal = readFileSync(new URL("dist/internal/components.css", packageRoot), "utf8");
  assert.match(internal, /@layer facet\.internal/);
  assert.match(internal, /--t-btn-bg:/);
  assert.doesNotMatch(internal, /--t-ref-/);
  const dtcg = readJSON(new URL("dist/tokens.dtcg.json", packageRoot));
  assert.deepEqual(dtcg["facet-light"].space.md.$value, { value: 12, unit: "px" });
  for (const mode of Object.keys(resolvedTokens)) {
    assert.ok(Object.hasOwn(dtcg[mode], "layer"), mode);
    assert.ok(!Object.hasOwn(dtcg[mode], "btn"), mode);
  }

  const node = {
    ownerDocument: {
      defaultView: {
        getComputedStyle(element) {
          assert.equal(element, node);
          return { getPropertyValue: (name) => ` ${resolvedTokens["facet-light"][name]} ` };
        },
      },
    },
  };
  assert.equal(readToken(node, "--t-bg-ground"), resolvedTokens["facet-light"]["--t-bg-ground"]);
});

test("measures WCAG ratios on colours composited as the browser paints them", () => {
  assert.equal(wcag("#ffffff", "#000000"), 21);
  assert.equal(wcag("#777777", "#777777"), 1);
  assert.equal(composite("#ffffff80", "#000000"), "#808080");
  assert.equal(composite("#3250d8", "#ffffff"), "#3250d8");
  assert.throws(() => composite("#000000", "#ffffff80", "pair"), /background of "pair"/);
  assert.throws(() => composite("var(--x)", "#ffffff", "pair"), /"pair" has no colour value/);
  // An emitted oklch() is measured as the pixel it paints.
  assert.equal(composite("oklch(1 0 none / 0.5)", "oklch(0 0 none)"), "#808080");
  assert.equal(wcag("oklch(1 0 none)", "#000000"), 21);
});

test("writes oklch() with fixed decimals and paints the 8-bit value a browser paints", () => {
  assert.equal(
    formatOklch({ components: [0.15930001, 0.0111, 267.981] }),
    "oklch(0.1593 0.0111 267.98)",
  );
  assert.equal(
    formatOklch({ components: [0.5, 0.12, 30], alpha: 0.06 }),
    "oklch(0.5 0.12 30 / 0.06)",
  );
  assert.equal(formatOklch({ components: [0, 0, "none"], alpha: 0.35 }), "oklch(0 0 none / 0.35)");
  assert.deepEqual(parseOklch("oklch(0.5 0.12 none / 0.06)"), {
    components: [0.5, 0.12, "none"],
    alpha: 0.06,
  });
  assert.equal(paintedValue("oklch(1 0 none)"), "#ffffff");
  assert.equal(paintedValue("oklch(0 0 none / 0.06)"), "#0000000f");
  assert.equal(paintedValue("oklch(0.1593 0.0111 267.98)"), "#0b0d12");
  assert.equal(paintedValue("var(--t-bg-ground)"), undefined);
});

// A colour literal other than oklch(): hex, rgb(), hsl(), hwb(), lab(), lch(), oklab(), color().
const nonOklchColour = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|color)\(/i;

test("every colour custom property in every emitted stylesheet is oklch()", () => {
  const sheets = [
    "tokens.css",
    "internal/components.css",
    "tokens-classic.css",
    "tokens-deprecated.css",
  ];
  let colours = 0;
  for (const name of sheets) {
    const css = readFileSync(new URL(`dist/${name}`, packageRoot), "utf8").replace(
      /\/\*[\s\S]*?\*\//g,
      "",
    );
    for (const [, property, value] of css.matchAll(/(--[\w-]+):\s*([^;]+);/g)) {
      assert.doesNotMatch(value, nonOklchColour, `${name} ${property}: ${value}`);
      colours += value.match(/oklch\(/g)?.length ?? 0;
    }
  }
  // Every colour role and shadow of every palette is written as oklch(), never as a fallback pair.
  for (const values of Object.values(resolvedTokens)) {
    for (const [name, value] of Object.entries(values)) {
      if (!value.includes("oklch(") && !nonOklchColour.test(value)) continue;
      for (const colour of value.match(/oklch\([^)]*\)/g)) {
        assert.ok(parseOklch(colour), `${name}: ${colour}`);
      }
      assert.doesNotMatch(value, nonOklchColour, name);
    }
  }
  assert.ok(colours > 140, `${colours} oklch() values`);
});

test("the contrast check measures the pixel each emitted colour paints", () => {
  // The sRGB export is the token hex; each emitted oklch() paints exactly that value.
  let checked = 0;
  for (const [emitted, srgb] of [[resolvedTokens, resolvedTokensSrgb]]) {
    assert.deepEqual(Object.keys(emitted), Object.keys(srgb));
    for (const [themeMode, values] of Object.entries(emitted)) {
      assert.deepEqual(Object.keys(values), Object.keys(srgb[themeMode]), themeMode);
      for (const [name, value] of Object.entries(values)) {
        const painted = paintedValue(value);
        if (painted === undefined) continue;
        assert.equal(painted, srgb[themeMode][name], `${themeMode} ${name}: ${value}`);
        checked += 1;
      }
    }
  }
  assert.ok(checked > 60, `${checked} colours`);
  // The report is the measurement of the emitted values, not of a separate hex copy: a pair of
  // two public roles carries the pixels the public values paint.
  const report = readJSON(new URL("dist/contrast.json", packageRoot));
  let compared = 0;
  for (const [set, { pairs: rows }] of Object.entries(report.sets)) {
    for (const row of rows) {
      const foreground = resolvedTokensSrgb[set][`--t-${row.foreground}`];
      const background = resolvedTokensSrgb[set][`--t-${row.background}`];
      if (!foreground || !background || foreground.length > 7 || background.length > 7) continue;
      assert.equal(row.foregroundValue, foreground, `${set} ${row.foreground}`);
      assert.equal(row.backgroundValue, background, `${set} ${row.background}`);
      compared += 1;
    }
  }
  assert.ok(compared > 50, `${compared} pairs of public roles`);
});

test("the build fails when an emitted oklch() does not paint the token's hex", (t) => {
  const directory = temporaryPackage(t);
  const path = join(directory, "tokens/primitives.tokens.json");
  const source = readJSON(path);
  // One lightness step off: the emitted colour does not paint the stored sRGB value.
  source.ref.color.slate["16"].$value.components[0] += 0.01;
  writeFileSync(path, JSON.stringify(source));
  const result = runBuild(directory);
  assert.equal(result.status, 1, result.stderr);
  assert.match(
    result.stderr,
    /"bg\.ground" emits oklch\(0\.1693 0\.0111 267\.98\), which paints #[\da-f]{6} instead of #0b0d12\./,
  );
});

test("expands placeholders and background groups into declared pairs", () => {
  const pairs = expandPairs({
    targets: { text: 4.5 },
    lists: { intent: ["ok", "bad"] },
    backgrounds: { under: ["bg-a", "bg-b"], all: ["@under", "bg-hover over @under"] },
    pairs: [
      {
        group: "intent-text",
        foreground: ["intent-{intent}-text"],
        background: ["intent-{intent}-wash over @under"],
        target: "text",
      },
      { group: "info", foreground: ["fg-faint"], background: ["@all"] },
    ],
  });
  assert.deepEqual(
    pairs.map(({ foreground, background, target }) => `${foreground}|${background}|${target}`),
    [
      "intent-ok-text|intent-ok-wash over bg-a|4.5",
      "intent-ok-text|intent-ok-wash over bg-b|4.5",
      "intent-bad-text|intent-bad-wash over bg-a|4.5",
      "intent-bad-text|intent-bad-wash over bg-b|4.5",
      "fg-faint|bg-a|undefined",
      "fg-faint|bg-b|undefined",
      "fg-faint|bg-hover over bg-a|undefined",
      "fg-faint|bg-hover over bg-b|undefined",
    ],
  );
  assert.throws(
    () =>
      expandPairs({
        targets: {},
        pairs: [{ group: "x", foreground: ["a"], background: ["b"], target: "huge" }],
      }),
    /unknown target "huge" in group "x"/,
  );
  assert.throws(
    () =>
      expandPairs({ targets: {}, pairs: [{ group: "x", foreground: ["{n}"], background: ["b"] }] }),
    /unknown placeholder \{n\}/,
  );
  assert.throws(
    () =>
      expandPairs({
        targets: {},
        pairs: [{ group: "x", foreground: ["a"], background: ["@none"] }],
      }),
    /unknown background group "@none"/,
  );
});

test("the build fails on a declared pair below its target and names pair, set, values and target", (t) => {
  const directory = temporaryPackage(t);
  const path = join(directory, "tokens/roles/facet-light.tokens.json");
  const source = readJSON(path);
  // Muted text one tone lighter than approved drops below 4.5:1 on the sunken well.
  source.fg.muted.$value = "{ref.color.slate.60}";
  writeFileSync(path, JSON.stringify(source));
  const result = runBuild(directory);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /declared colour pair\(s\) below target/);
  assert.match(
    result.stderr,
    /facet-light: text pair fg-muted on bg-sunken measures \d\.\d\d:1 \(#788093 on #e7ebf3\), below its target of 4\.5:1\./,
  );
  assert.doesNotMatch(result.stderr, /facet-dark:/);
});

test("the build fails on a pair that names an unknown role", (t) => {
  const directory = temporaryPackage(t);
  const path = join(directory, "contrast.pairs.json");
  const source = readJSON(path);
  source.pairs[0].foreground.push("fg-absent");
  writeFileSync(path, JSON.stringify(source));
  const result = runBuild(directory);
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /Contrast: unknown role "fg-absent" in facet-dark/);
});

test("the contrast report lists every declared pair with its ratio and target, all passing", () => {
  const report = readJSON(new URL("dist/contrast.json", packageRoot));
  const pairs = readJSON(new URL("contrast.pairs.json", packageRoot));
  const declared = expandPairs(pairs);
  const targeted = declared.filter(({ target }) => target !== undefined).length;
  const themeModes = Object.keys(resolvedTokens);
  assert.deepEqual(Object.keys(report.sets), themeModes);
  assert.deepEqual(report.summary, { checked: targeted * 2, failed: 0 });
  for (const [set, { checked, failed, pairs: rows, info }] of Object.entries(report.sets)) {
    assert.equal(checked, targeted, set);
    assert.equal(failed, 0, set);
    assert.equal(rows.length + info.length, declared.length, set);
    for (const row of rows) {
      assert.ok(
        row.pass && row.wcag >= row.target,
        `${set} ${row.foreground} on ${row.background}`,
      );
      assert.match(row.foregroundValue, /^#[\da-f]{6}$/);
      assert.match(row.backgroundValue, /^#[\da-f]{6}$/);
      assert.equal(typeof row.apca, "number");
    }
  }
});
