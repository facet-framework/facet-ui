import type { ReactElement } from "react";
import * as R from "../index";
import * as P from "../primitives";

/** A rendering of one public component, and the name its primary element must have. */
export type Fixture = {
  element: ReactElement;
  /** The accessible name expected for the contract's role. Absent when the contract names none. */
  name?: string | RegExp;
};

const text = R.en;

const options = [
  { value: "list", label: "List" },
  { value: "grid", label: "Grid" },
  { value: "board", label: "Board" },
];

const rows = [
  { id: "a", name: "Alpha", size: 3 },
  { id: "b", name: "Beta", size: 5 },
];

const menuItems = [
  { key: "open", label: "Open" },
  { key: "rename", label: "Rename" },
];

const navItems = [
  { key: "home", label: "Home", icon: "contents" as const, current: true },
  { key: "tasks", label: "Tasks", icon: "check" as const, badge: 3 },
];

const tabs = [
  { value: "overview", label: "Overview" },
  { value: "history", label: "History", count: 4 },
];

/** Fixtures of the root entry, by export name. */
function rootFixtures(on: () => void): Record<string, Fixture> {
  return {
    TextProvider: { element: <R.TextProvider locale="de">Text</R.TextProvider> },
    Icon: { element: <R.Icon name="search" label="Search" />, name: "Search" },
    Button: { element: <R.Button onClick={on}>Save</R.Button>, name: "Save" },
    IconButton: {
      element: <R.IconButton icon="close" label="Close" onClick={on} />,
      name: "Close",
    },
    Switch: {
      element: <R.Switch checked label="Notifications" onChange={on} />,
      name: "Notifications",
    },
    Segment: {
      element: <R.Segment label="View" value="list" options={options} onChange={on} />,
      name: "View",
    },
    Tabs: { element: <R.Tabs label="Sections" value="overview" items={tabs} />, name: "Sections" },
    Chip: {
      element: (
        <R.Chip count={4} onClick={on}>
          Open
        </R.Chip>
      ),
      name: "Open 4",
    },
    Badge: { element: <R.Badge tone="ok">Healthy</R.Badge> },
    Dot: { element: <R.Dot tone="bad" /> },
    Kbd: { element: <R.Kbd>K</R.Kbd> },
    KeyValue: {
      element: (
        <dl>
          <R.KeyValue label="Owner" value="Ada" />
        </dl>
      ),
    },
    Field: {
      element: (
        <R.Field label="Email" hint="We never share it.">
          {(id, aria) => <R.TextInput id={id} {...aria} />}
        </R.Field>
      ),
      name: "Email",
    },
    ErrorSummary: {
      element: (
        <R.ErrorSummary
          focusOnShow={false}
          items={[{ id: "owner-name", message: "Name is required" }]}
        />
      ),
    },
    SearchField: {
      element: <R.SearchField label="Search items" value="" onChange={on} />,
      name: "Search items",
    },
    Meter: { element: <R.Meter label="Coverage" value={0.4} />, name: "Coverage" },
    Metric: { element: <R.Metric label="Open findings" value={12} of={40} /> },
    Finding: { element: <R.Finding figure="12" sentence="Twelve findings are open." /> },
    Section: { element: <R.Section title="Overview">Body</R.Section>, name: "Overview" },
    Surface: { element: <R.Surface>Content</R.Surface> },
    Text: { element: <R.Text variant="meta">Content</R.Text> },
    Divider: { element: <R.Divider /> },
    ListRow: {
      element: <R.ListRow title="Item one" sub="Detail" onClick={on} />,
      name: /Item one/,
    },
    Skeleton: { element: <R.Skeleton /> },
    EmptyState: { element: <R.EmptyState title="Nothing here" /> },
    ErrorState: { element: <R.ErrorState onRetry={on} /> },
    LoadingState: { element: <R.LoadingState rows={2} /> },
    OfflineState: { element: <R.OfflineState onReconnect={on} /> },
    Distribution: {
      element: (
        <R.Distribution
          label="By state"
          parts={[
            { key: "open", label: "Open", value: 3 },
            { key: "done", label: "Done", value: 5 },
          ]}
          onPick={on}
        />
      ),
      name: "By state",
    },
    DepthDeck: {
      element: (
        <R.DepthDeck label="Recent" items={["One", "Two"]} focus={0} render={(item) => item} />
      ),
      name: "Recent",
    },
    DataTable: {
      element: (
        <R.DataTable
          label="Items"
          rows={rows}
          rowKey={(r) => r.id}
          sort={{ key: "name", dir: "asc" }}
          onSort={on}
          columns={[
            { key: "name", label: "Name", sortable: true, render: (r) => r.name },
            { key: "size", label: "Size", numeric: true, sortable: true, render: (r) => r.size },
          ]}
        />
      ),
      name: "Items",
    },
    Pagination: {
      element: <R.Pagination page={2} pageSize={25} total={120} onPage={on} onPageSize={on} />,
      name: text["primitives.pager.label"],
    },
    CollectionToolbar: {
      element: (
        <R.CollectionToolbar
          query=""
          queryLabel="Search items"
          onQuery={on}
          facets={[{ key: "open", label: "Open", count: 3 }]}
          sortLabel="Sort"
          onFacet={on}
          onSortOpen={on}
        />
      ),
      name: text["primitives.toolbar.label"],
    },
    Collection: { element: <R.Collection state="ready">Rows</R.Collection> },
    SortHint: { element: <R.SortHint label="Name" dir="asc" /> },
    Menu: {
      element: <R.Menu label="Actions" groups={[{ items: menuItems }]} />,
      name: "Actions",
    },
    MenuButton: {
      element: <R.MenuButton groups={[{ items: menuItems }]}>Actions</R.MenuButton>,
      name: "Actions",
    },
    Sheet: {
      element: (
        <R.Sheet open title="Details" onClose={on}>
          Body
        </R.Sheet>
      ),
      name: "Details",
    },
    Dialog: {
      element: (
        <R.Dialog open title="Rename" onClose={on}>
          Body
        </R.Dialog>
      ),
      name: "Rename",
    },
    Tooltip: { element: <R.Tooltip>Hint</R.Tooltip>, name: "Hint" },
    Breadcrumbs: {
      element: (
        <R.Breadcrumbs
          crumbs={[
            { key: "home", label: "Home", href: "/" },
            { key: "here", label: "Here" },
          ]}
        />
      ),
      name: text["primitives.crumbs.label"],
    },
    TooltipLayer: { element: <R.TooltipLayer /> },
    Stack: { element: <R.Stack>Content</R.Stack> },
    Row: { element: <R.Row>Content</R.Row> },
    Grid: { element: <R.Grid>Content</R.Grid> },
    Page: { element: <R.Page>Content</R.Page> },
    Columns: { element: <R.Columns>Content</R.Columns> },
    MasterDetail: { element: <R.MasterDetail list="List" detail="Detail" /> },
    OverviewLayout: { element: <R.OverviewLayout title="Overview">Content</R.OverviewLayout> },
    SettingsLayout: {
      element: (
        <R.SettingsLayout title="Settings" nav="Sections">
          Content
        </R.SettingsLayout>
      ),
    },
    SettingsNav: {
      element: (
        <R.SettingsNav
          items={[
            { key: "appearance", label: "Appearance", icon: "theme" },
            { key: "language", label: "Language", icon: "globe" },
          ]}
          current="appearance"
          onPick={on}
        />
      ),
      name: text["primitives.settings.label"],
    },
    SettingsGroup: {
      element: (
        <R.SettingsGroup title="History">
          <R.SettingRow label="Keep sessions" control="On" />
        </R.SettingsGroup>
      ),
      name: "History",
    },
    SettingRow: {
      element: (
        <R.SettingRow
          label="Keep sessions"
          description="Off: sessions end with the tab."
          control={(ids) => <R.Switch label="Keep sessions" {...ids} />}
        />
      ),
    },
    TextInput: {
      element: <R.TextInput aria-label="Name" />,
      name: "Name",
    },
    TextArea: { element: <R.TextArea aria-label="Notes" />, name: "Notes" },
    Select: { element: <R.Select aria-label="View" options={options} />, name: "View" },
    Checkbox: {
      element: <R.Checkbox label="Code review" onCheckedChange={on} />,
      name: "Code review",
    },
    Sparkline: { element: <R.Sparkline label="Latency" values={[1, 3, 2]} />, name: /Latency/ },
    BarChart: {
      element: (
        <R.BarChart label="By team" bars={[{ key: "a", label: "Alpha", value: 3 }]} onPick={on} />
      ),
      name: "By team",
    },
    LineChart: {
      element: (
        <R.LineChart
          label="Throughput"
          categories={["Mon", "Tue"]}
          series={[{ key: "s", label: "Runs", values: [1, 2] }]}
        />
      ),
      name: "Throughput",
    },
    BandChart: {
      element: <R.BandChart label="Cycle time" min={1} median={3} max={9} />,
      name: /Cycle time/,
    },
    Sunburst: {
      element: <R.Sunburst label="Share" nodes={[{ key: "a", label: "Alpha", value: 3 }]} />,
      name: "Share",
    },
    Treemap: {
      element: (
        <R.Treemap label="Size" items={[{ key: "a", label: "Alpha", value: 3 }]} onPick={on} />
      ),
      name: "Size",
    },
    Pyramid: {
      element: (
        <R.Pyramid label="Layers" layers={[{ key: "a", label: "Alpha", value: 3 }]} onPick={on} />
      ),
      name: "Layers",
    },
    ShareBar: {
      element: <R.ShareBar label="Split" parts={[{ key: "a", value: 3, label: "Alpha" }]} />,
      name: /Split/,
    },
    CalendarHeatmap: {
      element: (
        <R.CalendarHeatmap
          label="Activity"
          days={[{ date: "2026-01-05", count: 3 }]}
          from="2026-01-01"
          to="2026-01-31"
          onPick={on}
        />
      ),
      name: /Activity/,
    },
    DateHistogram: {
      element: (
        <R.DateHistogram
          label="Commits"
          events={[{ date: "2026-01-05" }, { date: "2026-02-05" }]}
        />
      ),
      name: "Commits",
    },
    RingMeter: { element: <R.RingMeter label="Coverage" value={0.4} />, name: "Coverage" },
    Avatar: { element: <R.Avatar name="Ada Lovelace" />, name: "Ada Lovelace" },
    Timeline: {
      element: (
        <R.Timeline label="Events" items={[{ key: "a", title: "Created", time: "10:00" }]} />
      ),
      name: "Events",
    },
    Spinner: { element: <R.Spinner label="Saving" />, name: "Saving" },
    Toolbar: {
      element: (
        <R.Toolbar label="Tools">
          <R.IconButton icon="search" label="Find" />
          <R.IconButton icon="sort" label="Sort" />
        </R.Toolbar>
      ),
      name: "Tools",
    },
    ToolbarSeparator: { element: <R.ToolbarSeparator /> },
    ColorSwatches: {
      element: (
        <R.ColorSwatches
          label="Colour"
          value="a"
          options={[
            { value: "a", label: "Amber", color: "#d97706" },
            { value: "b", label: "Blue", color: "#2563eb" },
          ]}
        />
      ),
      name: "Colour",
    },
    OverlayLayer: {
      element: (
        <R.OverlayLayer markerRef={on} host={null} portal={false}>
          Content
        </R.OverlayLayer>
      ),
    },
    Toast: {
      element: (
        <R.Toast duration={null} onUndo={on}>
          Saved
        </R.Toast>
      ),
    },
    ToastRegion: {
      element: (
        <R.ToastRegion inline>
          <R.Toast duration={null}>Saved</R.Toast>
        </R.ToastRegion>
      ),
    },
    ConfirmButton: {
      element: <R.ConfirmButton label="Delete board" onConfirm={() => true} />,
      name: "Delete board",
    },
    AreaBar: {
      element: (
        <R.AreaBar
          title="Orders"
          meta="3 open"
          value="overview"
          tabs={tabs.map((t) => ({ ...t, href: `#${t.value}` }))}
        />
      ),
      name: "Orders",
    },
    TabPanel: {
      element: (
        <>
          <div role="tablist" aria-label="Sections">
            <button type="button" role="tab" id="tab" aria-selected aria-controls="panel">
              Overview
            </button>
          </div>
          <R.TabPanel id="panel" tabKey="overview" labelledBy="tab">
            Content
          </R.TabPanel>
        </>
      ),
      name: "Overview",
    },
    AppShell: { element: <R.AppShell top={<R.AppBar title="Atlas" />}>Page</R.AppShell> },
    AppFrame: {
      element: (
        <R.AppFrame title="Overview" nav={[{ key: "home", label: "Home", current: true }]}>
          Page
        </R.AppFrame>
      ),
    },
    AppBar: {
      element: (
        <R.AppBar
          brand="Atlas"
          onHome={on}
          homeLabel="Home"
          title="Overview"
          command={{ label: "Search", onOpen: on, keys: ["Ctrl", "K"], shortcut: "Control+K" }}
          modeSwitch={{ mode: "dark" }}
          settings={{ onOpen: on, fresh: true }}
        />
      ),
    },
    ModeSwitch: {
      element: <R.ModeSwitch mode="dark" onModeChange={on} />,
      name: text["primitives.mode.dark"],
    },
    HistoryMenu: {
      element: <R.HistoryMenu entries={[{ key: "a", label: "Overview", current: true }]} />,
      name: text["primitives.history.label"],
    },
    HistoryNav: { element: <R.HistoryNav canBack canForward={false} onBack={on} /> },
    NavBar: {
      element: <R.NavBar items={navItems} onPick={on} />,
      name: text["primitives.nav.label"],
    },
    MobileTabBar: {
      element: (
        <R.MobileTabBar
          onPick={on}
          items={[
            { key: "home", label: "Home", icon: "contents", current: true },
            { key: "tasks", label: "Tasks", icon: "check", badge: true },
          ]}
        />
      ),
      name: text["primitives.nav.label"],
    },
    MoreSheet: {
      element: <R.MoreSheet open title="More" items={navItems} onClose={on} />,
      name: "More",
    },
  };
}

