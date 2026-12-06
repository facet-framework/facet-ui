import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { defineConfig } from "tsup";

/**
 * Build ESM/CJS entry points, declarations and source maps into dist/.
 * React remains a peer dependency; tokens are copied as a separate stylesheet.
 */
export default defineConfig({
  entry: {
    // The root entry is the FACET design system (src/index.ts re-exports src/facet/index.ts);
    index: "src/index.ts",
    primitives: "src/primitives.ts",
    tokens: "src/design-system/index.ts",
  },
  format: ["esm", "cjs"],
  dts: true,
  metafile: true,
  sourcemap: true,
  clean: true,
  treeshake: true,
  // Share one TextProvider context across entries.
  splitting: true,
  external: ["react", "react-dom", "react-dom/client"],
  // Flatten the design system stylesheet into dist/styles.css.
  onSuccess: async () => {
    const classic = inlineImports("src/design-system/tokens.css");
    const facet = inlineImports("src/facet/styles/tokens.css");
    writeFileSync("dist/tokens.css", `${facet}\n${classic}`);
    writeFileSync("dist/styles.css", inlineImports("src/facet/styles/index.css"));
  },
});

const resolvePackage = createRequire(join(process.cwd(), "package.json")).resolve;

/** Flatten the stylesheet so consumers can load it without a package-aware CSS loader. */
function inlineImports(file: string): string {
  return readFileSync(file, "utf8").replace(/^@import "([^"]+)";$/gm, (_, specifier: string) =>
    inlineImports(
      specifier.startsWith(".") ? join(dirname(file), specifier) : resolvePackage(specifier),
    ),
  );
}
