import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it, test } from "node:test";
import { Linter, RuleTester } from "eslint";
import tseslint from "typescript-eslint";
import metadata from "../../../dist/deprecations.json" with { type: "json" };
import plugin from "../index.mjs";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: {
    parser: tseslint.parser,
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
  settings: { "facet/deprecations": metadata },
});

tester.run("no-inline-color", plugin.rules["no-inline-color"], {
  valid: [
    'const sample = "#fff"; <div style={{ color: "var(--t-fg-default)", display: "grid" }} />;',
    '<svg fill="currentColor" stroke="url(#fade)" />;',
    '<div style={{ background: "color-mix(in srgb, var(--t-bg-ground), transparent)" }} />;',
    'const unrelated = { color: "red" };',
  ],
  invalid: [
    {
      code: '<div style={{ color: "#abc", border: "1px solid red", "--swatch": "oklch(0 0 0)" }} />;',
      errors: Array(3).fill({ messageId: "raw" }),
    },
    {
      code: 'const color = "royalblue"; const style = { color }; <div style={{ ...style }} />;',
      errors: [{ messageId: "raw", data: { property: "color" } }],
    },
    {
      code: '<svg fill={on ? "var(--t-fg-default)" : "hsl(10deg 20% 30%)"} />;',
      errors: [{ messageId: "raw", data: { property: "fill" } }],
    },
    {
      filename: "example.tsx",
      code: 'const style: React.CSSProperties = {color: "red"}; <div style={style} />;',
      errors: [{ messageId: "raw", data: { property: "color" } }],
    },
  ],
});

tester.run("no-deprecated-component", plugin.rules["no-deprecated-component"], {
  valid: [
    'import { Button } from "@facet-tools/ui"; <Button />;',
    'import { Button } from "./custom"; <Button />;',
    'import type { Button } from "@facet-tools/ui/primitives";',
    'import type { Meaning } from "@facet-tools/ui/tokens";',
  ],
  invalid: [
    {
      code: 'import { ButtonControl as OldButton } from "@facet-tools/ui/primitives"; <OldButton />;',
      errors: [{ messageId: "deprecated" }],
    },
    {
      code: 'import * as classic from "@facet-tools/ui/primitives"; <classic.Button></classic.Button>;',
      errors: [{ messageId: "deprecated" }],
    },
    {
      code: 'export { Text } from "@facet-tools/ui/primitives";',
      errors: [{ messageId: "deprecated" }],
    },
    {
      code: 'export * from "@facet-tools/ui/primitives";',
      errors: [{ messageId: "reexport" }],
    },
    {
      code: 'import { withTextLogic } from "@facet-tools/ui/primitives";',
      errors: [{ messageId: "deprecated" }],
    },
    {
      code: 'import { color, MEANING_COLOR } from "@facet-tools/ui/tokens";',
      errors: Array(2).fill({ messageId: "deprecated" }),
    },
    {
      code: 'export * from "@facet-tools/ui/tokens";',
      errors: [{ messageId: "reexport" }],
    },
  ],
});

tester.run("no-deprecated-prop", plugin.rules["no-deprecated-prop"], {
  valid: [
    'import { Button } from "@facet-tools/ui"; <Button loading />;',
    'import { Button } from "./other"; <Button busy />;',
    'import { Segment } from "@facet-tools/ui"; function Body(Segment) { return <Segment onChange={pick} />; }',
    'import * as ui from "@facet-tools/ui"; <ui.Switch onCheckedChange={change} />;',
    'import { Sheet } from "@facet-tools/ui/primitives"; <Sheet onClose={close} />;',
  ],
  invalid: [
    {
      code: 'import { Button as Action } from "@facet-tools/ui"; <Action busy />;',
      errors: [
        {
          messageId: "deprecated",
          data: { component: "Button", property: "busy", replacement: "loading" },
        },
      ],
    },
    {
      code: 'import * as ui from "@facet-tools/ui"; <ui.BarChart active="x" onPick={pick} />;',
      errors: Array(2).fill({ messageId: "deprecated" }),
    },
    {
      code: 'import { Sheet } from "@facet-tools/ui"; <Sheet onClose={close} />;',
      errors: [
        {
          messageId: "deprecated",
          data: { component: "Sheet", property: "onClose", replacement: "onOpenChange" },
        },
      ],
    },
    {
      code: 'import { BarControl } from "@facet-tools/ui/primitives"; <BarControl meaning="signal" />;',
      errors: [
        {
          messageId: "deprecated",
          data: { component: "BarControl", property: "meaning", replacement: "tone" },
        },
      ],
    },
    {
      code: 'import { DataTable } from "@facet-tools/ui"; const props = { onSort }; <DataTable {...props} />;',
      errors: [{ messageId: "deprecated" }],
    },
  ],
});

test("warns once and keeps linting when an older UI package lacks the manifest", async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), "facet-eslint-legacy-"));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const ui = join(cwd, "node_modules/@facet-tools/ui");
  await mkdir(ui, { recursive: true });
  await writeFile(
    join(ui, "package.json"),
    JSON.stringify({ name: "@facet-tools/ui", version: "0.1.0-rc.2", exports: "./index.js" }),
  );
  await writeFile(join(ui, "index.js"), "");

  const warn = t.mock.method(process, "emitWarning", () => {});
  const linter = new Linter({ cwd });
  const code = `
    import { Button } from "@facet-tools/ui";
    export * from "@facet-tools/ui/primitives";
    <Button busy style={{ color: "red" }} />;
  `;

  for (const file of ["first.jsx", "second.jsx"]) {
    const messages = linter.verify(code, [plugin.configs.recommended], {
      filename: join(cwd, file),
    });
    assert.deepEqual(
      messages.map(({ ruleId }) => ruleId),
      ["facet/no-inline-color"],
    );
  }
  assert.equal(warn.mock.callCount(), 1);
  assert.match(
    warn.mock.calls[0].arguments[0],
    /@facet-tools\/ui\/deprecations\.json is unavailable/,
  );
});
