import type { Decorator, StoryContext } from "@storybook/react-vite";
import { type ReactNode, useLayoutEffect } from "react";
import classicStyles from "../src/design-system/tokens.css?inline";

let mounted = 0;
let sheet: HTMLStyleElement | undefined;

/**
 * The classic stylesheet sets the document's ground, links, focus and scrollbars. It is only in
 * the document while a classic story is on screen, so the FACET stories and the docs keep theirs.
 */
function ClassicStyles({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    mounted += 1;
    if (!sheet) {
      sheet = document.createElement("style");
      sheet.dataset.facetClassic = "";
      sheet.textContent = classicStyles;
      document.head.append(sheet);
    }
    return () => {
      mounted -= 1;
      if (mounted === 0) {
        sheet?.remove();
        sheet = undefined;
      }
    };
  }, []);
  return children;
}

/** The classic components live in `src/components`; their stories are classic stories. */
export const isClassic = (ctx: Pick<StoryContext, "parameters">) =>
  String(ctx.parameters.fileName ?? "").includes("/src/components/");

/** Every classic story stands on paper — the surface is part of the classic design language. */
export const onPaper: Decorator = (Story, ctx) =>
  isClassic(ctx) ? (
    <ClassicStyles>
      <div
        dir={ctx.globals.tDirection === "rtl" ? "rtl" : "ltr"}
        style={{
          background: "var(--t-bg-ground)",
          color: "var(--t-fg-default)",
          fontFamily: "var(--t-font-sans)",
          padding: 24,
          minHeight: ctx.viewMode === "story" ? "100vh" : undefined,
        }}
      >
        <Story />
      </div>
    </ClassicStyles>
  ) : (
    <Story />
  );
