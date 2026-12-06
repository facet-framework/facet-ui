# FACET UI

React components, design tokens, layouts, charts and localization. Version 0.1.0-rc.4.

```sh
npm install @facet-tools/ui@0.1.0-rc.4 react react-dom
```

## What you can build with it

Three complete apps live in [`examples/`](examples). Each one is a small Vite project that
uses only the published package entries.

> [!WARNING]
> **The examples are design prototypes.** They only show what kind of interfaces you can
> build with the components. They are not a model for anything else: not for structuring an
> app, managing state, handling data or writing tests, and they are not maintained as apps.
> For how to use the package, read [Getting started](#getting-started).

### Agent run

A live view of several AI agents working on one task: swimlanes of every step, the
current step per agent, token use and an activity timeline. The run replays on a clock.

![Four agents on swimlanes, agent cards and an activity timeline](docs/screenshots/agent-run.png)

### Feature overview

A product manager's view of a feature registry: how many features are live, how far code
has drifted from the records, verified scenarios per domain, and every feature in a
sortable, filterable table. A row opens the record with its Given/When/Then scenarios.

![Headline figure, stat tiles, a line chart, bar chart and the feature table](docs/screenshots/feature-overview.png)

![A feature record in a side sheet with its scenarios and code files](docs/screenshots/feature-overview-record.png)

### Sticky board

A local whiteboard for notes: pan and zoom, drag notes, connect them with arrows, change
colours, undo. The board is stored in the browser and exports to and imports from JSON.

![Sticky notes in three columns with arrows and a floating note toolbar](docs/screenshots/sticky-board.png)

Run them from a clone:

```sh
pnpm install
pnpm build            # the examples use the built package
pnpm examples:dev     # agent-run, feature-overview and sticky-board on their own ports
```

## Getting started

```tsx
import { AppBar, AppShell, Button, Page, Stack, TextProvider } from "@facet-tools/ui";
import "@facet-tools/ui/styles.css";

export function App() {
  return (
    <TextProvider locale="en">
      <AppShell
        theme={{ theme: "facet", mode: "dark" }}
        top={<AppBar brand="Acme" title="Workspace" actions={<Button>Share</Button>} />}
      >
        <Page>
          <Stack gap={4}>
            <Button variant="primary" onClick={() => alert("Saved")}>
              Save
            </Button>
          </Stack>
        </Page>
      </AppShell>
    </TextProvider>
  );
}
```

The design system is set in IBM Plex Sans and IBM Plex Mono and falls back to the system
fonts. To get the intended look, load both families, for example with
`@fontsource/ibm-plex-sans` (weights 300–600) and `@fontsource/ibm-plex-mono` (400).

One palette, FACET, in `dark` and `light`, chosen with `AppShell`'s `theme` prop or
`data-t-theme="facet"` / `data-t-mode` on any ancestor. The public tokens are the 87 roles
in `@facet-tools/design-tokens/public-tokens.json`; everything else is internal to the
components.

The stylesheets write colour as `oklch()` and mix it with `color-mix()`: Chrome and Edge
111, Firefox 113 and Safari 16.2 or later.

## Documentation

The Storybook is the documentation of the design system: foundations, the token reference,
a page per component with its controls, rules and accessibility contract, and the patterns.
Run it from a clone with `pnpm storybook`.

## Migrating deprecated tokens

Run `npx @facet-tools/design-tokens migrate . --dry-run` from the package root to
preview replacements. Run it without `--dry-run` to write the changes, and use
`npx @facet-tools/design-tokens check .` to find deprecated tokens in CI.

Both commands scan `.css`, `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.cjs`, `.mts`
and `.cts`. They skip comments and list any app-owned Classic custom properties
they find. Classic names are eligible in packages that depend on
`@facet-tools/ui` or `@facet-tools/design-tokens`, or import the Classic CSS.
Scan the package root to include its custom-property declarations.

## What is in the package

| Area      | Components                                                                                                                                                                                     |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frame     | `AppShell`, `AppBar`, `ModeSwitch`, `NavBar`, `MobileTabBar`, `MoreSheet`, `HistoryNav`, `HistoryMenu`, `AreaBar`, `TabPanel`, `Page`, `Stack`, `Row`, `Grid`, `Section`, `Surface`, `Divider` |
| Controls  | `Button`, `ConfirmButton`, `IconButton`, `Switch`, `Segment`, `Tabs`, `Chip`, `Badge`, `Kbd`, `Toolbar`, `ColorSwatches`                                                                       |
| Forms     | `Field`, `ErrorSummary`, `TextInput`, `TextArea`, `Select`, `SearchField`                                                                                                                      |
| Data      | `DataTable`, `Collection`, `CollectionToolbar`, `Pagination`, `ListRow`, `KeyValue`, `Text`                                                                                                    |
| Figures   | `Finding`, `Metric`, `Meter`, `RingMeter`, `Distribution`, `ShareBar`, `Sparkline`, `BarChart`, `LineChart`, `BandChart`, `CalendarHeatmap`, `DateHistogram`, `Sunburst`, `Treemap`, `Pyramid` |
| Activity  | `Avatar`, `Timeline`, `Spinner`, `Toast`, `ToastRegion`, `EmptyState`, `ErrorState`, `LoadingState`, `OfflineState`, `Skeleton`                                                                |
| Overlays  | `Sheet`, `Dialog`, `Menu`, `Tooltip`, `Breadcrumbs`                                                                                                                                            |
| Templates | `AppFrame`, `MasterDetail`, `OverviewLayout`, `SettingsLayout`, `SettingsNav`, `SettingsGroup`, `SettingRow`                                                                                   |
| Language  | `TextProvider`, `useText`, `createText`, English and German dictionaries                                                                                                                       |

`@facet-tools/ui/primitives` keeps the classic components for at least the next minor
release; each one is deprecated and renders its replacement from the table above (the
CHANGELOG lists the map). `@facet-tools/ui/tokens` keeps the deprecated classic names `color`, `font`,
`fontSize`, `space` and `MEANING_COLOR`, each a reference to a role;
`@facet-tools/ui/tokens.css` supplies the role variables.

Charts take their series colours from `--t-series-1` … `--t-series-4`, an order chosen
to stay distinguishable under common colour-vision deficiencies; a fifth series starts again
at the first. A `null` value is drawn as a gap or
written as "not measured", never as zero.

[Source](https://github.com/facet-framework/facet-ui) ·
[Issues](https://github.com/facet-framework/facet-ui/issues) ·
[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

Licensed under Apache-2.0. See [LICENSE](LICENSE), [NOTICE](NOTICE) and
[third-party dependencies](THIRD_PARTY.md).