/** Fixtures of the legacy entry: the view name and its `*Control` wrapper are the same component. */
const legacy = (element: ReactElement, name?: string | RegExp): Fixture => ({ element, name });

function legacyFixtures(on: () => void): Record<string, Fixture> {
  return {
    Bar: legacy(<P.BarControl label="Coverage" value={4} total={10} />, "Coverage"),
    Blind: legacy(
      <P.BlindControl open label="Detail" onClose={on}>
        <button type="button">Close</button>
      </P.BlindControl>,
      "Detail",
    ),
    Button: legacy(<P.ButtonControl onClick={on}>Save</P.ButtonControl>, "Save"),
    Counter: legacy(<P.CounterControl value={5} animate={false} />),
    Dot: legacy(<P.DotControl label="overdue" />, "overdue"),
    EmptyState: legacy(<P.EmptyStateControl headline="Nothing here" />),
    EntryCards: legacy(
      <P.EntryCardsControl
        entries={[
          {
            key: "items",
            tag: "Items",
            title: "What is described",
            value: "42",
            valueMeta: "28 active",
            lead: "Every item has a team.",
            action: "Open register",
          },
        ]}
        onOpen={on}
      />,
    ),
    ErrorState: legacy(<P.ErrorStateControl error={new Error("Failed")} onRetry={on} />),
    FieldRow: legacy(
      <dl>
        <P.FieldRowControl label="Owner" value="Ada" />
      </dl>,
    ),
    Hairline: legacy(<P.HairlineControl />),
    Kbd: legacy(<P.KbdControl keys="K" />),
    SegmentBand: legacy(
      <P.SegmentBandControl
        label="Share by state"
        segments={[{ key: "a", label: "All", value: 1, color: "var(--t-intent-ok)" }]}
      />,
      "Share by state",
    ),
    Sheet: legacy(
      <P.SheetControl open label="Register" onClose={on}>
        <button type="button">Close</button>
      </P.SheetControl>,
      "Register",
    ),
    Skeleton: legacy(<P.SkeletonControl label="Loading rows" />, "Loading rows"),
    Stack: legacy(<P.StackControl>Content</P.StackControl>),
    StatValue: legacy(<P.StatValueControl label="Open" value="3" />),
    Surface: legacy(<P.SurfaceControl>Content</P.SurfaceControl>),
    Text: legacy(<P.TextControl>Content</P.TextControl>),
  };
}

/** One fixture per public component, by `<entry>:<export>`; every callback calls `on`. */
export function fixtures(on: () => void = () => {}): Record<string, Fixture> {
  const out: Record<string, Fixture> = {};
  for (const [name, fixture] of Object.entries(rootFixtures(on))) out[`root:${name}`] = fixture;
  for (const [name, fixture] of Object.entries(legacyFixtures(on))) {
    out[`primitives:${name}`] = fixture;
    out[`primitives:${name}Control`] = fixture;
  }
  return out;
}
