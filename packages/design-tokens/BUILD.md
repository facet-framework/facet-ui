# Design token build

## Build

`node scripts/build.mjs` reads the DTCG sources in `tokens/`, resolves them for both modes of
the FACET palette, runs the gates of the public contract, checks every declared colour pair
and writes the outputs to `dist/`. The package runs it before it is packed.

## Sources

| Folder                   | Holds                                                                                                                 | Emitted                                         |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| `primitives.tokens.json` | The palette and the scales                                                                                            | Never: resolved into the tokens that read them  |
| `roles/`                 | The public roles: `foundation` (space, type, radius, motion, layers, layout) and `facet-{dark,light}` (colour, depth) | `tokens.css`, `public-tokens.json`, `tokens.js` |
| `internal/`              | Component tokens, the Classic tokens and the roles only components read                                               | `internal/components.css`                       |
| `modes/`                 | Reduced motion (browser and shell) and focus mode                                                                     | Both, on the mode's selector                    |
| `constants/`             | Breakpoints and container widths                                                                                      | `tokens.js` only                                |

A path is public when a file in `roles/` declares it; nothing else decides it.

## Gates

The build fails, before it writes a file, when

- **Budget:** the public list holds more than 100 names;
- **Snapshot:** the public list differs from `public-tokens.snapshot.json`, naming each added
  and removed name. A change to the list needs an accepted RFC and updates the snapshot in the
  same change;
- **On scale:** a public space step, text size, radius or duration lies off its scale in a
  mode or a mode override (space 2–48 px, text 12–64 px, radius 6/12/18 px and the pill,
  durations 120/240/360 ms and 0 for motion that is off);
- **Unused primitive:** a primitive that no token, mode or constant reads;
- **Contrast** and **series distance** (below).

`scripts/gates.mjs` holds the first four; `test/gates.test.mjs` proves each fails.

