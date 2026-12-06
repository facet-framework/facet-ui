# ADR 0001: The FACET Design System

- Status: accepted
- Date: 2026-11-26

## Context

FACET UI ships components, but the applications built with it do not look alike. A count
with `scripts/design-audit.mjs` found:

- **Colour sprawl:** 77 distinct six-digit hex colours in the CSS of FACET UI alone, and
  several hundred across the applications built with it.
- **Two generations in FACET UI:** two token sets (`design-system/` and `--t-`) and two
  component generations (18 components with computed inline styles, 85 styled by CSS
  classes).
- **Value names:** tokens are named after their value (`--t-fs-12`, `--t-s-3`), so every
  application decides on its own which size a label has, and applications add local custom
  properties to give the values roles.
- **Literal lengths:** 493 length literals in FACET UI's own component CSS, and thousands
  in the applications.
- **No source outside CSS:** values live only in CSS, where nothing can validate, export,
  document or contrast-check them.
- **Contrast gaps:** several pairs miss WCAG 2.2 AA. Control outlines measure 1.4–1.6:1.
  Muted text on sunken wells in the light themes measures 3.8–4.0:1.
- **No guidelines or checks:** there are no guideline pages, and nothing checks an
  application against the system.

This record fixes the architecture of the design system.

## Decisions

### 1. A public contract of roles and a reserved namespace

| Tier      | Purpose                          | Who may read it                       | Where it is emitted                         |
| --------- | -------------------------------- | ------------------------------------- | ------------------------------------------- |
| Primitive | Raw palette and scales           | Only the build                        | Nowhere: resolved when the tokens are built |
| Role      | A value by its job               | Applications and components           | `tokens.css`, `--t-{category}-…`            |
| Internal  | One component's parts and states | Only `@facet-tools/ui` and its styles | `internal/components.css`, `--t-…`          |

- **The public contract** is the list of role names in `public-tokens.json`. It holds 87
  names and has a budget of 100. A new public name needs an RFC (see governance); the build
  fails above the budget and when the list differs from its reviewed snapshot.
- **Internal tokens** are the component tokens, the Classic tokens and the few roles only a
  component reads (pressed, disabled, inverse, skeleton). They may change in any release.
  `facet/known-token` reports an application that reads one.
- `--t-` is reserved for generated token files. The lint configuration fails any
  `--t-` declaration outside them.
- Component inputs are values a component sets at runtime through `style`. They use
  `--_t-{component}-{input}`, for example `--_t-indicator-x` or `--_t-counter-value`.
- Applications use their own prefix (for example `--atlas-`) for their own custom
  properties, never `--t-`.
- A component may not be named after a category (`text`, `size`, `focus`, `layer`, …).
  Otherwise one of its tokens could look like a role.

An application never reads a primitive or an internal token. A mode changes which primitive
a role resolves to, never a component.

### 2. One source in DTCG 2025.10

- **Location:** all tokens live in `packages/design-tokens/tokens/*.tokens.json`, in the
  DTCG format 2025.10.
- **Metadata:** every token carries `$description`. A deprecated token carries
  `$deprecated` with its replacement.
- **Colour format:** primitive colours are written in OKLCH, with the sRGB `hex` the
  components paint. The build maps out-of-gamut values to sRGB by CSS Color 4 gamut mapping.
  The CSS writes every colour, translucent washes and shadows included, as `oklch()`; the
  JavaScript export also carries the sRGB values for canvas and WebGL.
- **Values without a DTCG type:** gradients with geometry (glow, dot grid) and `linear()`
  spring curves stay in component CSS rather than in tokens.
- **Resolved sets:** each mode of the one palette (FACET dark and FACET light) is one
  resolved set. Reduced motion and focus mode override a few common roles on their own
  selectors.
- **Build tool:** a small resolver in `packages/design-tokens/scripts` reads the sources.
  Style Dictionary 5 does not resolve `$ref` pointers and resolver contexts of DTCG 2025.10
  without separate adapters; `packages/design-tokens/BUILD.md` lists the measured results.

### 3. Outputs

