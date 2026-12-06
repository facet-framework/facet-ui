/**
 * The accessibility contract of every public component.
 *
 * One entry per export that renders: which role it exposes, where its accessible name comes
 * from, which keys it answers, how it moves focus and what it announces. The contract is data,
 * so a test (`contracts.spec.tsx`) can hold the component to it: the fixture must expose the
 * role and the name, every keyboard interaction listed here must have a test that presses the
 * keys, the focus model must match what can be focused, and the live region must exist. The
 * counting test fails when an export has no contract or a contract has no export.
 *
 * Keys are `<entry>:<export>`. Entry `root` is `@facet-tools/ui`, entry `primitives` is
 * `@facet-tools/ui/primitives`.
 *
 * This module has no imports on purpose: `test/browser` reads it directly.
 */

/** Where the accessible name of the component's primary element comes from. */
export type NameSource =
  /** The element's own text content. */
  | "content"
  /** A required prop (`label`, `title`, ...) that becomes `aria-label` or the visible heading. */
  | "label-prop"
  /** `aria-labelledby` pointing at a visible heading or caption the component renders. */
  | "labelledby"
  /** A native `<label>` the component or `Field` associates with the control. */
  | "native-label"
  /** The component renders no named element: structure, decoration or a pure wrapper. */
  | "none";

/** How the component moves or holds keyboard focus. */
export type FocusModel =
  /** Nothing inside takes focus. */
  | "none"
  /** Natively focusable controls in document order. */
  | "native"
  /** One tab stop, the arrows move between the items. */
  | "roving"
  /** Modal: focus moves in, Tab stays inside, focus returns to the opener when it closes. */
  | "trap"
  /** Focus moves into the component when it opens and returns to the opener when it closes. */
  | "return"
  /** The component contains no focus logic of its own; focusable content comes from its slots. */
  | "slots";

/** What the component announces to assistive technology without being focused. */
export type AnnouncementKind =
  | "none"
  /** `role="status"` or `aria-live="polite"`. */
  | "status"
  /** `role="alert"` or `aria-live="assertive"`. */
  | "alert";

export type KeyboardInteraction = {
  /** Unique within the component; names the test that presses the keys. */
  id: string;
  /** The keys, e.g. `ArrowRight` or `Home, End`. */
  keys: string;
  effect: string;
};

export type A11yContract = {
  /** ARIA role of the primary element; `none` when the component has no semantics of its own. */
  role: string;
  name: { source: NameSource; note: string };
  keyboard: KeyboardInteraction[];
  focus: { model: FocusModel; note: string };
  announcements: {
    kind: AnnouncementKind;
    note: string;
    /** Announced only in a state a static rendering is not in; a keyboard test reaches it. */
    onState?: boolean;
  };
};

const key = (id: string, keys: string, effect: string): KeyboardInteraction => ({
  id,
  keys,
  effect,
});

const NO_KEYS: KeyboardInteraction[] = [];
const NO_FOCUS = { model: "none", note: "Not focusable." } as const;
const QUIET = { kind: "none", note: "Nothing is announced." } as const;
const NO_NAME = { source: "none", note: "No named element." } as const;

/** A page-level structure or decoration: no role, no name, no keys, no focus, no announcement. */
const structure = (note: string): A11yContract => ({
  role: "none",
  name: { source: "none", note },
  keyboard: NO_KEYS,
  focus: NO_FOCUS,
  announcements: QUIET,
});

/** A read-only element with a role and a name. */
const named = (role: string, source: NameSource, note: string): A11yContract => ({
  role,
  name: { source, note },
  keyboard: NO_KEYS,
  focus: NO_FOCUS,
  announcements: QUIET,
});

const ACTIVATE = key("activate", "Enter, Space", "Activates the control, as a click does.");

