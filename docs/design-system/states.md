# Interaction states

Every state looks the same in every component. A hovered button, a hovered row and a hovered
menu item take the same wash; a focused field and a focused tab take the same ring. This
document sets the rules; `src/facet/styles/states.css` applies them, the rules of one state
together and one rule per component, and the visual regression shows every state of every interactive component in both
modes and under forced colours (story "Foundations/Interaction states").

## State roles

Each component reads these roles through its state tokens (`component-tokens.md`):
`--t-btn-bg-hover` points at `--t-bg-hover`, `--t-chip-bg-selected` at `--t-bg-raised`. A
state token points at a role, never at a value of its own. The public roles are `bg-hover`,
`bg-selected`, `bg-raised`, `shadow-raised` and the focus roles; pressed, disabled, invalid
and read-only are internal to the components.

| State     | Roles                                                                                         | How it is drawn                                                                                                                                                                                                                                                                                                                                                                                             |
| --------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rest      | `--t-bg-raised`, `--t-border-default`, `--t-shadow-raised`, `--t-border-strong`               | A default button and a select stand on their raised fill with the raised shadow and a hairline edge in `border-default`; a chip takes the hairline on its own fill: the fill, the label and the chevron mark them, never a bright outline. A text field (input, text area, search) and an empty checkbox keep their outline in `border-strong` at 3:1, because nothing inside them names them as a control. |
| Hover     | `--t-bg-hover`, `--t-fg-default`                                                              | The hover wash lies over whatever the element rests on, as a background image, so the rest fill stays under it. Quiet text (`fg-secondary`, `fg-muted`) steps up to `fg-default`.                                                                                                                                                                                                                           |
| Pressed   | `--t-bg-pressed`, `--t-motion-scale-press`                                                    | The pressed wash replaces the hover wash. A discrete control (button, chip, segment option, page number) also scales by the press scale; rows and marks do not move.                                                                                                                                                                                                                                        |
| Focus     | `--t-focus-ring`, `--t-focus-ring-width`, `--t-focus-ring-offset`, `--t-focus-ring-inset`     | One ring, `outline` in the ring colour and width. A standalone control draws it outside at the offset. An item flush in a container that clips it draws it inside at the inset.                                                                                                                                                                                                                             |
| Selected  | `--t-bg-raised`, `--t-shadow-raised`, `--t-bg-selected`, `--t-intent-signal`, `--t-size-rule` | See the seven families below.                                                                                                                                                                                                                                                                                                                                                                               |
| Disabled  | `--t-fg-disabled`, `--t-bg-disabled`, `--t-border-disabled`                                   | Colour, never opacity. Text takes `fg-disabled`; a control with a fill and an outline at rest keeps both in their disabled colours; a quiet control keeps neither. No wash, no press.                                                                                                                                                                                                                       |
| Loading   | the spinner: `--t-border-default`, the label colour, `--t-motion-duration-spin`               | A busy button (`aria-busy`) keeps its colours, focus and label; the spinner stands before the label, in the size of the button's icon and the label colour, and takes the place of a leading icon. Under forced colours the arc is `ButtonText` on a `GrayText` track. A region that loads shows skeletons (`--t-bg-skeleton`).                                                                             |
| Invalid   | `--t-border-invalid`, `--t-fg-invalid`                                                        | The field's outline takes `border-invalid`; the message under it is `fg-invalid` and says what to do.                                                                                                                                                                                                                                                                                                       |
| Read-only | `--t-border-readonly`, `--t-fg-default`                                                       | The value stays in `fg-default`, readable and copyable; the outline drops to a hairline, because the field cannot be changed.                                                                                                                                                                                                                                                                               |

### Selected, by family

| Family     | Components                                          | Selected                                                                                      |
| ---------- | --------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Controls   | `Chip`, `Segment` option, page number, more tile    | raised: `bg-raised` with `shadow-raised` and text in `fg-default`, without a ring             |
| Toggles    | toggle `Button`, `IconButton`                       | `bg-selected` fill and a hairline edge                                                        |
| Rows       | `ListRow`, `DataTable` row, menu item, bar list row | `bg-selected` fill and a `size-rule` bar in `intent-signal` on the start edge; text unchanged |
| Options    | `Select` option                                     | `bg-selected` fill and a check in `intent-signal` at the end; text unchanged                  |
| Checks     | `Checkbox`                                          | the box fills with `intent-signal` and shows a check, or a dash when mixed                    |
| Bar items  | `Tabs`, `AreaBar`, shell navigation, phone tab bar  | text in `fg-default` and an indicator line in `intent-signal`                                 |
| Data marks | `Treemap` cell, `Distribution` part, colour swatch  | a `size-rule` ring in `fg-default`, because the fill is data and can be any colour            |

A selected item keeps the hover wash while it is pressed: the pressed wash over the selected
surface falls below the text contrast in some palettes.

### Focus placement

| Placement | Offset                                        | Components                                                                                                               |
| --------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Outside   | `--t-focus-ring-offset` (2 px)                | buttons, chips, fields, switches, page numbers, pyramid layers, swatches                                                 |
| Inside    | `calc(-1 * var(--t-focus-ring-inset))` (2 px) | segment options, rows, table rows and sortable headers, menu items, bar list rows, tabs, navigation items, treemap cells |

A field shows the ring whenever it holds the caret (`:focus`), also after a click; every other
element shows it for keyboard focus (`:focus-visible`). A ring that would lie on a surface
without contrast changes colour, not shape: inside a toast it takes `fg-inverse`. The swatch's
selection ring lies around it, so its focus ring goes around that ring.

## Forced colours

- The washes are transparent and the system draws hover and pressed. The
  ring is `Highlight` at the strong width, inside for the inset family. A raised option loses
  its shadow under forced colours, so selected controls and marks get an inner `Highlight`
  ring, the only mark of the selection there; selected rows an inset `Highlight` outline, and bar items
  a `Highlight` indicator. Disabled text and outlines take `GrayText`; an invalid field's outline
  becomes dashed and wider; a read-only outline takes `GrayText`.

## What the build checks

`contrast.pairs.json` declares every pair a state draws, in both modes:

| Pair                                                                                             | Minimum                  |
| ------------------------------------------------------------------------------------------------ | ------------------------ |
| Text on the hover, pressed and selected washes over every surface, also in a sunken track        | 4.5:1                    |
| `fg-default` on `bg-raised`, the selected option, at rest and hovered                            | 4.5:1                    |
| A solid button's label on its fill under the hover and pressed washes                            | 4.5:1                    |
| `fg-invalid` on every opaque background                                                          | 4.5:1                    |
| `border-invalid`, the selection bar and the focus ring on every background and state around them | 3:1                      |
| `fg-disabled`, `border-disabled`, `border-readonly`                                              | measured for information |

WCAG exempts disabled controls from contrast. They stay recognisable: the disabled text still
reads, and the control keeps its shape.

## Do and don't

- Do take the state from `states.css`. A new interactive component joins the family it belongs
  to there instead of writing its own `:hover`.
- Do mark state with ARIA (`aria-pressed`, `aria-checked`, `aria-selected`, `aria-current`,
  `aria-disabled`, `aria-busy`, `aria-invalid`); the styles follow the attributes.
- Don't dim a disabled control with `opacity`, and don't brighten a hovered one with `filter`.
- Don't draw a second focus indicator, such as a glow or a fill, beside the ring.
- Don't show a state by colour alone: every selected family adds an edge, a bar, a line or a
  ring.
