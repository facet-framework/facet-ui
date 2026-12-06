import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import { createReadStream, createWriteStream } from "node:fs";
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";
import { findChromium, withChromium } from "../packages/design-tokens/test/browser.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const baselines = join(root, "test", "visual-baselines");
const diffRoot = join(root, "visual-diffs");
const chromeVersion = "156.0.8078.4";
const desktop = { width: 1280, height: 900 };
const mobile = { width: 390, height: 844 };
const threshold = 0.03;
const allowedPixels = 12;
const proofStory = "components-actions-button--primary";

// The MDX pages of the docs, in both modes at desktop width. The changelog changes with every
// entry, so it has no baseline.
const docsVariants = facetVariantsOf(["normal"]);
const isDocsPage = ({ type, id, tags = [] }) =>
  type === "docs" &&
  (tags.includes("unattached-mdx") || tags.includes("attached-mdx")) &&
  id !== "introduction-changelog--docs";

function facetVariantsOf(appearances) {
  return ["dark", "light"].flatMap((mode) =>
    appearances.map((appearance) => ({
      name: `facet-${mode}-${appearance}`,
      mode,
      forced: appearance === "forced",
    })),
  );
}

const facetVariants = facetVariantsOf(["normal", "forced"]);

const rtl = { ...facetVariants[0], name: "facet-dark-normal-rtl", direction: "rtl" };

// One Storybook, two catalogs: the FACET stories and the classic components under Deprecated.
const isClassic = (id) => id.startsWith("deprecated-");
const catalogs = [
  {
    name: "facet",
    stories: ({ type, id }) => type === "story" && !isClassic(id),
    variants: [...facetVariants, rtl],
  },
  { name: "docs", stories: isDocsPage, variants: docsVariants, docs: true },
  {
    name: "classic",
    stories: ({ type, id }) => type === "story" && isClassic(id),
    variants: [
      { name: "default", classic: true },
      { name: "forced", classic: true, forced: true },
      { name: "rtl", classic: true, direction: "rtl", smoke: true },
    ],
  },
];

const mime = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

async function buildStorybook(scratch) {
  const output = join(scratch, "storybook");
  const logPath = join(scratch, "storybook.log");
  const log = createWriteStream(logPath);
  await once(log, "open");
  try {
    const started = performance.now();
    console.log("Building Storybook…");
    // Screenshots only load iframe.html, so the manager is left out. The docs pages are captured
    // too, so the build keeps MDX, autodocs and docgen.
    const child = spawn(
      "pnpm",
      ["run", "build-storybook", "--output-dir", output, "--quiet", "--preview-only"],
      {
        cwd: root,
        env: { ...process.env, TMPDIR: scratch, STORYBOOK_DISABLE_TELEMETRY: "1" },
        stdio: ["ignore", log.fd, log.fd],
      },
    );
    const [code, signal] = await once(child, "close");
    if (code !== 0) {
      throw new Error(
        `build-storybook exited with ${code ?? signal}:\n${await readFile(logPath, "utf8")}`,
      );
    }
    console.log(`Built Storybook in ${elapsed(started)} s.`);
    return output;
  } finally {
    log.end();
    await once(log, "close");
  }
}

