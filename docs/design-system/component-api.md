# Component API conventions

These conventions apply to the React components in `@facet-tools/ui` and to the
compatibility exports in `@facet-tools/ui/primitives`. A component exposes the
axes its design supports.

## Prop names

| Prop       | Purpose                                            | Examples                          |
| ---------- | -------------------------------------------------- | --------------------------------- |
| `variant`  | A choice of presentation or interaction pattern    | Button `primary`, AreaBar `tabs`  |
| `size`     | The overall scale of the same component            | Button `small`, Metric `large`    |
| `tone`     | The semantic intent attached to a visual treatment | Badge `ok`, Toast `bad`           |
| `disabled` | A control that is unavailable                      | Switch, Segment option, TextInput |
| `loading`  | Work in progress                                   | Button action, Avatar activity    |

Use `default`, `small`, and `large` where a component offers named sizes.
Icons and meters with a measured size keep their numeric API. Use measurement
names such as `width` and `height` for independent dimensions, and specific
names such as `side`, `orientation`, `compact`, and `mono` for independent
layout, context, or typography options. Use `type` for native HTML types.

Use the semantic intent vocabulary `neutral`, `signal`, `ok`, `warn`,
`plan`, and `bad` where the component draws an intent role. A component may
offer a subset. Classic primitives retain their existing token vocabulary.
Follow the [design-system principles](./principles.md) for cues that also
communicate the state without colour.

Use the native `disabled` attribute where the control can leave the tab order.
For a control that stays focusable to explain why it is unavailable, use
`aria-disabled` and prevent activation. A loading action announces `aria-busy`
and suppresses repeat activation on the button. A loading indicator such as
Avatar can convey activity without disabling interaction.

Keep an old spelling as a typed `@deprecated` alias when renaming a public prop.
The canonical value wins when provided, including `false` and `null`. Warn once
per component and alias in development. Keep the previous default, output and
callback payload during the transition.

## DOM target

Forward `ref`, `className`, `id`, `data-*`, and ARIA props to the same DOM
element. Merge the caller's class with the component classes. Expose the actual
HTML or SVG element type in the ref signature and preserve React 18 support with
`forwardRef`. Compose a forwarded ref with any ref needed for focus or
measurement. Preserve generated accessibility relationships such as the
descriptions of an unavailable control. Keep internal keys used by keyboard
navigation on their own elements.

A single-element component forwards to its root. A composite chooses the node
that represents it to the consumer.

| Component                                       | DOM target                                                      |
| ----------------------------------------------- | --------------------------------------------------------------- |
| Button, IconButton, Chip, ListRow, Switch       | The button, link, or static variant that represents the control |
| ConfirmButton, TextInput, TextArea, SearchField | The native control                                              |
| Checkbox                                        | The `input`; the drawn box and the label are not targets        |
| Select                                          | The trigger `button`, or the `select` with `native`             |
| MenuButton                                      | The button; the menu beside it is not a target                  |
| Field                                           | The field wrapper. Its `id` still labels the child control      |
| Segment, ColorSwatches, Tabs                    | The radiogroup or tablist                                       |
| AreaBar                                         | The area wrapper, including its title, actions and navigation   |
| DataTable                                       | The `table` inside the scroll region                            |
| Icon and standalone SVG charts                  | The `svg`                                                       |
| Dialog, Sheet, MoreSheet                        | The panel, including when it renders in a portal                |
| KeyValue                                        | The row that holds the `dt` and `dd`                            |
| Toast, ToastRegion, TooltipLayer                | The visible notice, region or tooltip                           |
| Classic Blind and Sheet                         | The panel of the current `Sheet` they render                    |

`SearchField` forwards `className` to the input like every other attribute. The
wrapping `label.t-search` carries the field box, so size or place the field
through its container, not through `className`.

When a canonical prop and its deprecated alias are both passed, the canonical
prop wins and the alias is ignored: `onValueChange` together with `onChange`
calls only `onValueChange`. The development warning still names the alias.

Two public components have no DOM target.

- `TextProvider` supplies text context and renders its children directly.
- `OverlayLayer` places consumer-owned content. Its internal portal marker is
  private and carries no consumer attributes.

The [DOM contract test](../../src/component-dom.spec.tsx) discovers components
from the built package entries and verifies forwarding, updates and ref cleanup.
Add a fixture for required inputs or a non-root target when introducing a component.

### Named slots

Use a slot when a composite needs to expose a second element. Use stable item
identities for repeated slots.

- `Segment.optionProps(value)` supplies the radio's DOM props. A slot can supply
  `tabIndex`, `aria-label`, `aria-disabled`, or a test selector. An option
  disabled by either the option model or the slot is skipped by keyboard
  navigation and ignores activation.
- `DataTable.scrollProps` is for the scroll region and `headProps` is for the
  `thead`. Use `headerProps(columnKey)` for a header cell,
  `rowProps(rowId)` for a body row and `cellProps(rowId, columnKey)` for a body
  cell. Row IDs are returned by `rowKey`. `onSortChange` reports the next
  sort, and the caller supplies rows in that order. A row handler can call
  `preventDefault()` to suppress the corresponding built-in action.
- `Dialog` and `Sheet` expose `scrimProps` and let callers control scrim
  dismissal and header dismissal with `closeOnScrimClick` and
  `showCloseButton`. Both default to true. A scrim click handler can prevent the
  default dismissal. A floating `Dialog modal={false}` retains its portal and
  has no scrim, focus takeover or focus trap. `inline` places it in the page flow.

## Controlled and uncontrolled state

Use `value`, `defaultValue` and `onValueChange(nextValue)` for a single
editable value or selection. For a named state, keep the same pattern, as in
`checked` / `defaultChecked` / `onCheckedChange`, `open` / `defaultOpen` /
`onOpenChange`, and `pageSize` / `defaultPageSize` / `onPageSizeChange`.

A defined controlled value is the source of truth. An interaction calls the
change handler with the next domain value, and the current value changes when
the caller supplies the new value. Without a controlled value, the component
initializes from the default once and updates its own state on interaction.
Keep the mode stable for the lifetime of the component. Read-only values and
commands such as `onRetry` or `onRemove` do not require a state trio.

```tsx
<Segment label="View" options={options} value={view} onValueChange={setView} />
<Segment label="View" options={options} defaultValue="list" />
<Switch label="Notifications" defaultChecked onCheckedChange={savePreference} />
```

Native `TextInput`, `TextArea`, `Checkbox` and a `native` `Select` follow the
browser's value and default-value behavior. Their native `onChange` still
receives the event, and `onValueChange` (`onCheckedChange` for `Checkbox`)
receives the new value; an uncontrolled `Checkbox` keeps its state in the
input, so a form reset restores `defaultChecked`. The designed `Select` keeps
its value in React state: `onValueChange` receives the value of the chosen
option, and `name` submits it through an unseen field. A form reset restores
`defaultValue` and reports it through `onValueChange`. With `required`, a
submit without a value is blocked: the browser focuses the trigger in the
form's order and the trigger is marked invalid. Whether the browser's own
message stays visible depends on the browser, so pair `required` with
`Field`'s `error` for a message the reader can see (WCAG 3.3.1).

In a chart that can select a data point, pass `defaultValue` (including
`null`) or `onValueChange` to turn on the value-selection behavior. Each item
is then a toggle: activating the selected item clears the selection, and
`onValueChange` receives `null`. A chart using only the legacy `onPick`
continues to report activations and leaves selection to the caller.
