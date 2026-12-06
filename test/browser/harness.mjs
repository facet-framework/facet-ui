import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { existsSync, readdirSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

const root = resolve(import.meta.dirname, "../..");

/**
 * The Chromium to drive: `FACET_CHROMIUM` when set, else the one Playwright installed
 * (`pnpm exec playwright-core install chromium`). A missing browser fails the run; it is
 * never a reason to skip the check.
 */
export function chromiumPath() {
  const given = process.env.FACET_CHROMIUM;
  if (given) return given;
  const own = chromium.executablePath();
  if (existsSync(own)) return own;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH ?? join(homedir(), ".cache", "ms-playwright");
  const found = existsSync(cache)
    ? readdirSync(cache)
        .filter((dir) => /^chromium(_headless_shell)?-\d+$/.test(dir))
        .sort()
        .reverse()
        .flatMap((dir) =>
          [
            "chrome-linux64/chrome",
            "chrome-linux/chrome",
            "chrome-headless-shell-linux64/chrome-headless-shell",
          ].map((file) => join(cache, dir, file)),
        )
        .find((file) => existsSync(file))
    : undefined;
  if (!found) {
    throw new Error(
      "No Chromium found. Run `pnpm exec playwright-core install chromium` or set FACET_CHROMIUM.",
    );
  }
  return found;
}

/** Bundles the harness page with the real stylesheet and returns its file URL and a cleanup. */
export async function buildPage() {
  const dir = await mkdtemp(join(tmpdir(), "facet-a11y-"));
  await build({
    entryPoints: [join(root, "src/a11y/harness.tsx")],
    bundle: true,
    outdir: dir,
    format: "iife",
    jsx: "automatic",
    loader: { ".css": "css" },
    define: { "process.env.NODE_ENV": '"development"' },
    logLevel: "silent",
  });
  await writeFile(
    join(dir, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>FACET a11y</title>` +
      `<link rel="stylesheet" href="harness.css"></head><body><div id="root"></div>` +
      `<script src="harness.js"></script></body></html>`,
  );
  return {
    url: pathToFileURL(join(dir, "index.html")).href,
    cleanup: () => rm(dir, { recursive: true, force: true }),
  };
}

/** Launches Chromium with a fixed viewport, so layout and focus rings are the same every run. */
export function launch() {
  return chromium.launch({ executablePath: chromiumPath(), args: ["--no-sandbox"] });
}

export { root };
