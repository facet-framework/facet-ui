# @facet-tools/stylelint-config

Use the FACET design system rules with Stylelint 16 and Node.js 22.18 or later.

```sh
pnpm add -D stylelint@16 @facet-tools/stylelint-config
```

```js
// stylelint.config.mjs
export default {
  extends: ["@facet-tools/stylelint-config"],
};
```

| Rule                                  | Use instead                                                                                                           |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `facet/no-physical-direction`         | Logical sides such as `inset-inline-start`, `border-start-end-radius`, `text-align: start` and `float: inline-start`. |
| `facet/no-raw-color`                  | Colour roles. CSS system colours, `currentColor`, `transparent` and blends of role references are supported.          |
| `facet/no-raw-px`                     | Typography, spacing and radius roles. Zero lengths, relative units and unrelated dimensions are supported.            |
| `facet/no-raw-duration`               | Motion roles for durations and delays. `0s` and `0ms` are allowed.                                                    |
| `facet/no-raw-z-index`                | Layer roles or `auto`.                                                                                                |
| `facet/no-primitive-token`            | Role or component tokens. The design-tokens package owns the `--t-ref-*` primitives.                                  |
| `facet/no-reserved-token-declaration` | An application namespace or the component's `--_t-*` inputs. Generated CSS owns the `--t-*` declarations.             |
| `facet/no-deprecated-token`           | Current tokens from the matching design-tokens release.                                                               |
| `facet/known-token`                   | A name of the public contract in `public-tokens.json`. Names primitives, internal, deprecated and misspelt names.     |
| `facet/no-token-arithmetic`           | One step of the space, text-size or radius scale. Negation and `100% - step` are allowed.                             |

`facet/no-deprecated-token` reads `migration.json` from the exact version of
`@facet-tools/design-tokens` pinned by this config's dependency.
`facet/known-token` reads `public-tokens.json` and `internal/token-names.json` from the same
release. Internal names belong to `@facet-tools/ui` and change without notice; the package's own
stylesheets set `"facet/known-token": [true, { allowInternal: true }]`, and `ignore` takes a list
of patterns for values a component receives at runtime through `style`.
`facet/no-raw-z-index` deliberately flags numeric layer values, including
`z-index: 0` and `z-index: -1`. Set `"facet/no-raw-px": [true, { allProperties: true }]`
to check nonzero pixel lengths in all declarations, including custom properties.

Lint application source CSS and exclude generated stylesheets. A declaration that must
preserve a product-specific value can use a targeted Stylelint suppression with a reason.

```css
.partner-logo {
  /* stylelint-disable-next-line facet/no-raw-color -- Required partner brand colour. */
  fill: #0166cc;
}
```
