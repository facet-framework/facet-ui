import { MDXProvider } from "@mdx-js/react";
import { DocsContainer, type DocsContainerProps } from "@storybook/addon-docs/blocks";
import {
  type AnchorHTMLAttributes,
  createContext,
  type HTMLAttributes,
  type PropsWithChildren,
  useSyncExternalStore,
} from "react";
import { GLOBALS_UPDATED, SET_GLOBALS } from "storybook/internal/core-events";
import { create, type ThemeVars } from "storybook/theming";
import brand from "./generated/brand.json";
import { type ResolvedMode, resolveMode } from "./mode";
import { isStorybookPath, navigate } from "./navigate";

/** The docs theme of each mode; the docs page stands on the app ground like a story. */
const docsThemes: Record<ResolvedMode, ThemeVars> = {
  dark: create({ ...(brand.themes.dark as ThemeVars), appContentBg: brand.themes.dark.appBg }),
  light: create({ ...(brand.themes.light as ThemeVars), appContentBg: brand.themes.light.appBg }),
};

/** The mode the docs page shows, for a block that renders its own palette root. */
export const DocsMode = createContext<ResolvedMode>("dark");

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)");

function subscribeSystem(onChange: () => void) {
  const query = systemDark();
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

type GlobalsEvent = { globals?: Record<string, unknown> };

/** The `tMode` global as the preview last announced it, kept current through the channel. */
function useModeGlobal(channel: DocsContainerProps["context"]["channel"]) {
  return useSyncExternalStore(
    (onChange) => {
      channel.on(GLOBALS_UPDATED, onChange);
      channel.on(SET_GLOBALS, onChange);
      return () => {
        channel.off(GLOBALS_UPDATED, onChange);
        channel.off(SET_GLOBALS, onChange);
      };
    },
    () => {
      const [latest] = (channel.last(GLOBALS_UPDATED) ?? channel.last(SET_GLOBALS) ?? []) as [
        GlobalsEvent?,
      ];
      return latest?.globals?.tMode;
    },
  );
}

/**
 * A short code span without spaces is a name, such as a token or a prop, and never breaks across
 * lines; a longer one may break where it does not fit, so it never widens the page on a phone.
 */
export const nameClass = (children: unknown) =>
  typeof children === "string" &&
  children.length <= (children.startsWith("--") ? 40 : 32) &&
  !/\s/.test(children)
    ? "facet-docs__name"
    : undefined;

const sbUnstyled = (className: string) => `sb-unstyled facet-docs__${className}`;

type Props<T> = PropsWithChildren<HTMLAttributes<T>>;

/**
 * Markdown in the docs speaks FACET's typography roles instead of Storybook's. `sb-unstyled`
 * keeps Storybook's own docs styles off these elements.
 */
export const docsComponents = {
  h1: ({ children, ...props }: Props<HTMLHeadingElement>) => (
    <h1 {...props} className={`${sbUnstyled("h1")} t-text t-text-display`}>
      {children}
    </h1>
  ),
  h2: ({ children, ...props }: Props<HTMLHeadingElement>) => (
    <h2 {...props} className={`${sbUnstyled("h2")} t-text t-text-title`}>
      {children}
    </h2>
  ),
  h3: ({ children, ...props }: Props<HTMLHeadingElement>) => (
    <h3 {...props} className={`${sbUnstyled("h3")} t-text t-text-heading`}>
      {children}
    </h3>
  ),
  h4: ({ children, ...props }: Props<HTMLHeadingElement>) => (
    <h4 {...props} className={`${sbUnstyled("h4")} t-text t-text-subheading`}>
      {children}
    </h4>
  ),
  p: ({ children, ...props }: Props<HTMLParagraphElement>) => (
    <p {...props} className={`${sbUnstyled("p")} t-text t-text-body`}>
      {children}
    </p>
  ),
  ul: ({ children, ...props }: Props<HTMLUListElement>) => (
    <ul {...props} className={`${sbUnstyled("list")} t-text t-text-body`}>
      {children}
    </ul>
  ),
  ol: ({ children, ...props }: Props<HTMLOListElement>) => (
    <ol {...props} className={`${sbUnstyled("list")} t-text t-text-body`}>
      {children}
    </ol>
  ),
  a: ({
    href,
    onClick,
    children,
    ...props
  }: PropsWithChildren<AnchorHTMLAttributes<HTMLAnchorElement>>) => (
    <a
      {...props}
      href={href}
      {...(href?.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
      className={sbUnstyled("link")}
      onClick={(event) => {
        onClick?.(event);
        // A link to another entry opens it in the manager, not inside the docs frame.
        if (isStorybookPath(href) && !event.defaultPrevented) {
          event.preventDefault();
          navigate(href);
        }
      }}
    >
      {children}
    </a>
  ),
  code: ({ children, className, ...props }: Props<HTMLElement>) => (
    <code {...props} className={[className, nameClass(children)].filter(Boolean).join(" ")}>
      {children}
    </code>
  ),
  hr: (props: HTMLAttributes<HTMLHRElement>) => <hr {...props} className={sbUnstyled("rule")} />,
  table: ({ children, ...props }: Props<HTMLTableElement>) => (
    <div className={sbUnstyled("table-wrap")}>
      <table {...props} className="facet-docs__table">
        {children}
      </table>
    </div>
  ),
  blockquote: ({ children, ...props }: Props<HTMLQuoteElement>) => (
    <blockquote {...props} className={`${sbUnstyled("quote")} t-text t-text-lead`}>
      {children}
    </blockquote>
  ),
};

/**
 * The docs page in the mode of the `tMode` global, like the manager and the canvas. The content
 * is a FACET scope, so FACET components and roles render in docs as they do in a story.
 */
export function FacetDocsContainer({
  children,
  context,
  ...rest
}: PropsWithChildren<DocsContainerProps>) {
  const global = useModeGlobal(context.channel);
  const prefersDark = useSyncExternalStore(subscribeSystem, () => systemDark().matches);
  const mode = resolveMode(global, prefersDark);
  return (
    <DocsContainer {...rest} context={context} theme={docsThemes[mode]}>
      <MDXProvider components={docsComponents}>
        <DocsMode.Provider value={mode}>
          <div className="facet-docs" data-t-theme="facet" data-t-mode={mode}>
            {children}
          </div>
        </DocsMode.Provider>
      </MDXProvider>
    </DocsContainer>
  );
}
