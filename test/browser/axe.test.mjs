import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { after, before, describe, it } from "node:test";
import { SCENARIO_STATES } from "./states.mjs";
import { buildPage, launch } from "./harness.mjs";

/**
 * axe-core with every WCAG 2.2 A and AA rule, including colour contrast, on the real pages in
 * Chromium: each public component in both palettes and both modes, and the open states of the
 * overlays. jsdom cannot see colour or layout; this is where contrast is proven.
 */

const require = createRequire(import.meta.url);
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PALETTES = [
  { theme: "facet", mode: "light" },
  { theme: "facet", mode: "dark" },
];

let built;
let browser;
let page;

before(async () => {
  built = await buildPage();
  browser = await launch();
  page = await browser.newPage({ viewport: { width: 1000, height: 800 }, reducedMotion: "reduce" });
  await page.goto(built.url);
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  // Transitions would let axe read a colour halfway between two states.
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none!important;transition:none!important}",
  });
});

after(async () => {
  await browser?.close();
  await built?.cleanup();
});

async function audit() {
  return page.evaluate(async (tags) => {
    const result = await window.axe.run(document.body, { runOnly: { type: "tag", values: tags } });
    return result.violations.map((v) => ({
      id: v.id,
      impact: v.impact,
      nodes: v.nodes
        .slice(0, 3)
        .map((n) => n.target.join(" ") + " :: " + (n.any[0]?.message ?? n.all[0]?.message ?? "")),
    }));
  }, WCAG);
}

const describeViolations = (found) =>
  found.map((v) => `${v.id} (${v.impact}): ${v.nodes.join(" | ")}`).join("\n");

describe("axe in Chromium", () => {
  it("is not blind to contrast: it reports pale text on white", async () => {
    await page.evaluate(() => {
      document.getElementById("root").innerHTML =
        '<p style="color:#ccc;background:#fff;font-size:14px">Pale text</p>';
    });
    const found = await audit();
    assert.ok(found.some((v) => v.id === "color-contrast"));
  });

  for (const palette of PALETTES) {
    it(`every public component passes in ${palette.theme} ${palette.mode}`, async () => {
      const keys = await page.evaluate(() => window.fixtureKeys);
      const failures = [];
      for (const key of keys) {
        await page.evaluate(([k, p]) => window.show("fixture", k, p), [key, palette]);
        const found = await audit();
        if (found.length) failures.push(`${key}\n${describeViolations(found)}`);
      }
      assert.equal(failures.length, 0, `\n${failures.join("\n\n")}`);
    });

    it(`the open overlays and tab pages pass in ${palette.theme} ${palette.mode}`, async () => {
      const failures = [];
      for (const [name, steps] of Object.entries(SCENARIO_STATES)) {
        await page.evaluate(([k, p]) => window.show("scenario", k, p), [name, palette]);
        for (const step of steps) await step(page);
        const found = await audit();
        if (found.length) failures.push(`${name}\n${describeViolations(found)}`);
      }
      assert.equal(failures.length, 0, `\n${failures.join("\n\n")}`);
    });
  }
});
