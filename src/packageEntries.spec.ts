import { execFileSync } from "node:child_process";
import { join } from "node:path";
describe.each(["esm", "cjs"])("built %s entries", (format) => {
  it("resolves each JavaScript entry, stylesheet and tooling manifest", () => {
    const script = `const { createRequire } = await import("node:module");
      const require = createRequire(process.cwd() + "/package.json");
      const names = ["@facet-tools/ui", "@facet-tools/ui/primitives", "@facet-tools/ui/tokens"];
      for (const name of names) {
        const entry = ${format === "esm" ? "await import(name)" : "require(name)"};
        if (!Object.keys(entry).length) throw new Error(name);
        if (name === "@facet-tools/ui/tokens") {
          const expected = [
            "MEANING_COLOR",
            "MEANING_SURFACE",
            "TONE_COLOR",
            "VARIANT_STYLE",
            "color",
            "font",
            "fontSize",
            "motion",
            "space",
            "textStyle",
          ];
          const { deepStrictEqual } = await import("node:assert/strict");
          deepStrictEqual(Object.keys(entry).sort(), expected);
        }
      }
      for (const name of ["styles.css", "tokens.css", "package.json"])
        require.resolve("@facet-tools/ui/" + name);
      const { components, props } = require("@facet-tools/ui/deprecations.json");
      const { equal, ok } = await import("node:assert/strict");
      ok(components["./primitives"].ButtonControl);
      ok(components["./primitives"].withTextLogic);
      ok(components["./tokens"].color);
      ok(components["./tokens"].textStyle);
      equal(props["."].Button.busy, "loading");
      equal(props["."].SearchField.hero, "variant");
      equal(props["."].Dialog.onClose, "onOpenChange");`;
    expect(() =>
      execFileSync(process.execPath, ["--input-type=module", "-e", script], {
        cwd: join(__dirname, ".."),
        encoding: "utf8",
      }),
    ).not.toThrow();
  });
});
