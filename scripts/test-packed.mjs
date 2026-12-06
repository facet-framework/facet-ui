import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const { version, devDependencies } = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
const packages = ["design-tokens", "ui", "stylelint-config", "eslint-plugin"];
const scratch = await mkdtemp(join(tmpdir(), "facet-packed-"));
const started = performance.now();

async function findings(tool, args, exitCode) {
  const output = join(scratch, `${tool}-results.json`);
  const result = spawnSync(
    join(scratch, "node_modules/.bin", tool),
    [...args, "--output-file", output],
    { cwd: scratch, encoding: "utf8" },
  );
  if (result.error) throw result.error;
  assert.equal(result.status, exitCode, `${tool}: ${result.stderr || result.stdout}`);
  return JSON.parse(await readFile(output, "utf8"));
}

try {
  execFileSync("pnpm", ["build"], { cwd: root, stdio: "inherit" });
  execFileSync("sh", ["scripts/release-pack.sh", version, scratch], {
    cwd: root,
    stdio: "inherit",
  });
  await writeFile(
    join(scratch, "package.json"),
    JSON.stringify({
      private: true,
      dependencies: {
        ...Object.fromEntries(
          packages.map((name) => [
            `@facet-tools/${name}`,
            `file:./facet-tools-${name}-${version}.tgz`,
          ]),
        ),
        eslint: devDependencies.eslint,
        stylelint: devDependencies.stylelint,
      },
    }),
  );
  execFileSync(
    "npm",
    [
      "install",
      "--strict-peer-deps",
      "--ignore-scripts",
      "--no-audit",
      "--no-fund",
      "--cache",
      ".npm-cache",
    ],
    {
      cwd: scratch,
      stdio: "inherit",
    },
  );
  const installedScope = join(await realpath(scratch), "node_modules/@facet-tools");
  for (const name of packages) {
    const installed = join(installedScope, name);
    assert.equal(
      await realpath(installed),
      installed,
      `${name} must be installed from its tarball`,
    );
  }
  const eslintPlugin = JSON.parse(
    await readFile(join(installedScope, "eslint-plugin/package.json"), "utf8"),
  );
  assert.equal(eslintPlugin.peerDependenciesMeta["@facet-tools/ui"].optional, true);

  const files = {
    "stylelint.config.mjs": 'export default { extends: ["@facet-tools/stylelint-config"] };',
    "eslint.config.mjs":
      'import facet from "@facet-tools/eslint-plugin"; export default [facet.configs.recommended];',
    "sample.css": `
      .sample {
        color: red;
        padding: 12px;
        transition-duration: 120ms;
        z-index: -1;
        background: var(--t-ref-color-slate-16);
        --t-local: 0;
        border-color: var(--t-ink);
      }
    `,
    "sample.jsx": `
      import { Button } from "@facet-tools/ui";
      import { ButtonControl } from "@facet-tools/ui/primitives";
      <Button busy style={{ color: "red" }} />;
    `,
  };
  await Promise.all(
    Object.entries(files).map(([name, content]) => writeFile(join(scratch, name), content)),
  );

  const [css] = await findings("stylelint", ["sample.css", "--formatter", "json"], 2);
  // The installed known-token rule reads the public contract of the packed design tokens.
  assert.deepEqual(css.warnings.map(({ rule }) => rule).sort(), [
    "facet/known-token",
    "facet/known-token",
    "facet/no-deprecated-token",
    "facet/no-primitive-token",
    "facet/no-raw-color",
    "facet/no-raw-duration",
    "facet/no-raw-px",
    "facet/no-raw-z-index",
    "facet/no-reserved-token-declaration",
  ]);

  const [jsx] = await findings("eslint", ["sample.jsx", "--format", "json"], 1);
  assert.deepEqual(jsx.messages.map(({ ruleId }) => ruleId).sort(), [
    "facet/no-deprecated-component",
    "facet/no-deprecated-prop",
    "facet/no-inline-color",
  ]);
  console.log(
    `Packed consumer checks passed in ${((performance.now() - started) / 1000).toFixed(1)} s.`,
  );
} finally {
  await rm(scratch, { recursive: true, force: true });
}
