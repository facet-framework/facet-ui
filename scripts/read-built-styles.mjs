import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

export function readBuiltStyles(root = new URL("../", import.meta.url)) {
  function read(path) {
    try {
      return readFileSync(new URL(path, root));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      throw new Error(`Missing ${path}. Run pnpm build before testing the UI styles.`, {
        cause: error,
      });
    }
  }

  const styles = read("dist/styles.css");
  for (const name of ["tokens.css", "tokens-deprecated.css"]) {
    const tokens = read(`packages/design-tokens/dist/${name}`);
    assert.ok(
      tokens.length && styles.includes(tokens),
      `dist/styles.css does not contain the current ${name}. Run pnpm build before testing the UI styles.`,
    );
  }
  return styles;
}
