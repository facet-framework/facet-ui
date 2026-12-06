import type { Decorator, Preview } from "@storybook/react-vite";
import { type ReactNode, useSyncExternalStore } from "react";
import { directionGlobal } from "./direction";
import "./preview-fonts.css";
import "../src/facet/styles/index.css";
import "./docs.css";
import "./blocks/blocks.css";
import "./storybook-chrome.css";
import { TextProvider } from "../src/facet/i18n";
import { isClassic, onPaper } from "./classic";
import { ComponentPage } from "./blocks/ComponentPage";
import { FacetDocsContainer } from "./docs";
import { modeItems, type ResolvedMode, resolveMode } from "./mode";

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function subscribeSystem(onChange: () => void) {
  const query = systemDark();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

type FrameProps = {
  mode: ResolvedMode;
  direction: "ltr" | "rtl";
  bare: boolean;
  fill: boolean;
  children: ReactNode;
};

/**
 * One FACET app scope. The canvas is one plain app ground from edge to edge, without the
 * app's glow, so a story never sits on a tint that ends halfway down.
 */
function AppFrame({ mode, direction, bare, fill, children }: FrameProps) {
  return (
    <div
      dir={direction}
      className="t-app"
      data-t-theme="facet"
      data-t-mode={mode}
      style={{
        minHeight: fill ? "100vh" : undefined,
        padding: bare ? 0 : 24,
        background: "var(--t-app-bg)",
      }}
    >
      {children}
    </div>
  );
}

function ModeFrame({
  mode,
  ...frame
}: Omit<FrameProps, "mode" | "children"> & { mode: unknown; children: () => ReactNode }) {
  const prefersDark = useSyncExternalStore(subscribeSystem, () => systemDark().matches);
  if (mode !== "all") {
    return (
      <AppFrame {...frame} mode={resolveMode(mode, prefersDark)}>
        {frame.children()}
      </AppFrame>
    );
  }
  return (
    <div className="facet-side-by-side">
      {(["dark", "light"] as const).map((side) => (
        <AppFrame key={side} {...frame} mode={side}>
          <span className="facet-side-by-side__label t-text t-text-micro t-text--caps t-text--muted">
            {side}
          </span>
          {frame.children()}
        </AppFrame>
      ))}
    </div>
  );
}

/** Every FACET story stands in the app ground of the mode chosen in the toolbar. */
const inApp: Decorator = (Story, ctx) =>
  isClassic(ctx) ? (
    <Story />
  ) : (
    <ModeFrame
      mode={ctx.globals.tMode}
      direction={ctx.globals.tDirection === "rtl" ? "rtl" : "ltr"}
      bare={ctx.parameters.layout === "fullscreen"}
      fill={ctx.viewMode === "story"}
    >
      {() => <Story />}
    </ModeFrame>
  );

/** Every story speaks the language chosen in the toolbar; English is the default. */
const inLanguage: Decorator = (Story, ctx) => (
  <TextProvider locale={(ctx.globals.tLang as string) ?? "en"}>
    <Story />
  </TextProvider>
);

const preview: Preview = {
  globalTypes: {
    tMode: {
      description: "Colour mode of the manager, the canvas and the docs",
      toolbar: { title: "Mode", icon: "mirror", items: [...modeItems], dynamicTitle: true },
    },
    tDirection: directionGlobal,
    tLang: {
      description: "Language",
      toolbar: {
        title: "Language",
        icon: "globe",
        items: [
          { value: "de", title: "German" },
          { value: "en", title: "English" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { tMode: "system", tDirection: "ltr", tLang: "en" },
  parameters: {
    controls: { matchers: { color: /(background|color)$/i, date: /Date$/i } },
    a11y: {
      // Every story fails its test on an axe violation; known exceptions set `todo` locally.
      test: "error",
      options: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"],
        },
      },
    },
    docs: {
      container: FacetDocsContainer,
      page: ComponentPage,
      toc: {
        headingSelector: "h2",
        // Headings inside a gallery tile belong to the story, not to the page.
        ignoreSelector: ".docs-story *, .skip-toc, .facet-gallery__preview *",
        disable: false,
      },
      codePanel: true,
    },
    viewport: {
      options: {
        desktop: {
          name: "Desktop 1440",
          styles: { width: "1440px", height: "900px" },
          type: "desktop",
        },
        laptop: {
          name: "Laptop 1280",
          styles: { width: "1280px", height: "800px" },
          type: "desktop",
        },
        tablet: {
          name: "Tablet 834",
          styles: { width: "834px", height: "1112px" },
          type: "tablet",
        },
        mobile: { name: "Mobile 390", styles: { width: "390px", height: "844px" }, type: "mobile" },
      },
    },
    options: {
      storySort: {
        order: [
          "Introduction",
          [
            "Welcome",
            "Get started",
            "Principles",
            "Writing",
            "Governance",
            "Component API",
            "Component tokens",
            "Conformance",
            "Changelog",
          ],
          "Foundations",
          [
            "Overview",
            "Colour",
            "Typography",
            "Space",
            "Radius and borders",
            "Elevation and layers",
            "Motion",
            "Layout and breakpoints",
            "Interaction states",
            "Data visualisation",
            "Accessibility",
          ],
          "Tokens",
          ["Reference", "Migration"],
          "Components",
          ["Overview", "Actions", "Inputs", "Navigation", "Feedback", "Data display", "Layout"],
          "Patterns",
          ["Overview", "*"],
          "Templates",
          ["Overview", "*", "Screens"],
          "Deprecated",
        ],
      },
    },
  },
  decorators: [onPaper, inApp, inLanguage],
  tags: ["autodocs"],
};

export default preview;
