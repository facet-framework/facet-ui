# @facet-tools/design-tokens

The design tokens of the FACET design system: 87 public roles for colour, typography,
space, size, radius, motion, depth, layers and layout, in the FACET palette, dark and light.
Requires Node.js 22.18 or later.

```sh
npm install @facet-tools/design-tokens
```

`@facet-tools/ui` depends on this package and includes its CSS in `styles.css`. Install
it on its own to read the tokens without the components.

## Use the tokens

```css
@import "@facet-tools/design-tokens/tokens.css";

.card {
  background: var(--t-bg-raised);
  color: var(--t-fg-default);
  padding: var(--t-space-lg);
  border-radius: var(--t-radius-panel);
}
```

```html
<div class="t-app" data-t-theme="facet" data-t-mode="light">…</div>
```

A scope root is `.t-app` or any element with `data-t-theme`; it sets theme and mode
together. Every text and control pair meets WCAG AA in both modes.

The public tokens are listed in `public-tokens.json`, with their group, description and
values. Anything else under `--t-` is internal to `@facet-tools/ui` and may change in any
release; `@facet-tools/stylelint-config` reports a stylesheet that reads one.

Every colour is written as `oklch()`, inside the sRGB gamut, without a hex fallback:
Chrome and Edge 111, Firefox 113 and Safari 15.4 or later. `resolvedTokensSrgb` gives the
same values in sRGB for canvas, WebGL and colour maths.

## Exports

| Export                                               | Content                                                                                                                                                                                                                                                          |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@facet-tools/design-tokens`                         | `tokens` (a typed `var(--t-…)` reference per public role), `resolvedTokens` (values per mode, colours as `oklch()`), `resolvedTokensSrgb` (the same in sRGB hex), `readToken(element, name)`, `breakpoints`, `mediaQueries`, `containers` and `containerQueries` |
| `@facet-tools/design-tokens/tokens.css`              | Every public role for every scope, inside `@layer facet.tokens`                                                                                                                                                                                                  |
| `@facet-tools/design-tokens/public-tokens.json`      | The public contract: every role with its group, type, description and values                                                                                                                                                                                     |
| `@facet-tools/design-tokens/internal/components.css` | The component tokens of `@facet-tools/ui`, inside `@layer facet.internal`; not for applications                                                                                                                                                                  |
| `@facet-tools/design-tokens/tokens-deprecated.css`   | Deprecated names as aliases of their roles                                                                                                                                                                                                                       |
| `@facet-tools/design-tokens/tokens-classic.css`      | The Classic palette for documents without `data-t-theme`                                                                                                                                                                                                         |
| `@facet-tools/design-tokens/tokens.dtcg.json`        | The public roles per mode in the DTCG 2025.10 format                                                                                                                                                                                                             |
| `@facet-tools/design-tokens/contrast.json`           | Every declared colour pair with its contrast ratio and target                                                                                                                                                                                                    |
| `@facet-tools/design-tokens/migration.json`          | The map from deprecated names to their roles, with the change of value where there is one                                                                                                                                                                        |

## Migrate deprecated names

```sh
npx @facet-tools/design-tokens migrate src --dry-run
npx @facet-tools/design-tokens migrate src
npx @facet-tools/design-tokens check src
```

`migrate` rewrites deprecated token names in CSS, JS, TS and TSX files, prints the value
change of every name whose successor has a different value, and lists what it cannot
rewrite, such as dynamic names, for manual review. `--dry-run` shows the
replacements without writing. `check` lists deprecated names and exits with code 1 when it
finds one. Both take files or directories and skip `.git`, `node_modules` and `dist`.

[BUILD.md](./BUILD.md) describes the build, the contrast check and the migration rules.

## License

Apache-2.0