/** Contracts of the root entry. */
const ROOT: Record<string, A11yContract> = {
  TextProvider: structure("Provides text; renders no element."),
  Icon: named("img", "label-prop", "`label` names it; without one it is `aria-hidden` decoration."),
  Button: {
    role: "button",
    name: { source: "content", note: "Its text; an icon-only button needs `aria-label`." },
    keyboard: [ACTIVATE],
    focus: {
      model: "native",
      note: "A native button or link. `disabledReason` keeps it focusable; so does `loading`, which marks it `aria-busy` and ignores presses.",
    },
    announcements: QUIET,
  },
  IconButton: {
    role: "button",
    name: { source: "label-prop", note: "`label` is required and becomes `aria-label`." },
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "A native button." },
    announcements: QUIET,
  },
  Switch: {
    role: "switch",
    name: { source: "label-prop", note: "`label` becomes `aria-label`; `hint` describes it." },
    keyboard: [key("toggle", "Enter, Space", "Moves the switch; a locked switch ignores it.")],
    focus: { model: "native", note: "A native button with `role=switch`." },
    announcements: QUIET,
  },
  Segment: {
    role: "radiogroup",
    name: { source: "label-prop", note: "`label` names the group; each option names itself." },
    keyboard: [
      key(
        "arrows",
        "ArrowLeft, ArrowRight, ArrowUp, ArrowDown",
        "Moves to the next option and chooses it.",
      ),
      key("ends", "Home, End", "Moves to the first or last enabled option and chooses it."),
    ],
    focus: {
      model: "roving",
      note: "One tab stop on the chosen option; disabled options are skipped.",
    },
    announcements: QUIET,
  },
  Tabs: {
    role: "tablist",
    name: { source: "label-prop", note: "`label` names the tab list; each tab names itself." },
    keyboard: [
      key("arrows", "ArrowLeft, ArrowRight", "Moves to the next tab, wraps, and selects it."),
      key("ends", "Home, End", "Moves to the first or last tab and selects it."),
    ],
    focus: { model: "roving", note: "One tab stop on the selected tab." },
    announcements: QUIET,
  },
  Chip: {
    role: "button",
    name: {
      source: "content",
      note: "Its text and count; the remove button is named by the text catalogue.",
    },
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "A native button when it acts; a plain label otherwise." },
    announcements: QUIET,
  },
  Badge: structure("Plain text; the tone is never the only carrier of meaning."),
  Dot: structure("Decoration, `aria-hidden`; the word beside it carries the meaning."),
  Kbd: named("none", "none", "Plain text in a `kbd` element."),
  KeyValue: structure("A term and its description inside a description list."),
  Field: {
    role: "textbox",
    name: { source: "native-label", note: "Renders the `<label>` for the control it wraps." },
    keyboard: NO_KEYS,
    focus: { model: "slots", note: "The control is passed in with the generated id." },
    announcements: QUIET,
  },
  ErrorSummary: {
    role: "alert",
    name: NO_NAME,
    keyboard: [
      key("follow", "Enter", "On an entry, moves the focus to the control that holds the error."),
    ],
    focus: {
      model: "native",
      note: "Takes the focus when it appears; each entry is a link to its control.",
    },
    announcements: { kind: "alert", note: "The failed submit is announced at once." },
  },
  SearchField: {
    role: "searchbox",
    name: { source: "label-prop", note: "`label` becomes `aria-label`." },
    keyboard: [key("type", "Characters", "Types into the field.")],
    focus: { model: "native", note: "A native search input." },
    announcements: QUIET,
  },
  Meter: named("meter", "label-prop", "`label` becomes `aria-label`; an unmeasured value says so."),
  Metric: structure("Label and value are text; an unmeasured value reads as not measured."),
  Finding: structure("Its sentence is the page heading."),
  Section: named("region", "label-prop", "A string `title` names the region."),
  Surface: structure("A styled container."),
  Text: structure("Text in the chosen element."),
  Divider: named("separator", "none", "A divider with its orientation."),
  ListRow: {
    role: "button",
    name: { source: "content", note: "Its title, sub line and trailing text." },
    keyboard: [ACTIVATE],
    focus: {
      model: "native",
      note: "A button with `onClick`, a link with `href`; static text otherwise.",
    },
    announcements: QUIET,
  },
  Skeleton: structure("`aria-hidden` placeholder; `LoadingState` carries the announcement."),
  EmptyState: {
    role: "status",
    name: NO_NAME,
    keyboard: NO_KEYS,
    focus: { model: "slots", note: "The action passed in is the only focusable content." },
    announcements: { kind: "status", note: "A polite status; `tone=error` is an alert." },
  },
  ErrorState: {
    role: "alert",
    name: NO_NAME,
    keyboard: NO_KEYS,
    focus: { model: "slots", note: "The retry button and the action are the focusable content." },
    announcements: { kind: "alert", note: "The failure is announced at once." },
  },
  LoadingState: {
    role: "status",
    name: NO_NAME,
    keyboard: NO_KEYS,
    focus: NO_FOCUS,
    announcements: {
      kind: "status",
      note: "A hidden label says what loads; the rows are decoration.",
    },
  },
  OfflineState: {
    role: "status",
    name: NO_NAME,
    keyboard: NO_KEYS,
    focus: { model: "slots", note: "The reconnect button is the only focusable content." },
    announcements: { kind: "status", note: "The connection state is announced politely." },
  },
  Distribution: {
    role: "group",
    name: {
      source: "label-prop",
      note: "`label` names the group; each part is named `label: value`.",
    },
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "Each part is a toggle button." },
    announcements: QUIET,
  },
  DepthDeck: named("list", "label-prop", "`label` names the list."),
  DataTable: {
    role: "region",
    name: { source: "label-prop", note: "`label` names the region and the table." },
    keyboard: [
      key(
        "sort",
        "Enter, Space",
        "A sortable column header button toggles the sort; aria-sort says which.",
      ),
      key(
        "rows",
        "ArrowUp, ArrowDown",
        "With `onRowClick` the rows form a grid: moves between rows.",
      ),
      key("row-ends", "Home, End", "Jumps to the first or last row."),
      key("row-activate", "Enter, Space", "Activates the focused row, as a click does."),
    ],
    focus: {
      model: "roving",
      note: "One tab stop on the rows; the scroll region is reachable too.",
    },
    announcements: QUIET,
  },
  Pagination: {
    role: "navigation",
    name: { source: "label-prop", note: "Named by the text catalogue." },
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "Buttons and one select, in document order." },
    announcements: { kind: "status", note: "The range text is `aria-live=polite`." },
  },
  CollectionToolbar: {
    role: "toolbar",
    name: { source: "label-prop", note: "Named by the text catalogue." },
    keyboard: [key("type", "Characters", "Types into the search field."), ACTIVATE],
    focus: { model: "native", note: "Search field, chips and buttons in document order." },
    announcements: QUIET,
  },
  Collection: structure(
    "`aria-busy` while loading; the states render `EmptyState` and `LoadingState`.",
  ),
  SortHint: structure("Plain text with the direction."),
  Menu: {
    role: "menu",
    name: { source: "label-prop", note: "`label` becomes `aria-label`." },
    keyboard: [
      key("arrows", "ArrowDown, ArrowUp", "Moves to the next or previous item and wraps."),
      key("ends", "Home, End", "Moves to the first or last item."),
      key("activate", "Enter, Space", "Activates the item."),
      key("escape", "Escape", "Calls `onClose`; the focus returns to the opener."),
    ],
    focus: {
      model: "return",
      note: "Opens on an item when it came from the keyboard; closing hands focus back.",
    },
    announcements: QUIET,
  },
  MenuButton: {
    role: "button",
    name: {
      source: "content",
      note: "The visible label, e.g. the current choice; the menu takes `menuLabel`, else the button names it.",
    },
    keyboard: [
      key("open", "Enter, Space, ArrowDown", "Opens the menu with the focus on its first item."),
      key("open-last", "ArrowUp", "Opens the menu with the focus on its last item."),
      key(
        "pick",
        "Enter, Space",
        "On an item: picks it; an action or a single choice closes the menu with the focus on the button, a multiple choice keeps it open.",
      ),
      key("escape", "Escape", "From the button or an item: closes the menu, focus on the button."),
      key(
        "tab",
        "Tab, Shift+Tab",
        "From the button or an item: closes the menu; Tab moves to the control after the button, Shift+Tab back.",
      ),
    ],
    focus: {
      model: "return",
      note: "`aria-haspopup=menu` and `aria-expanded`; a pointer opens the menu without moving the focus.",
    },
    announcements: QUIET,
  },
  Sheet: {
    role: "dialog",
    name: { source: "labelledby", note: "The visible title." },
    keyboard: [
      key("escape", "Escape", "Calls `onClose`."),
      key("trap", "Tab, Shift+Tab", "Stays inside the sheet and wraps."),
    ],
    focus: { model: "trap", note: "Modal: focus moves in and returns to the opener." },
    announcements: QUIET,
  },
  Dialog: {
    role: "dialog",
    name: { source: "labelledby", note: "The visible title." },
    keyboard: [
      key("escape", "Escape", "Calls `onClose`."),
      key("trap", "Tab, Shift+Tab", "Stays inside the dialog and wraps."),
    ],
    focus: { model: "trap", note: "Modal: focus moves in and returns to the opener." },
    announcements: QUIET,
  },
  Tooltip: named("tooltip", "content", "Its text."),
  Breadcrumbs: {
    role: "navigation",
    name: { source: "label-prop", note: "Named by the text catalogue." },
    keyboard: [
      key("open-siblings", "Enter, Space", "The caret opens the sibling list."),
      key("escape", "Escape", "Closes the open list and returns focus to its caret."),
      key("filter", "Characters", "Filters the siblings; a filter without a match says so."),
    ],
    focus: {
      model: "return",
      note: "The sibling search takes focus; Escape hands it back to the caret.",
    },
    announcements: {
      kind: "status",
      note: "A filter without a match is announced.",
      onState: true,
    },
  },
  TooltipLayer: {
    role: "none",
    name: NO_NAME,
    keyboard: NO_KEYS,
    focus: NO_FOCUS,
    announcements: QUIET,
  },
  Stack: structure("Layout only."),
  Row: structure("Layout only."),
  Grid: structure("Layout only."),
  Page: structure("Layout only."),
  Columns: structure("Layout only."),
  MasterDetail: {
    role: "none",
    name: NO_NAME,
    keyboard: NO_KEYS,
    focus: {
      model: "slots",
      note: "The back button of the detail pane, when `onBack` is set, comes first in that pane.",
    },
    announcements: QUIET,
  },
  OverviewLayout: structure("Layout only; the title is the page's level 1 heading."),
  SettingsNav: {
    role: "navigation",
    name: { source: "label-prop", note: "`label`, else “Settings” from the text catalogue." },
    keyboard: [ACTIVATE],
    focus: {
      model: "native",
      note: "The search field, then one button per section; `aria-current` marks the open one.",
    },
    announcements: {
      kind: "status",
      note: "A search without a match is a polite status.",
      onState: true,
    },
  },
  SettingsGroup: {
    role: "group",
    name: { source: "labelledby", note: "The heading, when `title` is set." },
    keyboard: NO_KEYS,
    focus: { model: "slots", note: "The controls of its rows." },
    announcements: { kind: "alert", note: "The `error` of a row, through `SettingRow`." },
  },
  SettingRow: {
    role: "none",
    name: {
      source: "none",
      note: "Its label names the control when `control` is a function that spreads the ids it receives.",
    },
    keyboard: NO_KEYS,
    focus: { model: "slots", note: "The control at the end." },
    announcements: { kind: "alert", note: "`error`, the reason a change was not saved, at once." },
  },
  SettingsLayout: {
    role: "none",
    name: NO_NAME,
    keyboard: NO_KEYS,
    focus: {
      model: "slots",
      note: "The back button of the open section, when `onBack` is set, comes first in it.",
    },
    announcements: QUIET,
  },
  TextInput: {
    role: "textbox",
    name: { source: "native-label", note: "Inside `Field`, or `aria-label` from the caller." },
    keyboard: [key("type", "Characters", "Types into the field.")],
    focus: { model: "native", note: "A native input." },
    announcements: QUIET,
  },
  TextArea: {
    role: "textbox",
    name: { source: "native-label", note: "Inside `Field`, or `aria-label` from the caller." },
    keyboard: [key("type", "Characters", "Types into the field.")],
    focus: { model: "native", note: "A native textarea." },
    announcements: QUIET,
  },
  Select: {
    role: "combobox",
    name: {
      source: "native-label",
      note: "Inside `Field` its label names the trigger, else `aria-label`; the list takes the same name.",
    },
    keyboard: [
      key("open", "Enter, Space, ArrowDown, ArrowUp", "Opens the list on the chosen option."),
      key(
        "arrows",
        "ArrowDown, ArrowUp, PageDown, PageUp",
        "In the open list: moves the active option, skipping disabled ones, without wrapping.",
      ),
      key("ends", "Home, End", "Moves to the first or the last option; opens a closed list."),
      key(
        "type-ahead",
        "Characters",
        "Moves to the next option whose label starts with the typed letters; opens a closed list.",
      ),
      key("choose", "Enter, Space", "In the open list: chooses the active option and closes it."),
      key("escape", "Escape", "Closes the list without a change."),
      key(
        "tab",
        "Tab",
        "Chooses an option the arrows or typed letters moved to, closes the list and moves to the next control; after a hover it closes without a change.",
      ),
    ],
    focus: {
      model: "native",
      note: "The trigger is a native button and keeps the focus; `aria-activedescendant` names the active option of the open list. `native` renders the platform's select.",
    },
    announcements: QUIET,
  },
  Checkbox: {
    role: "checkbox",
    name: { source: "native-label", note: "`label` is a `<label>` of the box, or `aria-label`." },
    keyboard: [key("toggle", "Space", "Ticks or clears the box; a mixed box becomes ticked.")],
    focus: {
      model: "native",
      note: "A native checkbox, drawn by the design system; `description` describes it.",
    },
    announcements: QUIET,
  },
  Sparkline: named("img", "label-prop", "`label` plus the latest measured value."),
  BarChart: {
    role: "list",
    name: { source: "label-prop", note: "`label` names the list; each row reads label and value." },
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "With `onPick` each row is a toggle button." },
    announcements: QUIET,
  },
  LineChart: named(
    "figure",
    "labelledby",
    "A caption names it; a data table replaces the drawing.",
  ),
  BandChart: named("img", "label-prop", "`label` plus min, median and max."),
  Sunburst: named("figure", "labelledby", "A caption names it; a list replaces the drawing."),
  Treemap: {
    role: "list",
    name: { source: "label-prop", note: "`label` names the list." },
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "With `onPick` each cell is a toggle button." },
    announcements: QUIET,
  },
  Pyramid: {
    role: "list",
    name: { source: "label-prop", note: "`label` names the list." },
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "With `onPick` each layer is a toggle button." },
    announcements: QUIET,
  },
  ShareBar: named("img", "label-prop", "`label` plus the labelled parts."),
  CalendarHeatmap: {
    role: "img",
    name: { source: "label-prop", note: "`label` plus a summary." },
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "With `onPick` the busiest days are toggle buttons." },
    announcements: QUIET,
  },
  DateHistogram: named(
    "list",
    "label-prop",
    "`label` names the list; each column reads its count.",
  ),
  RingMeter: named("meter", "label-prop", "`label` becomes `aria-label`."),
  Avatar: named("img", "label-prop", "`name` is the accessible name."),
  Timeline: named("list", "label-prop", "`label` names the list."),
  Spinner: {
    role: "status",
    name: { source: "label-prop", note: "`label`, else the text catalogue." },
    keyboard: NO_KEYS,
    focus: NO_FOCUS,
    announcements: { kind: "status", note: "Announces that something loads." },
  },
  Toolbar: {
    role: "toolbar",
    name: { source: "label-prop", note: "`label` becomes `aria-label`." },
    keyboard: [
      key(
        "arrows",
        "ArrowLeft, ArrowRight (ArrowUp, ArrowDown when vertical)",
        "Moves between the tools and wraps.",
      ),
      key("ends", "Home, End", "Moves to the first or last tool."),
    ],
    focus: {
      model: "native",
      note: "Every tool stays in the tab order; the arrows are an addition.",
    },
    announcements: QUIET,
  },
  ToolbarSeparator: named("separator", "none", "A divider between tool groups."),
  ColorSwatches: {
    role: "radiogroup",
    name: {
      source: "label-prop",
      note: "`label` names the group; each swatch is named by its label.",
    },
    keyboard: [
      key("arrows", "ArrowLeft, ArrowRight", "Moves between the swatches."),
      key("choose", "Enter, Space", "Chooses the focused swatch."),
    ],
    focus: { model: "roving", note: "One tab stop on the chosen swatch." },
    announcements: QUIET,
  },
  OverlayLayer: structure("Places overlay content; renders a hidden marker."),
  Toast: {
    role: "status",
    name: NO_NAME,
    keyboard: [key("undo", "Enter, Space", "The Undo button restores the data.")],
    focus: {
      model: "native",
      note: "The Undo button and the action; the toast never takes focus.",
    },
    announcements: { kind: "status", note: "The toast is the one live region." },
  },
  ToastRegion: structure("Adds no live region; each toast is one."),
  ConfirmButton: {
    role: "button",
    name: { source: "content", note: "The label at rest, the armed label while armed." },
    keyboard: [
      key("arm", "Enter, Space", "The first press arms; the second one confirms."),
      key("disarm", "Escape", "Disarms without closing a dialog around it."),
    ],
    focus: { model: "native", note: "A native button; leaving it disarms." },
    announcements: { kind: "alert", note: "Arming and confirming are announced assertively." },
  },
  AreaBar: {
    role: "navigation",
    name: {
      source: "labelledby",
      note: "The area title; with `kind=tabs` the tab list has this name.",
    },
    keyboard: [
      key(
        "arrows",
        "ArrowLeft, ArrowRight",
        "With `kind=tabs`: moves to the next tab and selects it.",
      ),
      key("ends", "Home, End", "With `kind=tabs`: moves to the first or last tab."),
    ],
    focus: { model: "roving", note: "Tabs: one tab stop. Pages: links in document order." },
    announcements: { kind: "status", note: "The meta line is a polite status." },
  },
  TabPanel: {
    role: "tabpanel",
    name: { source: "labelledby", note: "`labelledBy` points at the active tab." },
    keyboard: NO_KEYS,
    focus: { model: "slots", note: "Content only." },
    announcements: QUIET,
  },
  AppShell: {
    role: "main",
    name: NO_NAME,
    keyboard: NO_KEYS,
    focus: {
      model: "slots",
      note: "The landmarks come in through the slots: `AppBar` is the banner, `NavBar` the navigation, the page the `main`. `modal` makes the bars, the page and the chrome inert.",
    },
    announcements: QUIET,
  },
  AppFrame: {
    role: "main",
    name: NO_NAME,
    keyboard: NO_KEYS,
    focus: { model: "slots", note: "Same order as `AppShell`: the bars, the page, the tab bar." },
    announcements: QUIET,
  },
  AppBar: {
    role: "banner",
    name: NO_NAME,
    keyboard: [
      ACTIVATE,
      key(
        "shortcut",
        "Control+K",
        "With `command.shortcut`, opens the command field from anywhere in the page; the field announces the keys through `aria-keyshortcuts`.",
      ),
    ],
    focus: {
      model: "native",
      note: "History, brand, title, command field, actions, mode switch and settings in document order. A fresh settings page is the settings button's description.",
    },
    announcements: QUIET,
  },
  ModeSwitch: {
    role: "switch",
    name: {
      source: "label-prop",
      note: "`label`, else “Dark mode” from the text catalogue; the name stays and `aria-checked` is on in dark mode.",
    },
    keyboard: [key("toggle", "Enter, Space", "Switches between dark and light.")],
    focus: { model: "native", note: "A native button with `role=switch`." },
    announcements: QUIET,
  },
  HistoryMenu: {
    role: "menu",
    name: { source: "label-prop", note: "Named by the text catalogue." },
    keyboard: [
      key("arrows", "ArrowDown, ArrowUp", "Moves between the entries."),
      key("escape", "Escape", "Calls `onClose`; the focus returns to the opener."),
    ],
    focus: { model: "return", note: "As `Menu`." },
    announcements: QUIET,
  },
  HistoryNav: {
    role: "none",
    name: {
      source: "none",
      note: "Each button is named by the text catalogue; a disabled one says why, e.g. “Back — no earlier place”.",
    },
    keyboard: [
      key(
        "open",
        "ArrowDown, ArrowUp",
        "The history button opens the menu on the first or last entry.",
      ),
    ],
    focus: { model: "native", note: "Buttons in document order; a disabled one still says why." },
    announcements: QUIET,
  },
  NavBar: {
    role: "navigation",
    name: { source: "label-prop", note: "`label`, else the text catalogue." },
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "Buttons in document order; `aria-current` marks the page." },
    announcements: QUIET,
  },
  MobileTabBar: {
    role: "navigation",
    name: { source: "label-prop", note: "`label`, else the text catalogue." },
    keyboard: [ACTIVATE],
    focus: {
      model: "native",
      note: "Buttons in document order; `aria-current` marks the page. A tab with `expanded` opens a sheet: `aria-haspopup` and `aria-expanded`, never `aria-current`.",
    },
    announcements: QUIET,
  },
  MoreSheet: {
    role: "dialog",
    name: { source: "labelledby", note: "The sheet title." },
    keyboard: [
      key("escape", "Escape", "Calls `onClose`."),
      key("trap", "Tab, Shift+Tab", "Stays inside the sheet and wraps."),
      key("choice", "ArrowLeft, ArrowRight", "Moves between the options of the exclusive choice."),
    ],
    focus: { model: "trap", note: "A modal `Sheet`." },
    announcements: QUIET,
  },
};

