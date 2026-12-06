import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import "../facet/styles/index.css";
import { TextProvider } from "../facet/i18n";
import { fixtures } from "./fixtures";
import { SCENARIOS } from "./scenarios";

/**
 * The page the Chromium tests drive (`test/browser`). `window.show(kind, name, palette)` mounts
 * a scenario or one fixture inside a palette root, the way an app stands in its ground.
 */
type Palette = { theme: string; mode: string };

const host = document.getElementById("root")!;
const root = createRoot(host);
const all = fixtures();
let shown = 0;

declare global {
  interface Window {
    fixtureKeys: string[];
    show: (kind: "scenario" | "fixture", name: string, palette: Palette) => void;
  }
}

window.fixtureKeys = Object.keys(all);

window.show = (kind, name, palette) => {
  const Scenario = SCENARIOS[name];
  const view = kind === "scenario" ? <Scenario /> : all[name].element;
  // Committed before this returns: a key pressed next must find the page, not a pending render.
  flushSync(() =>
    root.render(
      <TextProvider locale="en">
        <div
          className="t-app"
          data-t-theme={palette.theme}
          data-t-mode={palette.mode}
          key={++shown}
          style={{ minHeight: "100vh", padding: 24 }}
        >
          {view}
        </div>
      </TextProvider>,
    ),
  );
};
