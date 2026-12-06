/**
 * Every public component of `@facet-tools/ui`, by the task it serves, with one sentence on what
 * it is for. The sidebar, the index pages and the component pages read it; a test holds each
 * story file to its entry here.
 */
export const componentGroups = [
  "Actions",
  "Inputs",
  "Navigation",
  "Feedback",
  "Data display",
  "Layout",
  "Templates",
] as const;

export type ComponentGroup = (typeof componentGroups)[number];

export type CatalogueEntry = { name: string; group: ComponentGroup; purpose: string };

export const catalogue: CatalogueEntry[] = [
  { name: "Button", group: "Actions", purpose: "An action the reader can take." },
  {
    name: "IconButton",
    group: "Actions",
    purpose: "A button that shows an icon and names its action.",
  },
  {
    name: "ConfirmButton",
    group: "Actions",
    purpose: "A button that asks for a second press before it acts.",
  },
  { name: "Menu", group: "Actions", purpose: "A list of actions grouped under labels." },
  {
    name: "MenuButton",
    group: "Actions",
    purpose: "A button that opens a menu of actions or of one choice.",
  },
  {
    name: "Toolbar",
    group: "Actions",
    purpose: "A group of controls with one tab stop and arrow-key movement.",
  },
  {
    name: "ToolbarSeparator",
    group: "Actions",
    purpose: "A divider between groups of controls in a Toolbar.",
  },
  { name: "TextInput", group: "Inputs", purpose: "A single-line text control." },
  { name: "TextArea", group: "Inputs", purpose: "A multi-line text control." },
  { name: "Select", group: "Inputs", purpose: "One value out of a list that opens from a button." },
  {
    name: "Checkbox",
    group: "Inputs",
    purpose: "A mark on an item, or a choice in a form that applies when it is sent.",
  },
  {
    name: "SearchField",
    group: "Inputs",
    purpose: "A text field that filters what is on the page.",
  },
  { name: "Switch", group: "Inputs", purpose: "A setting that is on or off and applies at once." },
  {
    name: "ModeSwitch",
    group: "Inputs",
    purpose: "The switch between dark and light, in the app bar and the More sheet.",
  },
  { name: "Segment", group: "Inputs", purpose: "A choice among few options." },
  { name: "Chip", group: "Inputs", purpose: "A filter or a tag the reader can toggle or remove." },
  { name: "ColorSwatches", group: "Inputs", purpose: "A choice among colours." },
  {
    name: "Field",
    group: "Inputs",
    purpose: "Connects a label, hint and error message to one input.",
  },
  {
    name: "ErrorSummary",
    group: "Inputs",
    purpose: "Lists the errors of a form that could not be sent, each one a link to its field.",
  },
  {
    name: "AppBar",
    group: "Navigation",
    purpose:
      "The bar at the top of the shell: brand, title, key figures, command field and actions.",
  },
  {
    name: "NavBar",
    group: "Navigation",
    purpose: "The row of areas under the app bar; the current one is underlined.",
  },
  {
    name: "AreaBar",
    group: "Navigation",
    purpose: "The title of an area with the links or tabs between its pages.",
  },
  {
    name: "MobileTabBar",
    group: "Navigation",
    purpose: "The areas of the app as a bar at the bottom of a phone.",
  },
  {
    name: "MoreSheet",
    group: "Navigation",
    purpose: "The areas that do not fit the tab bar, as a sheet.",
  },
  { name: "Tabs", group: "Navigation", purpose: "Switches between views inside a page." },
  { name: "TabPanel", group: "Navigation", purpose: "The panel a tab controls." },
  {
    name: "Breadcrumbs",
    group: "Navigation",
    purpose: "The path to the current page, with the siblings of each step.",
  },
  { name: "Pagination", group: "Navigation", purpose: "Moves through a collection page by page." },
  {
    name: "HistoryNav",
    group: "Navigation",
    purpose: "Back and forward buttons with an optional history menu.",
  },
  { name: "HistoryMenu", group: "Navigation", purpose: "The pages visited, filterable." },
  { name: "Badge", group: "Feedback", purpose: "A short status or count in a tone." },
  { name: "Dot", group: "Feedback", purpose: "A small status mark in a tone." },
  { name: "Spinner", group: "Feedback", purpose: "Shows that work is in progress." },
  {
    name: "Skeleton",
    group: "Feedback",
    purpose: "A placeholder in the final geometry of what is loading.",
  },
  {
    name: "LoadingState",
    group: "Feedback",
    purpose: "Placeholders in the final geometry while content loads.",
  },
  {
    name: "EmptyState",
    group: "Feedback",
    purpose: "Says what is missing and offers the next step.",
  },
  {
    name: "ErrorState",
    group: "Feedback",
    purpose: "Says what failed and what the reader can do about it.",
  },
  {
    name: "OfflineState",
    group: "Feedback",
    purpose: "Says the app has no connection and since when.",
  },
  {
    name: "Toast",
    group: "Feedback",
    purpose: "A short message that goes away, with an undo where the action can be undone.",
  },
  {
    name: "ToastRegion",
    group: "Feedback",
    purpose: "The live region that holds the toasts of the app.",
  },
  { name: "Tooltip", group: "Feedback", purpose: "A short hint beside a control." },
  {
    name: "TooltipLayer",
    group: "Feedback",
    purpose: "Shows the `title` of any control inside the shell as a tooltip the keyboard reaches.",
  },
  {
    name: "Dialog",
    group: "Feedback",
    purpose: "A question or form that needs an answer before the reader goes on.",
  },
  {
    name: "Sheet",
    group: "Feedback",
    purpose: "A panel at the side or bottom for a task next to the page.",
  },
  {
    name: "Text",
    group: "Data display",
    purpose: "Text in one typography role and one colour role, in the element the caller names.",
  },
  { name: "Icon", group: "Data display", purpose: "A glyph from the icon set." },
  { name: "Kbd", group: "Data display", purpose: "A key or shortcut as key caps." },
  {
    name: "Avatar",
    group: "Data display",
    purpose: "A person or actor as initials, an icon and an optional status.",
  },
  {
    name: "KeyValue",
    group: "Data display",
    purpose:
      "One field of a record: the subject term and its value as a term and description pair.",
  },
  {
    name: "ListRow",
    group: "Data display",
    purpose: "One row of a list: title, sub line, lead and trail.",
  },
  {
    name: "DataTable",
    group: "Data display",
    purpose: "Rows and columns the reader can sort and pick.",
  },
  {
    name: "Collection",
    group: "Data display",
    purpose: "A list or table in all its states: loading, empty, filtered empty, error and ready.",
  },
  {
    name: "CollectionToolbar",
    group: "Data display",
    purpose: "Search, facets and view choice above a collection.",
  },
  { name: "SortHint", group: "Data display", purpose: "The direction a column is sorted in." },
  { name: "Metric", group: "Data display", purpose: "One measured figure with its label." },
  { name: "Finding", group: "Data display", purpose: "One result as a sentence with its figure." },
  { name: "Meter", group: "Data display", purpose: "A share of one whole as a bar." },
  {
    name: "RingMeter",
    group: "Data display",
    purpose: "A share of one whole as a ring with a figure.",
  },
  { name: "ShareBar", group: "Data display", purpose: "The parts of a whole as one bar." },
  {
    name: "Distribution",
    group: "Data display",
    purpose: "The parts of a whole as a bar with a legend the reader can pick from.",
  },
  { name: "BarChart", group: "Data display", purpose: "Bars compared across categories." },
  { name: "LineChart", group: "Data display", purpose: "Series compared over ordered categories." },
  { name: "Sparkline", group: "Data display", purpose: "A small trend line inside text or a row." },
  {
    name: "BandChart",
    group: "Data display",
    purpose: "A value range with its median on a shared scale.",
  },
  { name: "DateHistogram", group: "Data display", purpose: "Events counted in time buckets." },
  {
    name: "CalendarHeatmap",
    group: "Data display",
    purpose: "Counts per day over a range as a calendar of cells.",
  },
  { name: "Timeline", group: "Data display", purpose: "Events in time order." },
  {
    name: "Treemap",
    group: "Data display",
    purpose: "Parts of a whole as rectangles sized by value.",
  },
  {
    name: "Sunburst",
    group: "Data display",
    purpose: "A hierarchy as rings, each part sized by its value.",
  },
  {
    name: "Pyramid",
    group: "Data display",
    purpose: "Layers of different size stacked to show a hierarchy.",
  },
  {
    name: "DepthDeck",
    group: "Data display",
    purpose: "A stack of cards in which one has focus and the others recede.",
  },
  {
    name: "AppShell",
    group: "Layout",
    purpose: "The frame of an app: bars on top, the page in the middle, overlays above.",
  },
  {
    name: "Page",
    group: "Layout",
    purpose: "The padded, centred column of a page inside the shell.",
  },
  { name: "Section", group: "Layout", purpose: "A titled part of a page." },
  { name: "Surface", group: "Layout", purpose: "A panel that lifts content off the page." },
  {
    name: "Stack",
    group: "Layout",
    purpose: "Children in a column with one gap from the spacing scale.",
  },
  {
    name: "Row",
    group: "Layout",
    purpose: "Children in a line with one gap from the spacing scale.",
  },
  { name: "Grid", group: "Layout", purpose: "As many equal columns as fit." },
  {
    name: "Columns",
    group: "Layout",
    purpose: "Columns that follow the width of their container, not of the window.",
  },
  {
    name: "Divider",
    group: "Layout",
    purpose: "A hairline that separates items or groups and is announced as a separator.",
  },
  {
    name: "OverlayLayer",
    group: "Layout",
    purpose: "Places overlay content above the page, in a portal or in place.",
  },
  {
    name: "TextProvider",
    group: "Layout",
    purpose: "Supplies the text dictionary and locale to every component below it.",
  },
  {
    name: "AppFrame",
    group: "Templates",
    purpose: "The page template of every app: app bar, area navigation and a padded page.",
  },
  {
    name: "MasterDetail",
    group: "Templates",
    purpose: "A list beside its detail; one pane at a time in a narrow container.",
  },
  {
    name: "OverviewLayout",
    group: "Templates",
    purpose: "A dashboard page: heading with actions, key figures, main content and an aside.",
  },
  {
    name: "SettingsLayout",
    group: "Templates",
    purpose: "Settings: a list of sections beside the open section in a form-width column.",
  },
  {
    name: "SettingsNav",
    group: "Templates",
    purpose: "The sections of a settings page, with icons, groups and a search.",
  },
  {
    name: "SettingsGroup",
    group: "Templates",
    purpose: "A card of settings that belong together, or of destructive settings.",
  },
  {
    name: "SettingRow",
    group: "Templates",
    purpose: "One setting: its label and description, the control at the end.",
  },
];

/** The Storybook title of a component: `Components/<group>/<name>`, or `Templates/<name>`. */
export const titleOf = ({ name, group }: CatalogueEntry) =>
  group === "Templates" ? `Templates/${name}` : `Components/${group}/${name}`;

/** Storybook's id of a title: lower case, every run of other characters one dash. */
export const idOf = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** The address of an entry's docs page, for a link inside the Storybook. */
export const docsPath = (title: string) => `?path=/docs/${idOf(title)}--docs`;

export const entryOf = (name: string) => catalogue.find((entry) => entry.name === name);