/** The legacy `@facet-tools/ui/primitives` components; the view name and `*Control` are one component. */
const LEGACY: Record<string, A11yContract> = {
  Bar: named("meter", "label-prop", "`label` becomes `aria-label`."),
  Blind: {
    role: "dialog",
    name: { source: "labelledby", note: "`label` is the visible title." },
    keyboard: [
      key("escape", "Escape", "Calls `onClose`; the scrim is a convenience for the pointer."),
      key("trap", "Tab, Shift+Tab", "Stays inside the panel and wraps."),
    ],
    focus: {
      model: "trap",
      note: "A modal `Sheet`: focus moves in and returns to the opener.",
    },
    announcements: QUIET,
  },
  Button: {
    role: "button",
    name: { source: "content", note: "Its text." },
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "A native button." },
    announcements: QUIET,
  },
  Counter: structure("The final value is read at once as hidden text; the counting is decoration."),
  Dot: named("img", "label-prop", "`label` names it; without one it is `aria-hidden`."),
  EmptyState: {
    role: "status",
    name: NO_NAME,
    keyboard: NO_KEYS,
    focus: { model: "slots", note: "The action passed in." },
    announcements: { kind: "status", note: "A polite status." },
  },
  EntryCards: {
    role: "list",
    name: NO_NAME,
    keyboard: [ACTIVATE],
    focus: { model: "native", note: "A card that opens is a native button." },
    announcements: QUIET,
  },
  ErrorState: {
    role: "alert",
    name: NO_NAME,
    keyboard: [key("retry", "Enter, Space", "The retry button repeats the action.")],
    focus: { model: "native", note: "The retry button." },
    announcements: { kind: "alert", note: "The failure is announced at once." },
  },
  FieldRow: structure("A term and its description inside a description list."),
  Hairline: named("separator", "none", "A divider."),
  Kbd: named("none", "none", "A `kbd` element with an `aria-label`."),
  SegmentBand: named("img", "label-prop", "`label`, else the segments in words."),
  Sheet: {
    role: "dialog",
    name: { source: "labelledby", note: "`label` is the visible title." },
    keyboard: [
      key("escape", "Escape", "Calls `onClose`."),
      key("trap", "Tab, Shift+Tab", "Stays inside the panel and wraps."),
    ],
    focus: {
      model: "trap",
      note: "A modal `Sheet`: focus moves in and returns to the opener.",
    },
    announcements: QUIET,
  },
  Skeleton: {
    role: "status",
    name: { source: "label-prop", note: "`label` becomes `aria-label`." },
    keyboard: NO_KEYS,
    focus: NO_FOCUS,
    announcements: { kind: "status", note: "A busy status that names what loads." },
  },
  Stack: structure("Layout only."),
  StatValue: structure("Label, value and hint are plain text."),
  Surface: structure("A styled container."),
  Text: structure("Text in the chosen element."),
};

function build(): Record<string, A11yContract> {
  const out: Record<string, A11yContract> = {};
  for (const [name, contract] of Object.entries(ROOT)) out[`root:${name}`] = contract;
  for (const [name, contract] of Object.entries(LEGACY)) {
    out[`primitives:${name}`] = contract;
    out[`primitives:${name}Control`] = contract;
  }
  return out;
}

/** Every contract, by `<entry>:<export>`. */
export const A11Y_CONTRACTS: Readonly<Record<string, A11yContract>> = build();
