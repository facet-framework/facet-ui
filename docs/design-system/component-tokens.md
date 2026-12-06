# Component tokens

A component token is one component's surface, text, border, depth, spacing, radius or state,
pointing at a role. It lets one component be fine-tuned without touching a role: the button's
hairline edge is `--t-btn-border` pointing at `--t-border-default`, while every text field keeps
`--t-border-strong`.
The architecture is in ADR 0001: primitives are resolved at build time, roles are the public
contract, and component tokens are internal to `@facet-tools/ui`. They are emitted in
`internal/components.css`, and an application that reads one is reported by
`facet/known-token`.

## What a component reads

A component's stylesheet reads these categories only through its own tokens:

| Category | Roles behind it                                  | Example token            |
| -------- | ------------------------------------------------ | ------------------------ |
| Surface  | `bg-*`, intent fills and washes, `overlay-scrim` | `--t-btn-bg`             |
| Text     | `fg-*`, intent text                              | `--t-btn-fg`             |
| Border   | `border-*`, and any colour drawn as an edge      | `--t-btn-border`         |
| Depth    | `shadow-*`                                       | `--t-surface-shadow`     |
| Spacing  | `space-*`                                        | `--t-btn-padding-inline` |
| Radius   | `radius-*`                                       | `--t-btn-radius`         |
| States   | the state roles (`bg-hover`, `bg-selected`, ...) | `--t-btn-bg-hover`       |

Typography, sizes, motion, layers, the focus ring and data colours (series, identity, scales)
are not covered: a component reads those roles directly, because a component-level value
there would split one decision into many. A component that needs one of them tuned asks for
a component token first.

Every component token points at a role. It never holds a raw value and never points at a
primitive or at another component's token. Its default is the role the component read
before, so adding the tokens changed no pixel.

## Names

```
--t-{component}[-{part}][-{variant}]-{slot}[-{side}][-{state}]
```

- **Component:** the block of the CSS class: `btn` for `.t-btn`, `list-row` for `.t-list-row`.
  `Surface`'s tones and card states (`.t-raised`, `.t-sunken`, `.t-float`, `.t-interactive`,
  `.t-selected`) belong to `surface`.
- **Part and variant:** the element and modifier of the class, as written:
  `--t-btn-primary-bg` for `.t-btn--primary`, `--t-list-row-sub-fg` for `.t-list-row__sub`. A
  rule of one component that styles another inside it names both: `--t-toast-btn-quiet-fg-hover`
  is the quiet button inside a toast.
- **Slot:** `bg`, `fg`, `border`, `ring` (a selection ring around a data mark), `shadow`, `fill`
  and `stroke` (SVG marks), `padding`, `margin`, `gap`, `row-gap`, `column-gap` and `radius`.
- **Side:** a box value names the sides it sets, with logical names: `padding-block`,
  `padding-inline`, `padding-block-end`, `radius-block-start`. A slot without a side sets all.
- **State:** `hover`, `pressed`, `selected` (also the current page and a checked toggle),
  `disabled`, `focus`, `invalid`, `readonly`, `busy` and `sorted`. A selected item that is
  pressed is `selected-pressed`.

A layout value that only applies in a width class carries `narrow` or `wide`
(`--t-page-narrow-padding`). A few tokens are named by what they draw where the slot alone
would be ambiguous: `--t-empty-hatch`, `--t-skel-highlight`, `--t-spinner-arc`,
`--t-pyramid-layer-wash`, `--t-toast-bad-rail`.

## Sources

| File                                             | Holds                                      | Resolved in                                  |
| ------------------------------------------------ | ------------------------------------------ | -------------------------------------------- |
| `tokens/internal/component.tokens.json`          | spacing and radius tokens                  | the common set, so they exist on every scope |
| `tokens/internal/component-color.tokens.json`    | surface, text, border, depth, state tokens | each mode, like the colour roles             |
| `tokens/internal/component-geometry.tokens.json` | component sizes and offsets                | the common set                               |

A component token that points at a role a scope changes (a duration under reduced motion, a
text size in focus mode) is declared again on that scope's selector, so it follows the role
there. The build does this for every such token and fails when a mode changes a token that
is not common.

`internal/tokens.dtcg.json` keeps the role behind each component token in
`$extensions["tools.facet"].refersTo`.

## States

`states.css` draws every state the same way (`states.md`), and each component reads its
state through its own tokens: `--t-btn-bg-hover`, `--t-chip-fg-selected`,
`--t-input-border-invalid`. Every state token points at the state role of its state, so the
states still look the same everywhere until a component's token is changed. The rules of one
state stay together in the file, one rule per component.

## Fine-tuning a component

1. Change the token's `$value` to another role: `"{border.default}"` instead of
   `"{border.strong}"`. Never a raw value; if no role fits, ask for one (governance).
2. Check the contrast. `contrast.pairs.json` measures roles; when a component token points at
   a role pair that is not declared there yet, declare it.
3. Run `pnpm test:visual` and look at every changed picture.

## The check

`src/facet/styles/component-tokens.spec.ts` parses every stylesheet of `src/facet/styles` and
fails when:

1. a declaration reads a primitive (`--t-ref-*`);
2. a declaration holds a raw colour, or a raw pixel length in a spacing, radius or border
   property, unless a `stylelint-disable` comment with its reason covers it (the app glow and
   dot grid, hatch and dash pitches, the swatch rim);
3. a rule that names a component's class reads a role of the categories above. Only the role
   applicators set such a role by its name: `Text` tones (`.t-text--muted`), the colour and
   text-style classes (`.t-muted`, `.t-label`, `.t-meta`, `.t-h1` ...), `Box`'s inset, plane,
   edge and rail, and the `.t-pad` and `.t-hair` helpers;
4. a rule reads a component token that no source declares, or a component token in a source
   is read nowhere in `src`; values a component receives through `style` are listed as inputs;
5. a token of `component.tokens.json` or `component-color.tokens.json` does not point at a
   role.

## Removed tokens

Tokens that nothing reads are removed through the migration map, not deleted silently:
`migration.source.json` names a replacement where there is one, and the lint rule reports
every use.

| Token                                | Replacement             |
| ------------------------------------ | ----------------------- |
| `--t-focus-offset-fine`              | `--t-focus-ring-offset` |
| `--t-focus-offset-wide`              | `--t-focus-ring-offset` |
| `--t-focus-offset-inset`             | `--t-focus-ring-inset`  |
| `--t-interactive-lift`               | none                    |
| `--t-linechart-axis-baseline-offset` | none                    |
