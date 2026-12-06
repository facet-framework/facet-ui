import { Markdown } from "@storybook/addon-docs/blocks";
import type { ComponentType } from "react";
import { docsComponents } from "../docs";

const repository = "https://github.com/facet-framework/facet-ui/blob/main";

/** The documents of `docs/` that have a page in this Storybook, by file name. */
const pages: Record<string, string> = {
  "principles.md": "introduction-principles",
  "writing.md": "introduction-writing",
  "governance.md": "introduction-governance",
  "component-api.md": "introduction-component-api",
  "component-tokens.md": "introduction-component-tokens",
  "conformance.md": "introduction-conformance",
  "data-visualisation.md": "foundations-data-visualisation",
  "states.md": "foundations-interaction-states",
  "accessibility.md": "foundations-accessibility",
};

/**
 * Where a link of a document leads in the Storybook: a document with a page opens that page,
 * any other file of the repository opens on GitHub, and a web address stays as it is.
 * `base` is the folder of the document, relative to the repository root.
 */
export function linkTarget(href: string, base: string): string {
  if (/^[a-z]+:/i.test(href) || href.startsWith("#") || href.startsWith("?path=")) return href;
  const [path, anchor] = href.split("#");
  const file = path.split("/").pop() ?? "";
  if (pages[file]) return `?path=/docs/${pages[file]}--docs${anchor ? `#${anchor}` : ""}`;
  const parts = `${base}/${path}`.split("/");
  const resolved: string[] = [];
  for (const part of parts) {
    if (part === "..") resolved.pop();
    else if (part && part !== ".") resolved.push(part);
  }
  return `${repository}/${resolved.join("/")}${anchor ? `#${anchor}` : ""}`;
}

/**
 * A Markdown document of the repository rendered in the FACET docs typography. The document stays
 * the single source; this page only shows it.
 */
export function DocMarkdown({
  source,
  base = "docs/design-system",
  skipTitle = false,
}: {
  source: string;
  base?: string;
  /** Leaves out the document's own `#` title, for a page that brings its own. */
  skipTitle?: boolean;
}) {
  const Link = docsComponents.a;
  const overrides: Record<string, ComponentType<Record<string, unknown>>> = {
    ...(docsComponents as unknown as Record<string, ComponentType<Record<string, unknown>>>),
    a: ((props: { href?: string }) => (
      <Link {...props} href={props.href ? linkTarget(props.href, base) : undefined} />
    )) as ComponentType<Record<string, unknown>>,
  };
  return (
    <div className="facet-doc-markdown">
      <Markdown options={{ overrides, forceBlock: true }}>
        {skipTitle ? source.replace(/^# .*\n/, "") : source}
      </Markdown>
    </div>
  );
}
