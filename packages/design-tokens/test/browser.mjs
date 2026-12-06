import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { once } from "node:events";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync, spawn } from "node:child_process";

export function findChromium() {
  if (process.env.CHROME_BIN) return process.env.CHROME_BIN;
  const cache = join(homedir(), ".cache/ms-playwright");
  const directories = existsSync(cache) ? readdirSync(cache).sort().reverse() : [];
  const candidates = directories.flatMap((directory) => [
    join(cache, directory, "chrome-linux64/chrome"),
    join(cache, directory, "chrome-headless-shell-linux64/chrome-headless-shell"),
  ]);
  for (const binary of [...candidates, "google-chrome", "chromium", "chromium-browser"]) {
    try {
      execFileSync(binary, ["--version"], { stdio: "ignore" });
      return binary;
    } catch {
      // Try the next Chromium installation.
    }
  }
  throw new Error("Chromium is required. Set CHROME_BIN to a Chrome or Chromium executable.");
}

export const themes = ["facet-dark", "facet-light"];

const samples = {
  color: "--t-ink",
  "background-color": "--t-ground",
  "font-size": "--t-fs-15",
  padding: "--t-s-3",
  "border-radius": "--t-r-ctl",
  "transition-duration": "--t-dur-enter",
};

export function measure(css, names, nestedNames = []) {
  const executable = findChromium();
  const browser = execFileSync(executable, ["--version"], { encoding: "utf8" }).trim();
  const temp = mkdtempSync(join(tmpdir(), "facet-tokens-"));
  try {
    const scopes = [
      ["root", {}],
      ["default", { class: "t-app" }],
      ...themes.map((themeMode) => {
        const [theme, mode] = themeMode.split("-");
        return [themeMode, { "data-t-theme": theme, "data-t-mode": mode }];
      }),
      ...["full", "reduced"].map((motion) => [
        `shell-${motion}`,
        { class: "t-app t-shell", "data-motion": motion },
      ]),
      ["focus", { class: "t-app t-shell", "data-focus": "on" }],
      ["nested", { class: "t-app" }],
      ["nested-reduced", { class: "t-app t-shell", "data-motion": "reduced" }],
      ["nested-focus", { class: "t-app t-shell", "data-focus": "on" }],
    ];
    const page = join(temp, "index.html");
    writeFileSync(
      page,
      `<!doctype html><meta charset="utf-8"><style>${css}</style>
      <pre id="result"></pre><script>
      const output = {};
      for (const [name, attrs] of ${JSON.stringify(scopes)}) {
        let scope = name === "root" ? document.documentElement : document.createElement("div");
        for (const [key, value] of Object.entries(attrs)) scope.setAttribute(key, value);
        if (name !== "root") document.body.append(scope);
        if (name === "focus" || name === "nested-focus") {
          const child = document.createElement("div");
          child.className = "t-shell__main";
          scope.append(child);
          scope = child;
        }
        if (name.startsWith("nested")) {
          const child = document.createElement("div");
          child.dataset.tTheme = "facet";
          child.dataset.tMode = "light";
          scope.append(child);
          scope = child;
        }
        const sample = document.createElement("div");
        scope.append(sample);
        const samples = ${JSON.stringify(samples)};
        for (const [property, token] of Object.entries(samples)) {
          sample.style.setProperty(property, "var(" + token + ")");
        }
        const computed = getComputedStyle(scope);
        const sampleStyle = getComputedStyle(sample);
        const read = (style, keys) => Object.fromEntries(keys.map(
          (key) => [key, style.getPropertyValue(key).trim()]
        ));
        output[name] = {
          values: read(computed, ${JSON.stringify(names)}),
          sample: read(sampleStyle, [...Object.keys(samples), "color-scheme"]),
        };
        if (name.startsWith("nested") && ${nestedNames.length}) {
          output[name].roles = read(computed, ${JSON.stringify(nestedNames)});
        }
      }
      document.querySelector("#result").textContent = JSON.stringify(output);
      </script>`,
    );
    const results = {};
    for (const motion of ["full", "reduce"]) {
      const args = [
        "--headless",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--dump-dom",
        `--user-data-dir=${join(temp, motion)}`,
      ];
      if (motion === "reduce") args.push("--force-prefers-reduced-motion");
      const html = execFileSync(executable, [...args, pathToFileURL(page).href], {
        encoding: "utf8",
        timeout: 30_000,
        stdio: ["ignore", "pipe", "ignore"],
      });
      const json = html.match(/<pre id="result">(.+?)<\/pre>/)?.[1];
      if (!json) throw new Error("Chromium did not return computed token values.");
      results[motion] = JSON.parse(
        json.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&"),
      );
    }
    return { browser, results };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

/**
 * Paints `color: var(role)` for each role in each theme scope and reads the pixel back, next to
 * the expected sRGB value painted the same way. A translucent colour is painted opaque and
 * reports its alpha byte, so the result is the colour and the alpha a painted layer holds.
 */
export function computeRoleColours(css, expected) {
  const executable = findChromium();
  const browser = execFileSync(executable, ["--version"], { encoding: "utf8" }).trim();
  const temp = mkdtempSync(join(tmpdir(), "facet-tokens-"));
  try {
    const page = join(temp, "index.html");
    writeFileSync(
      page,
      `<!doctype html><meta charset="utf-8"><style>${css}</style>
      <pre id="result"></pre><script>
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d", { colorSpace: "srgb", willReadFrequently: true });
      const hex = (bytes) => "#" + bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
      // The computed colour with its alpha moved out: the opaque colour paints the pixel.
      const paint = (computed) => {
        const probe = document.createElement("span");
        probe.style.color = computed;
        document.body.append(probe);
        const value = getComputedStyle(probe).color;
        probe.remove();
        const alpha = Number(
          (value.startsWith("rgba(") ? /,\\s*([\\d.]+)\\)$/ : /\\/\\s*([\\d.]+)\\)$/).exec(value)?.[1] ?? 1,
        );
        const opaque = value.startsWith("rgba(")
          ? value.replace(/^rgba\\((.*),\\s*[\\d.]+\\)$/, "rgb($1)")
          : value.replace(/\\s*\\/\\s*[\\d.]+\\)$/, ")");
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = "#000";
        context.fillRect(0, 0, 1, 1);
        context.fillStyle = opaque;
        context.fillRect(0, 0, 1, 1);
        const bytes = [...context.getImageData(0, 0, 1, 1).data.slice(0, 3)];
        const alphaByte = Math.round(alpha * 255);
        return hex(alphaByte === 255 ? bytes : [...bytes, alphaByte]);
      };
      const output = {};
      for (const [themeMode, roles] of Object.entries(${JSON.stringify(expected)})) {
        const [theme, mode] = themeMode.split("-");
        const scope = document.createElement("div");
        scope.dataset.tTheme = theme;
        scope.dataset.tMode = mode;
        document.body.append(scope);
        const probe = document.createElement("span");
        scope.append(probe);
        output[themeMode] = {};
        for (const [name, value] of Object.entries(roles)) {
          probe.style.color = "var(" + name + ")";
          const computed = getComputedStyle(probe).color;
          output[themeMode][name] = { computed, actual: paint(computed), expected: paint(value) };
        }
      }
      document.querySelector("#result").textContent = JSON.stringify(output);
      </script>`,
    );
    const html = execFileSync(
      executable,
      [
        "--headless",
        "--no-sandbox",
        "--disable-dev-shm-usage",
        "--dump-dom",
        `--user-data-dir=${join(temp, "profile")}`,
        pathToFileURL(page).href,
      ],
      { encoding: "utf8", timeout: 30_000, stdio: ["ignore", "pipe", "ignore"] },
    );
    const json = html.match(/<pre id="result">(.+?)<\/pre>/)?.[1];
    if (!json) throw new Error("Chromium did not return computed role colours.");
    return { browser, results: JSON.parse(json.replaceAll("&amp;", "&")) };
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

const SESSION_TIMEOUT_MS = 40_000;

/**
 * Opens `html` in a headless Chromium page over the DevTools protocol, with the given media
 * features emulated (`[{ name: "forced-colors", value: "active" }]`), and hands `run` a
 * small page handle. The browser always exits with the session, whatever `run` does.
 */
export async function withPage(html, { features = [], width = 1000, height = 900 }, run) {
  return withChromium({}, async (openPage) => {
    const page = await openPage({ width, height, features, html });
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if ((await page.evaluate("document.readyState")) === "complete") return run(page);
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error("Chromium did not finish loading the page.");
  });
}

export async function withChromium(
  { executable = findChromium(), timeout = SESSION_TIMEOUT_MS, scratch = tmpdir() },
  run,
) {
  const temp = mkdtempSync(join(scratch, "facet-chromium-"));
  const child = spawn(
    executable,
    [
      "--headless",
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-background-timer-throttling",
      "--disable-renderer-backgrounding",
      "--force-color-profile=srgb",
      "--lang=en-US",
      "--remote-debugging-port=0",
      `--user-data-dir=${join(temp, "profile")}`,
      "about:blank",
    ],
    { env: { ...process.env, TMPDIR: temp }, stdio: ["ignore", "ignore", "pipe"] },
  );
  const stopped = new Promise((resolve) => child.once("close", resolve));
  const timer = setTimeout(() => child.kill("SIGKILL"), timeout);
  const pending = new Map();
  let socket;
  try {
    const endpoint = await new Promise((resolve, reject) => {
      let log = "";
      child.stderr.on("data", (chunk) => {
        log = (log + chunk).slice(-8192);
        const match = log.match(/DevTools listening on (ws:\/\/\S+)/);
        if (match) resolve(match[1]);
      });
      child.once("error", reject);
      child.once("exit", () => reject(new Error(`Chromium exited before it listened:\n${log}`)));
    });
    socket = new WebSocket(endpoint);
    await once(socket, "open");
    let next = 0;
    socket.addEventListener("message", ({ data }) => {
      const message = JSON.parse(data);
      if (!pending.has(message.id)) return;
      const { resolve, reject } = pending.get(message.id);
      pending.delete(message.id);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    });
    socket.addEventListener("close", () => {
      for (const { reject } of pending.values()) reject(new Error("Chromium disconnected."));
      pending.clear();
    });
    const call = (method, params = {}, sessionId) =>
      new Promise((resolve, reject) => {
        if (socket.readyState !== WebSocket.OPEN) {
          reject(new Error("Chromium disconnected."));
          return;
        }
        const id = ++next;
        pending.set(id, { resolve, reject });
        socket.send(JSON.stringify({ id, method, params, sessionId }));
      });

    return await run(async ({ width, height, features = [], initScript, html }) => {
      const { targetId } = await call("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await call("Target.attachToTarget", { targetId, flatten: true });
      const send = (method, params) => call(method, params, sessionId);
      const resize = (width, height) =>
        send("Emulation.setDeviceMetricsOverride", {
          width,
          height,
          deviceScaleFactor: 1,
          mobile: false,
        });
      const emulateMedia = (features) => send("Emulation.setEmulatedMedia", { features });
      await send("Page.enable");
      await resize(width, height);
      await emulateMedia(features);
      if (initScript) {
        await send("Page.addScriptToEvaluateOnNewDocument", { source: initScript });
      }
      const page = {
        resize,
        emulateMedia,
        async navigate(url) {
          const { errorText } = await send("Page.navigate", { url });
          if (errorText) throw new Error(`Chromium could not navigate to ${url}: ${errorText}`);
        },
        /** Evaluates an expression in the page and returns its JSON value. */
        async evaluate(expression) {
          const { result, exceptionDetails } = await send("Runtime.evaluate", {
            expression,
            returnByValue: true,
            awaitPromise: true,
          });
          if (exceptionDetails)
            throw new Error(exceptionDetails.exception?.description ?? "evaluate");
          return result.value;
        },
        /** Presses a key as the keyboard does, so `:focus-visible` applies. */
        async press(key, code = key) {
          for (const type of ["rawKeyDown", "keyUp"]) {
            await send("Input.dispatchKeyEvent", {
              type,
              key,
              code,
              windowsVirtualKeyCode: key === "Tab" ? 9 : 0,
            });
          }
        },
        async screenshot(path, clip) {
          const { data } = await send("Page.captureScreenshot", {
            format: "png",
            ...(clip && { clip: { ...clip, scale: 1 }, captureBeyondViewport: true }),
          });
          const png = Buffer.from(data, "base64");
          if (path) writeFileSync(path, png);
          return png;
        },
      };
      if (html !== undefined) {
        const file = join(temp, `${targetId}.html`);
        writeFileSync(file, html);
        await page.navigate(pathToFileURL(file).href);
      }
      return page;
    });
  } finally {
    clearTimeout(timer);
    socket?.close();
    if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    await stopped;
    rmSync(temp, { recursive: true, force: true });
  }
}
