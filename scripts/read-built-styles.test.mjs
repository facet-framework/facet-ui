import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { readBuiltStyles } from "./read-built-styles.mjs";

test("built stylesheet checks diagnose missing and stale UI and token builds", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "facet-ui-build-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const root = pathToFileURL(directory + sep);
  assert.throws(() => readBuiltStyles(root), /Missing dist\/styles.css\. Run pnpm build/);

  const styles = new URL("dist/styles.css", root);
  const tokens = new URL("packages/design-tokens/dist/", root);
  mkdirSync(new URL(".", styles));
  mkdirSync(tokens, { recursive: true });
  writeFileSync(styles, "old CSS");
  assert.throws(() => readBuiltStyles(root), /Missing packages\/design-tokens\/dist\/tokens.css/);

  writeFileSync(new URL("tokens.css", tokens), "current roles");
  assert.throws(() => readBuiltStyles(root), /does not contain the current tokens.css/);

  writeFileSync(styles, "current roles\nold aliases");
  writeFileSync(new URL("tokens-deprecated.css", tokens), "current aliases");
  assert.throws(() => readBuiltStyles(root), /does not contain the current tokens-deprecated.css/);

  const current = "current roles\ncurrent aliases";
  writeFileSync(styles, current);
  assert.equal(readBuiltStyles(root).toString(), current);
});
