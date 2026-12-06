import assert from "node:assert/strict";
import { test } from "node:test";
import stylelint from "stylelint";
import config from "../index.mjs";

const fixtures = {
  "no-physical-direction": {
    valid:
      '.a { inset-inline-start: 0; border-start-end-radius: 0; margin-inline-end: auto; text-align: start; float: inline-start; clear: both; content: "left"; background-position: right; }',
    invalid:
      ".a { LEFT: 0; right: auto; margin-left: auto; padding-right: 0; scroll-padding-left: 0; border-right-width: 0; border-bottom-left-radius: 0; text-align: RIGHT; float: left; clear: var(--side, right); }",
    count: 10,
  },
  "no-raw-color": {
    valid:
      '.a { color: currentColor; background: color-mix(in srgb, var(--t-bg-ground), transparent); fill: CanvasText; content: "#fff"; background-image: url(mark.svg#abc); animation-name: red }',
    invalid:
      ".a { border: 1px solid #abc; --app-accent: rebeccapurple; background: linear-gradient(rgb(0 0 0), var(--tone, oklch(0 0 0))); color: red }",
    count: 5,
  },
  "no-raw-px": {
    valid:
      ".a { padding: 0 0px; border-radius: 50%; font-size: var(--t-text-body-size); width: 24px }",
    invalid:
      ".a { font: 16px/1.5 serif; margin-inline: calc(1rem - 8px); row-gap: .5PX; border-start-start-radius: var(--radius, 2px) }",
    count: 4,
  },
  "no-raw-duration": {
    valid:
      ".a { animation: pulse var(--t-motion-duration-loop); --delay: calc(var(--t-motion-stagger) * 2); transition: none; transition-delay: 0s, 0ms }",
    invalid:
      ".a { -webkit-animation: pulse 1s; transition: opacity var(--duration, 120ms) ease; animation-delay: -0.5s }",
    count: 3,
  },
  "no-raw-z-index": {
    valid: ".a { z-index: auto; z-index: var(--t-layer-sticky); z-index: inherit; order: 1 }",
    invalid:
      ".a { z-index: -1; z-index: 0; z-index: var(--layer, 0); z-index: calc(var(--layer) + 1) }",
    count: 4,
  },
  "no-primitive-token": {
    valid: '.a { color: var(--t-fg-default); content: "--t-ref-color-slate-16" }',
    invalid:
      "@property --t-ref-color-slate-16 { syntax: '*'; } .a { --t-ref-new: 0; color: var(--color, var(--t-ref-color-slate-16)) }",
    count: 3,
  },
  "no-reserved-token-declaration": {
    valid: ".a { --app-layer: var(--t-layer-overlay); --_t-indicator-x: 0 }",
    invalid: "@PROPERTY --t-registered { syntax: '*'; } .a { --t-local: var(--t-fg-muted) }",
    count: 2,
  },
  "no-deprecated-token": {
    valid:
      ".a { color: var(--t-fg-default); background: var(--t-series-1); --t-ink-not-an-alias: 0 }",
    invalid:
      ".a { --t-ink: inherit; color: var(--current, var(--t-ink)); font-size: var(--t-fs-12); background: var(--t-glow); --app-text-size: var(--text-base) }",
    count: 5,
  },
  "known-token": {
    valid:
      ".a { color: var(--t-fg-default); padding: var(--t-space-md); --t-own: 0; --app-gap: var(--app-x); } @property --t-registered { syntax: '*'; }",
    invalid:
      ".a { color: var(--t-fg-defualt); background: var(--t-btn-bg); border-color: var(--t-ref-color-slate-16); gap: var(--t-space-gap-sm) }",
    count: 4,
  },
  "no-token-arithmetic": {
    valid:
      ".a { margin-block-start: calc(-1 * var(--t-space-md)); inline-size: calc(100% - var(--t-space-xl)); block-size: calc(var(--t-layout-chrome-height) + 1px); padding: var(--t-space-md) }",
    invalid:
      ".a { padding: calc(var(--t-space-md) + var(--t-space-2xs)); font-size: calc(var(--t-text-base-size) * 1.1); border-radius: calc(var(--t-radius-panel) - 2px) }",
    count: 3,
  },
};

test("accepts role values and reports CSS violations", async (t) => {
  for (const [name, { valid, invalid, count }] of Object.entries(fixtures)) {
    const rule = `facet/${name}`;
    for (const [kind, code, expected] of [
      ["valid", valid, 0],
      ["invalid", invalid, count],
    ]) {
      await t.test(`${name}: ${kind}`, async () => {
        const { results } = await stylelint.lint({
          code,
          config: { plugins: config.plugins, rules: { [rule]: true } },
        });
        assert.deepEqual(
          results[0].warnings.map((warning) => warning.rule),
          Array(expected).fill(rule),
        );
      });
    }
  }
});

test("a documented Stylelint disable comment escapes only the named rule", async () => {
  const { results } = await stylelint.lint({
    code: "/* stylelint-disable-next-line facet/no-raw-color -- Third-party logotype. */\n.a { color: red; z-index: 2; }",
    config,
  });
  assert.deepEqual(
    results[0].warnings.map(({ rule }) => rule),
    ["facet/no-raw-z-index"],
  );
});

test("a physical coordinate can use the standard Stylelint escape", async () => {
  const { results } = await stylelint.lint({
    code: ".plot { /* stylelint-disable-line facet/no-physical-direction -- SVG x coordinate. */ left: 10%; z-index: 2; }",
    config,
  });
  assert.deepEqual(
    results[0].warnings.map(({ rule }) => rule),
    ["facet/no-raw-z-index"],
  );
});

test("the all-properties pixel check covers component geometry", async () => {
  const { results } = await stylelint.lint({
    code: ".a { inline-size: 16px; transform: translateX(2px); --fallback: 0px; }",
    config: {
      plugins: config.plugins,
      rules: { "facet/no-raw-px": [true, { allProperties: true }] },
    },
  });
  assert.equal(results[0].warnings.length, 2);
});

test("the known-token message names the kind of name and what to use", async () => {
  const { results } = await stylelint.lint({
    code: ".a { color: var(--t-fg-defualt); background: var(--t-btn-bg); fill: var(--t-ref-color-slate-16); gap: var(--t-space-gap-sm); stroke: var(--t-zzz-unrelated-name) }",
    config: { plugins: config.plugins, rules: { "facet/known-token": true } },
  });
  const texts = results[0].warnings.map(({ text }) => text);
  assert.match(texts[0], /"--t-fg-defualt" is not a token; did you mean "--t-fg-default"\?/);
  assert.match(texts[1], /"--t-btn-bg" is internal to @facet-tools\/ui/);
  assert.match(texts[2], /"--t-ref-color-slate-16" is a primitive/);
  assert.match(texts[3], /"--t-space-gap-sm" is deprecated; use "--t-space-sm"/);
  assert.match(texts[4], /"--t-zzz-unrelated-name" is not a token\.\s/);
});

test("allowInternal admits internal names and ignore admits runtime inputs, nothing else", async () => {
  const { results } = await stylelint.lint({
    code: ".a { background: var(--t-btn-bg); inline-size: var(--t-value); color: var(--t-fg-defualt) }",
    config: {
      plugins: config.plugins,
      rules: { "facet/known-token": [true, { allowInternal: true, ignore: ["--t-value"] }] },
    },
  });
  assert.deepEqual(
    results[0].warnings.map(({ text }) => text.split(" ")[0]),
    ['"--t-fg-defualt"'],
  );
});
