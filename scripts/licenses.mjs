import {
  readdirSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
  copyFileSync,
  existsSync,
  unlinkSync,
} from "node:fs";
import { join } from "node:path";

// Inventory the lockfile, not the install: the package set and each package's use come from
// pnpm-lock.yaml, so the result is the same on every machine. Installed manifests only supply
// license metadata, and a locked package without one fails the run.
const lock = readFileSync("pnpm-lock.yaml", "utf8");
const unquote = (text) => text.trim().replace(/^['"]|['"]$/g, "");
const section = (name) => {
  const start = lock.indexOf(`\n${name}:\n`);
  if (start < 0) throw new Error(`pnpm-lock.yaml has no ${name} section`);
  const end = lock.slice(start + name.length + 3).search(/\n\S/);
  return lock.slice(start + name.length + 3, end < 0 ? undefined : start + name.length + 3 + end);
};
// Entries at two spaces of indent. A field without an inline value collects its nested
// `name: version` lines; an importer's dependency gives its version one level deeper.
const entries = (name) => {
  const result = new Map();
  let entry, field, dependency;
  for (const line of section(name).split("\n")) {
    const indent = line.search(/\S/);
    if (indent < 0) continue;
    const separator = line.indexOf(
      ":",
      line.startsWith("'", indent) ? line.indexOf("'", indent + 1) : indent,
    );
    const key = unquote(line.slice(indent, separator));
    const value = unquote(line.slice(separator + 1));
    if (indent === 2) result.set(key, (entry = {}));
    else if (indent === 4) entry[(field = key)] = value && value !== "{}" ? value : {};
    else if (indent === 6 && typeof entry[field] === "object")
      entry[field][(dependency = key)] = value;
    else if (indent === 8 && key === "version" && typeof entry[field] === "object")
      entry[field][dependency] = value;
  }
  return result;
};
const importers = entries("importers");
const lockPackages = entries("packages");
const snapshots = entries("snapshots");
const nameOf = (key) => key.slice(0, key.indexOf("@", 1));
const baseKey = (key) => key.replace(/\(.*$/, "");
const own = (name) => name.startsWith("@facet-tools/");
// A native binary selected by os, cpu or libc installs on one platform only.
const platformSpecific = (key) => {
  const entry = lockPackages.get(baseKey(key)) ?? {};
  return Boolean(entry.os || entry.cpu || entry.libc);
};
// A dependency value is a version, or `name@version` for an npm alias.
const target = (name, version) =>
  version.replace(/\(.*$/, "").includes("@") ? version : `${name}@${version}`;
const closure = (deps) => {
  const seen = new Set();
  const queue = Object.entries(deps)
    .filter(([name, version]) => !own(name) && !version.startsWith("link:"))
    .map(([name, version]) => target(name, version));
  while (queue.length) {
    const key = queue.pop();
    if (seen.has(key) || platformSpecific(key)) continue;
    seen.add(key);
    const snapshot = snapshots.get(key) ?? {};
    for (const group of [snapshot.dependencies, snapshot.optionalDependencies])
      for (const [name, version] of Object.entries(group ?? {}))
        if (!own(name)) queue.push(target(name, version));
  }
  return new Set([...seen].map(baseKey));
};
// Runtime dependencies of the published sub-packages; everything else is development.
const runtimeOf = new Map();
for (const [importer, entry] of importers) {
  if (!importer.startsWith("packages/")) continue;
  const manifest = JSON.parse(readFileSync(join(importer, "package.json"), "utf8"));
  for (const key of closure(entry.dependencies ?? {}))
    runtimeOf.set(key, [...(runtimeOf.get(key) ?? []), manifest.name]);
}
const inventory = new Set();
for (const entry of importers.values())
  for (const group of [entry.dependencies, entry.devDependencies, entry.optionalDependencies])
    for (const key of closure(group ?? {})) inventory.add(key);

const meta = JSON.parse(readFileSync("dist/metafile-esm.json", "utf8"));
const bundled = new Set(
  Object.keys(meta.inputs).flatMap((input) => {
    const parts = input.split("/node_modules/");
    if (parts.length < 2) return [];
    const pieces = parts.at(-1).split("/");
    return [pieces[0].startsWith("@") ? pieces.slice(0, 2).join("/") : pieces[0]];
  }),
);
const bundledKeys = new Set(
  Object.keys(meta.inputs).flatMap((input) => {
    const marker = "/node_modules/";
    const index = input.lastIndexOf(marker);
    if (index < 0) return [];
    const tail = input.slice(index + marker.length).split("/");
    const name = tail[0].startsWith("@") ? tail.slice(0, 2).join("/") : tail[0];
    const root = input.slice(0, index + marker.length) + name;
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
    return [`${pkg.name}@${pkg.version}`];
  }),
);
const store = readdirSync("node_modules/.pnpm");
const installedRoot = (key) => {
  const name = nameOf(key);
  const version = key.slice(name.length + 1);
  const prefix = `${name.replace("/", "+")}@${version}`;
  for (const folder of store) {
    if (folder !== prefix && !folder.startsWith(`${prefix}_`) && !folder.startsWith(`${prefix}(`))
      continue;
    const root = join("node_modules/.pnpm", folder, "node_modules", name);
    const file = join(root, "package.json");
    if (existsSync(file) && JSON.parse(readFileSync(file, "utf8")).version === version) return root;
  }
  throw new Error(`No installed manifest for locked package ${key}; run pnpm install`);
};
const packages = new Map();
for (const key of [...inventory].sort()) {
  const root = installedRoot(key);
  const p = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const licenseField = typeof p.license === "string" ? p.license : p.license?.type;
  // Older npm manifests can declare a single license in the legacy array.
  const license = licenseField ?? (p.licenses?.length === 1 ? p.licenses[0].type : undefined);
  if (!license) throw new Error(`Missing license metadata: ${key}`);
  const texts = readdirSync(root).filter((f) => /^(licen[sc]e|copying|notice)(\.|$|-)/i.test(f));
  const shipped = bundledKeys.has(key);
  if (shipped && (/\b(?:AGPL|GPL)-/.test(license) || !texts.length))
    throw new Error(`Review shipped license: ${key}: ${license}`);
  const runtime = runtimeOf.get(key) ?? [];
  packages.set(key, { name: p.name, version: p.version, license, root, texts, shipped, runtime });
}
for (const key of bundledKeys)
  if (!packages.has(key)) throw new Error(`Uninventoried bundle input: ${key}`);
mkdirSync("dist/licenses", { recursive: true });
for (const p of packages.values())
  if (p.shipped) {
    const dest = join("dist/licenses", `${p.name.replaceAll("/", "-")}@${p.version}`);
    mkdirSync(dest, { recursive: true });
    for (const text of p.texts) copyFileSync(join(p.root, text), join(dest, text));
  }
const list = [...packages.values()].sort((a, b) =>
  `${a.name}@${a.version}`.localeCompare(`${b.name}@${b.version}`, "en"),
);
const header =
  "# Third-party dependencies\n\nGenerated by `pnpm run licenses:generate` from pnpm-lock.yaml, with license metadata from the\npackage manifests. Bundled modules are verified against the build metafile. License texts\nfor bundled packages are included in `dist/licenses/` and the npm package.\nReact and React DOM are peer dependencies supplied by React consumers.\nA runtime dependency is installed with the package that names it. Development dependencies\nare not shipped. Platform-specific native binaries (packages restricted by operating\nsystem or CPU) are not inventoried. Third-party terms remain in force independently of the\nproject’s Apache-2.0 license.\n\n";
const table = "| Package | Version | License | Use |\n| --- | --- | --- | --- |\n";
const use = (p) =>
  [
    ...(p.shipped ? ["Bundled in @facet-tools/ui"] : []),
    ...(p.runtime.length ? [`Runtime dependency of ${p.runtime.join(", ")}`] : []),
  ].join("; ") || "Development";
const rows = (values) =>
  values
    .map((p) => `| ${p.name} | ${p.version} | ${p.license.replaceAll("|", "\\|")} | ${use(p)} |`)
    .join("\n") + "\n";
writeFileSync("THIRD_PARTY.md", header + table + rows(list));
writeFileSync("dist/THIRD_PARTY.md", header + table + rows(list.filter((p) => p.shipped)));
const runtime = list.filter((p) => p.shipped);
// The FACET logo and name are outside the Apache-2.0 grant; every generated NOTICE carries this section.
const brandNotice = `
FACET name and logo

The FACET logo (the mark and the wordmark drawn by .storybook/blocks/FacetMark.tsx
and the mark, logo and favicon generated by scripts/storybook-brand.mjs) is not
covered by the Apache License 2.0. Forks and derived works must not use it. The
icons of the components, including offsetBlocks, are covered by the Apache
License 2.0. The FACET name is not licensed either (Apache License 2.0,
section 6).
`;
writeFileSync(
  "NOTICE",
  "FACET UI\nCopyright 2026 Pascal Malbranche\n\nLicensed under the Apache License, Version 2.0; see LICENSE.\n" +
    (runtime.length
      ? "Bundled third-party software: " +
        runtime.map((p) => `${p.name}@${p.version} (${p.license})`).join(", ") +
        ".\nLicense texts are included in dist/licenses/.\n"
      : "The package contains no bundled third-party runtime dependencies.\n") +
    "See THIRD_PARTY.md.\n" +
    brandNotice,
);
copyFileSync("NOTICE", "dist/NOTICE");
console.log(
  `${list.length} dependency versions verified; bundled: ${[...bundled].sort().join(", ")}`,
);

for (const file of readdirSync("dist"))
  if (/^metafile-.*\.json$/.test(file)) unlinkSync(join("dist", file));