| File                          | Content                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tokens.css`                  | Every public role for every scope (decision 6), inside `@layer facet.tokens`, as resolved values; every mode sets `color-scheme`. No primitive is emitted.                                                                                                                                                                                                   |
| `internal/components.css`     | The internal tokens for every scope, inside `@layer facet.internal`. `@facet-tools/ui` includes it in `styles.css`.                                                                                                                                                                                                                                          |
| `public-tokens.json`          | The public contract: every role with its group, type, description and value in each mode and mode override. `facet/known-token` reads it.                                                                                                                                                                                                                    |
| `tokens.js` and `tokens.d.ts` | A typed `var(--t-…)` reference for each public role, and the resolved values per mode. `readToken(element, name)` returns the value an element actually sees, for canvas and WebGL readers. `breakpoints`, `mediaQueries`, `containers` and `containerQueries` are constants, because a media or container query cannot read a custom property (decision 5). |
| `tokens.dtcg.json`            | The public roles per mode, for documentation and design tools. No Figma library is provided.                                                                                                                                                                                                                                                                 |
| `tokens-deprecated.css`       | Every old name with a public successor as an alias of it (decision 9).                                                                                                                                                                                                                                                                                       |
| `contrast.json`               | The contrast report (decision 7).                                                                                                                                                                                                                                                                                                                            |
| `migration.json`              | The map from old to new names (decision 9), with the change of value where a name moves to a different value. The codemod, the lint rule and the documentation all read it.                                                                                                                                                                                  |

### 4. Packages

- **`@facet-tools/design-tokens`:** a new package in `packages/design-tokens/` with the
  source, the build, the outputs and the `migrate` codemod binary.
- **`@facet-tools/ui`:** depends on it and includes its CSS in `styles.css`. The entry
  point `@facet-tools/ui/tokens` stays as a deprecated re-export until the aliases are
  removed.
- **`@facet-tools/stylelint-config` and `@facet-tools/eslint-plugin`:** the lint rules
  (decision 10).
- **Releases:** the four packages are released together with the same version.

Versioning of tokens:

| Change                     | Version step                                          |
| -------------------------- | ----------------------------------------------------- |
| New token or changed value | Minor                                                 |
| Rename with an alias       | Minor                                                 |
| Removed token or alias     | Major. Before 1.0: minor, announced one release ahead |

The release notes carry a generated token diff.

### 5. Naming grammar

```
--t-{category}-{role}[-{variant}][-{state}]
```

- **Categories:** `bg`, `fg`, `border`, `intent`, `series`, `focus`, `overlay`, `shadow`,
  `font`, `text`, `space`, `size`, `radius`, `motion`, `layer` and `layout`.
- **Variants:**
  - `-wash`: quiet background
  - `-text`: text on that wash and on the ground
  - `-strong`: emphasis
- **States:** `-hover` and `-selected`.

A name says what the value is for, never what it is.

#### Colour roles

| Role                                                | Meaning                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| `--t-bg-ground`                                     | The page behind everything                                         |
| `--t-bg-sunken`                                     | Wells inside a surface: inputs, code                               |
| `--t-bg-surface`                                    | A panel on the ground                                              |
| `--t-bg-raised`                                     | A card on a surface; the selected option of a control              |
| `--t-bg-float`                                      | Menus and popovers                                                 |
| `--t-bg-hover`                                      | Hovered rows, items and quiet controls                             |
| `--t-bg-selected`                                   | Selected row of a list or a table                                  |
| `--t-fg-default`                                    | Primary text                                                       |
| `--t-fg-secondary`                                  | Secondary text                                                     |
| `--t-fg-muted`                                      | Meta text, captions                                                |
| `--t-fg-faint`                                      | Decorative only, never the only carrier of information             |
| `--t-fg-on-fill`                                    | Text and icons on any full intent fill                             |
| `--t-border-default`                                | Divisions inside one surface                                       |
| `--t-border-strong`                                 | Control outlines, at 3:1 (decision 7)                              |
| `--t-intent-{signal,ok,warn,plan,bad}`              | Fill and icon colour, each with one meaning                        |
| `…-wash`, `…-text` for every intent                 | Quiet background, and text on the wash and on the ground           |
| `--t-series-1` … `-4`                               | Data series, people and agents; a fifth starts again at the first  |
| `--t-focus-ring`, `--t-focus-ring-width`, `-offset` | The one focus indicator                                            |
| `--t-overlay-scrim`                                 | Behind modal layers                                                |
| `--t-shadow-raised`, `-float`, `-overlay`           | Depth; `shadow-raised` also marks the selected option of a control |

**Selection.** The selected option of a segment, a chip, a page number and a tile is raised:
`bg-raised`, `shadow-raised` and `fg-default`, without a ring. Under forced colours it falls
back to `Highlight`. Rows of a list or a table keep `bg-selected` and a bar in
`intent-signal`.

Disabled is never drawn with `opacity`, because an opacity escapes the contrast check.

#### Typography roles

Each role is two custom properties:

- `--t-text-{role}-size`, in `rem`
- `--t-text-{role}-line`, a unitless ratio

A shorthand class `.t-text-{role}` sets both, the weight (`--t-font-weight-{light,regular,medium}`),
the tracking and the numeric alignment. Roles do not use the `font` shorthand, because it
resets the inherited `tabular-nums`. Mono is a family on top of a role
(`font-family: var(--t-font-mono)`), not a separate role.

| Role      | Size  | Use                                       |
| --------- | ----- | ----------------------------------------- |
| `meta`    | 12 px | Labels, captions, supporting text         |
| `base`    | 14 px | Controls, lists, tables, the app's chrome |
| `body`    | 16 px | Running text                              |
| `heading` | 20 px | The heading of a section                  |
| `title`   | 28 px | The title of a page                       |
| `display` | 40 px | A section opener, a large number          |
| `figure`  | 64 px | One figure that leads a page              |

- A label is `meta` in the medium weight, not a size of its own.
- Line heights are unitless ratios. A length on the 4 px grid would change the line spacing
  of every component.
- Focus mode (`data-focus="on"` on the shell) moves `meta` to 14 px and `base` to 16 px on
  the main region; `body` and the larger roles stay.
- Case and numeric alignment are not tokens, because DTCG 2025.10 has no string type. The
  `.t-text-{role}` classes carry them.

#### Space, size, radius, motion, layers and breakpoints

| Group  | Names                                                             | Notes                                                                                                                                 |
| ------ | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Space  | `--t-space-{2xs,xs,sm,md,lg,xl,2xl,3xl}`                          | 2, 4, 8, 12, 16, 24, 32 and 48 px. A step is a distance; padding, gap and margin read the same steps.                                 |
| Size   | `--t-size-hairline`, `--t-size-rule`                              | 1 px borders; 2 px rules, bars and data lines                                                                                         |
| Radius | `--t-radius-{control,panel,sheet,pill}`                           | 6, 12 and 18 px, and fully round                                                                                                      |
| Motion | `--t-motion-duration-{hit,enter,move}`                            | 120, 240 and 360 ms                                                                                                                   |
| Motion | `--t-motion-ease-{out,spring}`                                    | The curve of every entrance and movement, and an overshoot for sheets and confirmations                                               |
| Layers | `--t-layer-{raised,sticky,dropdown,modal,toast}`                  | 1, 100, 200, 400 and 500. Literal `z-index` values are under lint. Popovers and dialogs prefer the top layer (`popover`, `<dialog>`). |
| Layout | `--t-layout-width-{text,reading,max}`, `--t-layout-chrome-height` | 768, 1120 and 1600 px; the height of the fixed bars, 64 px until the shell measures them                                              |

- **Scales are closed.** The build fails when a public space, text size, radius or duration
  lies off its scale in any mode, and `facet/no-token-arithmetic` reports `calc()` that adds
  or multiplies scale steps.
- **Reduced motion:** under `prefers-reduced-motion: reduce`, `hit` drops to 0 ms and the
  other durations to 120 ms, so an entrance stays a short fade. The shell's
  `data-motion="reduced"` turns every duration to 0 ms.
- **Breakpoints:** `medium` and `wide` are 768 and 1024 px. They are constants, not CSS
  tokens.
- **Media and container queries:** a query cannot read a custom property, so `tokens.js`
  exports `breakpoints`, `mediaQueries`, `containers` and `containerQueries` as constants,
  and a test keeps the stylesheet in step. Components prefer container queries.
- **Containers:** the container classes `small`, `medium` and `wide` start at 480, 768 and
  1024 px and reuse the breakpoint widths. The app, the page, the head of the shell and every
  grid cell are size containers.

### 6. Scopes: mode, motion and focus

| Axis   | Attribute                   | Values          | Default                                  |
| ------ | --------------------------- | --------------- | ---------------------------------------- |
| Theme  | `data-t-theme`              | `facet`         | `facet`                                  |
| Mode   | `data-t-mode`               | `dark`, `light` | `dark`                                   |
| Motion | `data-motion` on `.t-shell` | `reduced`       | full, following `prefers-reduced-motion` |
| Focus  | `data-focus` on `.t-shell`  | `on`            | off                                      |

There is one palette, FACET. Forced colours stay; a separate contrast setting does not
exist, because every pair meets WCAG AA in both modes (decision 7).

**Scope roots**

- A scope root is `.t-app` or any element with `data-t-theme`.
- A scope root carries theme and mode together.

**Roles resolve per scope.** A custom property that refers to another is computed on the
element where it is declared. A role declared only on `:root` would therefore ignore a
nested mode or a focus switch, and nothing would report an error. So:

- Every role, every internal token and every alias is declared on every scope selector.
- An axis such as motion or focus re-declares roles and the tokens that depend on them.
- A test renders a nested scope and checks the computed values.

**Forced colours.** Under `@media (forced-colors: active)`, the token layer maps roles to
system colours:

- Canvas
- CanvasText
- LinkText
- GrayText
- Highlight
- ButtonText
- ButtonBorder

Control boundaries use `border` or `outline`, never `box-shadow`, which disappears in
forced colours.

### 7. Contrast is part of the build

The source declares every foreground and background pair that a component draws, with its
minimum.

| Pair                                                          | Minimum |
| ------------------------------------------------------------- | ------- |
| Text                                                          | 4.5:1   |
| Large text, icons, control boundaries and the focus indicator | 3:1     |

The build computes every pair in both modes and writes `contrast.json`. Two kinds of
pair need care:

- **Washes:** they are translucent, so each is checked composited over every `bg-*` it can
  sit on.
- **The focus ring:** it is checked against every background and intent fill it can sit
  on, at its offset.

APCA values are reported for information only.

The build fails on any pair below its minimum.

**Focus criteria:**

- WCAG 2.4.7 (AA) is the floor.
- 2.4.11 (focus not obscured) applies to sticky and toast layers.
- 2.4.13 (AAA) is the target for the ring's size and contrast.

### 8. One component generation

The classic generation is deprecated and removed in a later minor release. It consists
of the `src/components/ui` components, with their inline-style logic, and the
`src/design-system` token set. Each classic component maps to a replacement in the current
generation or is dropped. The changelog lists the map.

### 9. Renaming with aliases and a codemod

Names may change before 1.0, always with a transition.

1. **Map:** `migration.json` maps every old name to its new name. Where the right name
   depends on context, it lists the candidates and the rule for choosing among them.
   An entry whose successor has a different value says so in `valueChange`
   (`"520ms → 360ms"`), and the codemod prints it.
2. **Aliases:** `tokens-deprecated.css` declares every old name with a public successor as
   an alias on every scope selector (decision 6), and `styles.css` includes it. A name that
   became internal or was removed has a report instead, and no alias.
3. **Lint:** the stylelint rule reports every use of an old name.
4. **Codemod:** `npx @facet-tools/design-tokens migrate <path>` rewrites CSS, TS, TSX and
   JS.
   - **Mechanical:** colour, radius, motion, layer and size are renamed directly.
   - **Assisted:** type and space are mapped by the CSS property that uses them.
     A space name maps to the step of its value, and
     `font-size: var(--t-fs-13)` becomes the matching text role's size property, with
     line height and weight unchanged.
   - **Reported, not rewritten:**
     - dynamic names (`` `var(--t-${tone})` ``)
     - `getPropertyValue` calls
     - test assertions on token names
     - undefined tokens such as `--t-dur-1`
5. **Removal:** the aliases stay for at least one minor release. They are removed once the
   conformance reports of the applications that use the system show no deprecated name.

### 10. Documentation, enforcement and measurement

- **Guidelines:** written and built in this repository, with one page per
  foundation, component and pattern.
  - A test fails when an exported component has no page.
  - A role request process keeps applications from growing local roles again: an
    application that needs a role asks for one instead of defining it.
- **Lint:** `@facet-tools/stylelint-config` and `@facet-tools/eslint-plugin` forbid:
  - literal colours, lengths, durations and `z-index` values outside token files
  - primitive tokens outside the library
  - `--t-` declarations outside generated files
  - deprecated names, and any `--t-` name outside the public contract (`facet/known-token`)
  - arithmetic on space, text-size and radius steps (`facet/no-token-arithmetic`)
- **Visual regression:** runs in Chromium over every story, state, mode and forced-colours
  mode.
- **Measurement:** the design audit and the per-application conformance report
  (`pnpm conformance`) measure adoption.
- **Writing direction:** component CSS uses logical properties, so right-to-left
  layouts work.

## Consequences

- **Migration:** an application moves to the roles with the codemod. Colour and the other
  categories migrate mechanically. Type and space are assisted, and the codemod lists the
  leftovers.
- **Transition:** old names keep working as aliases until their removal, and the lint rules
  report every use.
- **Contrast:** a colour change that drops a declared pair below its minimum fails the
  build.
- **Out of scope:** a Figma library, and palettes beyond FACET. The resolver structure
  leaves room for both.