async function serve(directory, run) {
  const server = createServer(async (request, response) => {
    try {
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      const file = resolve(directory, `.${pathname}`);
      if (!file.startsWith(directory + sep) || !(await stat(file)).isFile()) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(200, {
        "Content-Type": mime[extname(file)] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=3600",
      });
      const stream = createReadStream(file);
      response.on("close", () => stream.destroy());
      stream.on("error", () => response.destroy());
      stream.pipe(response);
    } catch (error) {
      response.writeHead(error.code === "ENOENT" || error instanceof URIError ? 404 : 500).end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    await run(`http://127.0.0.1:${server.address().port}`);
  } finally {
    await new Promise((done) => server.close(done));
  }
}

// Runs before the preview entry and subscribes before Storybook renders or runs play functions.
function prepareDocument() {
  let preview;
  Object.defineProperty(globalThis, "__STORYBOOK_PREVIEW__", {
    configurable: true,
    get: () => preview,
    set(value) {
      preview = value;
      value.channel.on("storyFinished", (result) => {
        globalThis.visualStoryResult = result;
      });
      value.channel.on("docsRendered", (id) => {
        globalThis.visualDocsResult = id;
      });
    },
  });
  let seed = 42;
  Math.random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  const RealDate = Date;
  const fixedTime = Date.UTC(2026, 0, 1, 12);
  globalThis.Date = new Proxy(RealDate, {
    apply: () => new RealDate(fixedTime).toString(),
    construct: (target, args, newTarget) =>
      Reflect.construct(target, args.length ? args : [fixedTime], newTarget),
    get: (target, key, receiver) =>
      key === "now" ? () => fixedTime : Reflect.get(target, key, receiver),
  });
}

const captureStyles = `
  *, *::before, *::after {
    animation: none !important;
    transition: none !important;
    caret-color: transparent !important;
    scroll-behavior: auto !important;
  }
  .t-skel { background-image: none !important; }
`;

async function capture(page, origin, id, variant, mutate = false) {
  const { classic, mode, forced, direction = "ltr" } = variant;
  const features = [
    { name: "prefers-reduced-motion", value: "reduce" },
    { name: "prefers-color-scheme", value: mode ?? "light" },
    { name: "forced-colors", value: forced ? "active" : "none" },
  ];
  const params = new URLSearchParams({ id, viewMode: "story" });
  params.set(
    "globals",
    classic ? `tDirection:${direction}` : `tMode:${mode};tLang:en;tDirection:${direction}`,
  );
  // Settle the toolbar viewport before remounting a story that asks for a different size.
  await page.emulateMedia(features);
  await page.resize(desktop.width, desktop.height);
  const url = `${origin}/iframe.html?${params}`;
  await page.navigate(url);
  const viewportKey = await waitForStory(page, id, url);
  const viewport = viewportKey === "mobile" ? mobile : desktop;
  if (viewport !== desktop) {
    await page.resize(viewport.width, viewport.height);
    const mobileUrl = `${url}&visualViewport=mobile`;
    await page.navigate(mobileUrl);
    await waitForStory(page, id, mobileUrl);
  }

  const { height, actualGlobals, actualDirection, actualPalette } =
    await page.evaluate(`(async () => {
    const style = document.createElement("style");
    style.textContent = ${JSON.stringify(captureStyles)};
    document.head.append(style);
    const app = document.querySelector("#storybook-root > .t-app");
    if (${mutate}) app.style.setProperty("--t-bg-ground", "#ff00a2");
    await document.fonts.ready;
    await Promise.all(Array.from(document.querySelectorAll("#storybook-root img"), (image) => {
      image.loading = "eager";
      return image.decode();
    }));
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const root = document.documentElement;
    return {
      height: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
      actualDirection: document.querySelector("#storybook-root > [dir]")?.dir,
      actualGlobals: app && [app.dataset.tTheme, app.dataset.tMode],
      actualPalette: [root.dataset.tTheme, root.dataset.tMode],
    };
  })()`);
  if (actualDirection !== direction) {
    throw new Error(`Storybook applied ${actualDirection} direction, expected ${direction}.`);
  }
  if (!classic && actualGlobals?.join("/") !== ["facet", mode].join("/")) {
    throw new Error(`Storybook did not apply ${variant.name}: ${actualGlobals}`);
  }
  if (classic && (actualGlobals || actualPalette.some(Boolean))) {
    throw new Error(`Storybook put the classic story ${id} into a FACET scope.`);
  }
  return page.screenshot(undefined, { x: 0, y: 0, width: viewport.width, height });
}

async function captureDocs(page, origin, id, variant) {
  const { mode } = variant;
  await page.emulateMedia([
    { name: "prefers-reduced-motion", value: "reduce" },
    { name: "prefers-color-scheme", value: mode },
    { name: "forced-colors", value: "none" },
  ]);
  await page.resize(desktop.width, desktop.height);
  const params = new URLSearchParams({ id, viewMode: "docs" });
  params.set("globals", `tMode:${mode};tLang:en;tDirection:ltr`);
  const url = `${origin}/iframe.html?${params}`;
  await page.navigate(url);
  const deadline = performance.now() + 30_000;
  for (;;) {
    const status = await page.evaluate(`(() => {
      if (location.href !== ${JSON.stringify(url)}) return null;
      const failure = document.querySelector(".sb-show-errordisplay #error-message");
      if (failure) return { error: failure.textContent };
      if (window.visualDocsResult !== ${JSON.stringify(id)}) return null;
      // Inline stories render after the page; wait until none is still loading.
      if (document.querySelector("#storybook-docs .sb-loader, #storybook-docs [data-is-loading='true']")) return null;
      return { done: true };
    })()`);
    if (status?.error) throw new Error(status.error);
    if (status) break;
    if (performance.now() > deadline) throw new Error(`Timed out waiting for the docs page ${id}.`);
    await delay(50);
  }
  const { height, actualMode } = await page.evaluate(`(async () => {
    const style = document.createElement("style");
    style.textContent = ${JSON.stringify(captureStyles)};
    document.head.append(style);
    await document.fonts.ready;
    await Promise.all(Array.from(document.querySelectorAll("#storybook-docs img"), (image) => {
      image.loading = "eager";
      return image.decode();
    }));
    for (let frame = 0; frame < 10; frame += 1) {
      await new Promise((done) => requestAnimationFrame(done));
    }
    return {
      height: Math.max(document.documentElement.scrollHeight, document.body.scrollHeight),
      actualMode: document.querySelector("#storybook-docs .facet-docs")?.dataset.tMode,
    };
  })()`);
  if (actualMode !== mode)
    throw new Error(`The docs page ${id} is in ${actualMode}, expected ${mode}.`);
  return page.screenshot(undefined, { x: 0, y: 0, width: desktop.width, height });
}

async function waitForStory(page, id, url) {
  const deadline = performance.now() + 15_000;
  while (performance.now() < deadline) {
    const status = await page.evaluate(`(() => {
      if (location.href !== ${JSON.stringify(url)}) return null;
      const result = window.visualStoryResult;
      const failure = document.querySelector(".sb-show-errordisplay #error-message");
      if (failure) return { error: failure.textContent };
      if (result?.storyId !== ${JSON.stringify(id)}) return null;
      if (result.status !== "success") {
        // Name what failed, e.g. the axe rules of an accessibility test set to "error".
        const findings = (result.reporters ?? [])
          .filter((reporter) => reporter.status !== "passed")
          .flatMap((reporter) =>
            (reporter.result?.violations ?? []).map((v) => reporter.type + " " + v.id),
          );
        return { error: "Storybook reported a failed story: " + (findings.join(", ") || result.status) };
      }
      const render = window.__STORYBOOK_PREVIEW__.currentRender;
      return { viewport: render.storyContext().globals.viewport?.value };
    })()`);
    if (status?.error) throw new Error(status.error);
    if (status) return status.viewport;
    await delay(20);
  }
  throw new Error(`Timed out waiting for Storybook to finish ${id}.`);
}

async function compare(expectedPath, actual, exact = false) {
  const baseline = await readFile(expectedPath).catch((error) => {
    if (error.code === "ENOENT") return undefined;
    throw error;
  });
  if (!baseline) return { reason: "baseline missing" };
  if (baseline.equals(actual)) return undefined;
  const expected = PNG.sync.read(baseline);
  const received = PNG.sync.read(actual);
  const width = Math.max(expected.width, received.width);
  const height = Math.max(expected.height, received.height);
  const diff = new PNG({ width, height });
  const padded = (image) => {
    if (image.width === width && image.height === height) return image.data;
    const canvas = new PNG({ width, height });
    PNG.bitblt(image, canvas, 0, 0, image.width, image.height, 0, 0);
    return canvas.data;
  };
  const pixels = pixelmatch(padded(expected), padded(received), diff.data, width, height, {
    threshold,
    includeAA: true,
  });
  const sizeChanged = expected.width !== received.width || expected.height !== received.height;
  if (!exact && !sizeChanged && pixels <= allowedPixels) return undefined;
  const dimensions = `${expected.width}×${expected.height} → ${received.width}×${received.height}`;
  const reason = sizeChanged
    ? `size changed (${dimensions})`
    : `${pixels} pixels differ${exact ? " (different PNG bytes)" : ""}`;
  return { reason, diff: PNG.sync.write(diff) };
}

async function snapshotFiles(directory) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true }).catch(
    (error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    },
  );
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".png"))
    .map((entry) => join(entry.parentPath.slice(directory.length + 1), entry.name))
    .sort();
}