The format and resolver modules are defined in [DTCG 2025.10](https://www.designtokens.org/tr/2025.10/).

## Scope and compatibility

There is one palette, FACET, in two modes (`dark`, `light`). The CSS keeps FACET dark on a
default app, theme and mode on nested scope roots, and the shell's focus and motion
attributes. Browser-level reduced motion and shell-level reduced motion keep their respective
durations.

Text sizes are written in `rem` and line heights without a unit. Weight and tracking belong to
the `.t-text-*` classes of `@facet-tools/ui`.

The build generates `migration.json` and `tokens-deprecated.css` from
`migration.source.json`. An entry is a direct target string, an object with an `alias`,
context-specific `candidates` and an optional `valueChange` (`"old → new"`, required when the
successor has a different value), or an object with a `report` message and an optional
`uiStyle` replacement. A target is always a public role. A name whose successor is internal or
gone is reported, never aliased. The glow and dot-grid aliases resolve to the geometry in UI's
`src/facet/styles/base.css`. The codemod applies their replacements when the source imports
`@facet-tools/ui/styles.css`. The Chromium fixture records the legacy declaration inventories
for the token and shell stylesheets and the revision used for the measurements. The legacy UI
stylesheet loads `tokens-classic.css` to retain the original unthemed Classic palette and
scale.

## Migrating a project

```sh
npx @facet-tools/design-tokens migrate src --dry-run
npx @facet-tools/design-tokens migrate src
npx @facet-tools/design-tokens check src
```

The CLI takes files or directories and skips `.git`, `node_modules` and `dist`
below each scan root. Both commands recognize `var()` references,
custom-property declarations and exact-name string literals. They skip comments.
A space name maps to the step of its value. Where a name needs a different role per
property (an intent colour as text or as a fill), the CSS property decides, and a selector
can resolve cases where the property has no mapping. `migrate` prints the value change of
every name it replaced.

The CLI scans unprefixed Classic names in projects that depend on
`@facet-tools/ui` or `@facet-tools/design-tokens`, or import
`@facet-tools/ui/tokens.css` or `@facet-tools/design-tokens/tokens-classic.css`.
Legacy `--t-` names in the migration map are always eligible. Both commands show
app-owned Classic names in one summary line and leave them alone. Scan the
package root to include all local declarations. A narrower scan prints a warning.
Dynamic names are listed for manual review. The migration summary shows
replacements by source and target name.

`check` exits with code 1 when it finds an eligible mapped name.

## Colour

- **Primitives** are ramps named by tone: `ref.color.slate.16` is slate at OKLCH
  lightness 0.16. A primitive is never emitted; the roles carry its value. Each tone stores the
  OKLCH `components` after CSS Color 4 gamut mapping to sRGB, and the `hex` they
  paint. There are no Display P3 values.
- **Output** is `oklch(L C H)` for every colour in every stylesheet, and
  `oklch(L C H / A)` when translucent: `oklch(0.1593 0.0111 267.98)`,
  `oklch(0.9393 0.0116 264.51 / 0.06)`. Lightness and chroma have four decimals, hue
  two, alpha its source value; trailing zeros are dropped. An achromatic colour keeps
  the hue `none`: it paints the same as `0`, and an interpolation in OKLCH takes the
  other colour's hue instead of turning towards red. No hex fallback is emitted; a
  repeated custom property is not a fallback, the last declaration wins.
- **Paint check.** The build converts every emitted `oklch()` to sRGB as CSS Color 4
  does and fails when its 8-bit pixel differs from the token's `hex`, naming the
  token, the emitted value and both pixels. At these decimals every channel lands
  within 0.08 of an 8-bit step, far from a rounding boundary.
- **Roles** in `roles/facet-<mode>.tokens.json` point to a tone. A translucent role keeps
  the tone by JSON Pointer (`components` and `hex`) and adds its own `alpha`.
- **Shadows** are role tokens of each theme with inline colours, emitted as `oklch()`
  with their exact alpha. They carry no contrast target.
- **Classic palette.** `tokens/classic-compatibility.json` keeps the original sRGB
  values; `tokens-classic.css` writes each as the `oklch()` that paints the same pixel
  and alpha, and the build fails when one does not.
- **JavaScript.** `resolvedTokens` holds the emitted values of the public roles.
  `resolvedTokensSrgb` holds the same roles in
  sRGB for canvas, WebGL and colour maths: hex, eight digits when translucent (the
  alpha byte rounds the source alpha, `0.06` becomes `0f`), and shadow colours as
  `rgba()`.

## Contrast

`contrast.pairs.json` declares every foreground and background pair the components
draw, with its minimum (4.5:1 for text, 3:1 for icons, outlines, the focus ring and
data series). A placeholder (`{intent}`, `{n}`) takes each value of its list, and
`@group` stands for every background of a group. `a over b` is `a` painted over `b`.

The build resolves every role, public and internal, in each mode, takes the pixel each emitted
`oklch()` paints with its alpha byte, composites translucent layers in gamma-encoded
sRGB with 8-bit rounding as a browser paints them, and computes the
WCAG 2.x ratio. Any pair below its target fails the build with the set, the pair, both
painted values and the target. `dist/contrast.json` lists every pair with its ratio,
target and APCA Lc (information only). Pairs without a target, such as disabled
controls and decoration, are listed under `info`.

`test/fixtures/design-palette.json` holds the approved value of every public colour role in
each mode. The tests check that the build resolves each role to it and that Chromium paints
each role's `oklch()` as that pixel and alpha. The legacy fixture keeps every other value
frozen, compared by the pixel each colour paints: a legacy name keeps its value unless the
design changed its target role or its migration entry declares a `valueChange`.

## Forced colours

`tokens/forced-colors.json` sits beside the DTCG sources because a DTCG colour cannot hold a
system colour; the contrast check does not measure it. Under `forced-colors: active` every
listed role takes its system colour, and the selected option of a control, raised without a
ring in both modes, takes a `Highlight` ring.

## Foundations

The roles, their use and the do and don't of each are in the Storybook, one page per
foundation in
[`.storybook/pages/foundations`](https://github.com/facet-framework/facet-ui/tree/main/.storybook/pages/foundations). Components use the role, never the number: the
`foundation-literals` test lists the raw lengths, durations and layers that remain in
component CSS and fails when a stylesheet gains one. The remaining literals are the
baseline in `test/fixtures/foundation-literals.baseline.json`. A change that removes literals
must lower it. `UPDATE_FOUNDATION_BASELINE=1` rewrites it.

`tokens.js` exports `breakpoints` and `mediaQueries`, because a custom property cannot appear
in a media query. The `foundation-literals` test requires every `@media` width in component
CSS to be one of them.

## Component tokens

`internal/component.tokens.json` (spacing and radius, in the common set) and
`internal/component-color.tokens.json` (surface, text, border, depth and state colours, in
each mode) give each component its own token for every role its CSS reads in those
categories. Each points at a role, so the defaults reproduce the roles exactly. The rules, the
names and the check are in
[component tokens](https://github.com/facet-framework/facet-ui/blob/main/docs/design-system/component-tokens.md). The build side:

- **Overrides.** A token that points at a role a motion or focus override changes is
  declared again on the override's selector, next to the role, because a custom property is
  computed where it is declared. A mode may only change a common token; the build fails
  otherwise.
- **Names.** The build fails when two paths emit the same custom property, such as
  `chart.legend-gap` and `chart-legend.gap`.
- **Export.** `internal/tokens.dtcg.json` keeps the role behind every component token in
  `$extensions["tools.facet"].refersTo`, and its `public` flag.

## Why a custom resolver

Style Dictionary 5.8.0 on Node.js 24.22.3, using the CSS transform group with
`usesDtcg: true`, produced these results for DTCG 2025.10 inputs.

| Input                                                                                                    | Result                                                 |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Dimension token `base` with a value of 4 px and `alias` with `$value: "{base}"`                          | Both resolved to `4px`.                                |
| A third token with `$ref: "#/base"`                                                                      | The output omitted this token.                         |
| Resolver document with an inline base set, two theme contexts, two mode contexts and a `resolutionOrder` | Returned zero tokens from `getPlatformTokens("css")`.  |
| Four calls with the base and each theme/mode input merged explicitly                                     | All four resolved their brace aliases and mode values. |

The package uses a small Node resolver because Style Dictionary would need
separate adapters for JSON Pointers and resolver contexts. The build supports the
DTCG subset these sources use and has no added dependencies. Style Dictionary's
[2025.10 support tracker](https://github.com/style-dictionary/style-dictionary/issues/1579)
covers its upstream support.