async function writeImage(file, png) {
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, png);
}

async function run(mode, scratch) {
  const executable = findChromium();
  const version = execFileSync(executable, ["--version"], { encoding: "utf8" }).trim();
  if (version !== `Google Chrome for Testing ${chromeVersion}`) {
    throw new Error(
      `Expected Chrome for Testing ${chromeVersion}, got ${version}. Set CHROME_BIN.`,
    );
  }
  const updateRtl = mode === "--update-rtl";
  const update = updateRtl || mode === "--update";
  const selected = updateRtl
    ? [{ ...catalogs[0], variants: [rtl] }]
    : mode === "--prove-regression"
      ? catalogs.slice(0, 1)
      : catalogs;
  const expected = new Set();
  const staged = join(scratch, "baselines");
  let diffs;
  let failures = 0;

  async function mismatch(key, actual, { reason, diff }) {
    console.error(`${key}: ${reason}`);
    failures += 1;
    if (!diffs) {
      await mkdir(diffRoot, { recursive: true });
      diffs = await mkdtemp(join(diffRoot, "run-"));
    }
    await writeImage(join(diffs, key.replace(/\.png$/, ".actual.png")), actual);
    if (diff) await writeImage(join(diffs, key.replace(/\.png$/, ".diff.png")), diff);
  }

  const build = await buildStorybook(scratch);
  // One browser session for every capture; the limit is a backstop against a hung browser, sized
  // for both catalogs on a loaded machine.
  await withChromium({ executable, scratch, timeout: 900_000 }, async (openPage) => {
    const page = await openPage({ ...desktop, initScript: `(${prepareDocument.toString()})()` });
    await serve(build, async (origin) => {
      const response = await fetch(`${origin}/index.json`);
      if (!response.ok) throw new Error("Cannot read the Storybook index.");
      const { entries } = await response.json();
      for (const catalog of selected) {
        const stories = Object.values(entries)
          .filter((entry) => catalog.stories(entry))
          .map(({ id }) => id)
          .sort();
        if (!stories.length) throw new Error(`No entries in the ${catalog.name} Storybook index.`);

        if (mode === "--prove-regression") {
          if (!stories.includes(proofStory)) throw new Error(`Missing proof story ${proofStory}.`);
          const variant = facetVariants.find(({ name }) => name === "facet-light-normal");
          const key = join(catalog.name, variant.name, `${proofStory}.png`);
          const baseline = join(baselines, key);
          const control = await compare(baseline, await capture(page, origin, proofStory, variant));
          if (control)
            throw new Error(`Colour proof requires a matching control: ${control.reason}.`);
          const actual = await capture(page, origin, proofStory, variant, true);
          const result = await compare(baseline, actual);
          if (!result?.diff) throw new Error("The colour override did not produce a pixel diff.");
          console.log("The control matched. Comparing with --t-bg-ground overridden to #ff00a2.");
          await mismatch(key, actual, result);
          return;
        }

        const started = performance.now();
        console.log(
          `Capturing ${stories.length} ${catalog.name} entries × ${catalog.variants.length} variants…`,
        );
        for (const variant of catalog.variants) {
          for (const id of stories) {
            if (!/^[a-z0-9_-]+$/.test(id)) throw new Error(`Unsafe Storybook ID: ${id}`);
            const key = join(catalog.name, variant.name, `${id}.png`);
            if (!variant.smoke) expected.add(key);
            try {
              const actual = catalog.docs
                ? await captureDocs(page, origin, id, variant)
                : await capture(page, origin, id, variant);
              if (variant.smoke) continue;
              if (update) {
                await writeImage(join(staged, key), actual);
              } else {
                const result = await compare(
                  join(baselines, key),
                  actual,
                  mode === "--exact-ltr" && variant.direction !== "rtl",
                );
                if (result) await mismatch(key, actual, result);
              }
            } catch (cause) {
              throw new Error(`Cannot capture ${key}: ${cause.message}`, { cause });
            }
          }
        }
        console.log(`Captured ${catalog.name} in ${elapsed(started)} s.`);
      }
    });
  });

  if (mode !== "--prove-regression") {
    const stale = (await snapshotFiles(baselines)).filter(
      (file) => (!updateRtl || dirname(file) === join("facet", rtl.name)) && !expected.has(file),
    );
    if (update) {
      for (const key of expected) {
        const destination = join(baselines, key);
        await mkdir(dirname(destination), { recursive: true });
        await copyFile(join(staged, key), destination);
      }
      for (const key of stale) await rm(join(baselines, key));
      console.log(`Updated ${expected.size} baselines and removed ${stale.length} stale images.`);
    } else {
      for (const key of stale) console.error(`${key}: stale baseline`);
      failures += stale.length;
      console.log(`${expected.size} snapshots compared, ${failures} failures.`);
    }
  }

  if (diffs) console.error(`Diff images: ${diffs}`);
  return failures ? 1 : 0;
}

const elapsed = (start) => ((performance.now() - start) / 1_000).toFixed(1);
const started = performance.now();
const args = process.argv.slice(2);
const mode = args[0];
if (
  args.length > 1 ||
  (mode && !["--update", "--update-rtl", "--exact-ltr", "--prove-regression"].includes(mode))
) {
  console.error(
    "Usage: node scripts/test-visual.mjs [--update | --update-rtl | --exact-ltr | --prove-regression]",
  );
  process.exitCode = 2;
} else {
  const scratch = await mkdtemp(join(tmpdir(), "facet-visual-"));
  try {
    process.exitCode = await run(mode, scratch);
  } catch (error) {
    console.error(error);
    process.exitCode = 2;
  } finally {
    await rm(scratch, { force: true, recursive: true });
    console.log(`Visual regression finished in ${elapsed(started)} s.`);
  }
}
