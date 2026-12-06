import { useState, type ReactElement } from "react";
import * as R from "../index";

/**
 * Stateful pages that put the real components together the way an app does. The keyboard tests
 * press keys on them, in jsdom and in Chromium (`test/browser`), and the state shows in the DOM
 * (`aria-*`, text), never in a mock.
 */

const noop = () => {};

export function MenuScenario(): ReactElement {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState("nothing");
  const trigger = R.useMenuTrigger(open, () => setOpen((o) => !o));
  return (
    <div style={{ position: "relative" }}>
      <R.Button
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={trigger.onClick}
        onKeyDown={trigger.onKeyDown}
      >
        Actions
      </R.Button>
      {open ? (
        <R.MenuFocusContext.Provider value={trigger.focus}>
          <R.Menu
            label="Actions menu"
            onClose={() => setOpen(false)}
            style={{ insetBlockStart: 40, insetInlineStart: 0 }}
            groups={[
              {
                items: ["Open", "Rename", "Delete"].map((label) => ({
                  key: label,
                  label,
                  onSelect: () => {
                    setPicked(label);
                    setOpen(false);
                  },
                })),
              },
            ]}
          />
        </R.MenuFocusContext.Provider>
      ) : null}
      <output data-testid="picked">{picked}</output>
    </div>
  );
}

/** A role picker in a menu button, with a field after it to Tab to. */
export function MenuButtonScenario(): ReactElement {
  const [role, setRole] = useState("Developer");
  return (
    <div>
      <R.MenuButton
        menuLabel="Role"
        groups={[
          {
            select: "single",
            items: ["Developer", "Lead", "Product", "Support"].map((label) => ({
              key: label,
              label,
              checked: label === role,
              onSelect: () => setRole(label),
            })),
          },
        ]}
      >
        {role}
      </R.MenuButton>
      <input aria-label="After" />
    </div>
  );
}

export function DialogScenario(): ReactElement {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  return (
    <div>
      <R.Button onClick={() => setOpen(true)}>Open dialog</R.Button>
      <output data-testid="saved">{saved ? "saved" : "not saved"}</output>
      <R.Dialog
        open={open}
        title="Rename"
        onClose={() => setOpen(false)}
        footer={
          <>
            <R.Button onClick={() => setOpen(false)}>Cancel</R.Button>
            <R.Button
              variant="primary"
              onClick={() => {
                setSaved(true);
                setOpen(false);
              }}
            >
              Save
            </R.Button>
          </>
        }
      >
        <R.Field label="Name">{(id) => <R.TextInput id={id} data-autofocus />}</R.Field>
      </R.Dialog>
    </div>
  );
}

export function SheetScenario(): ReactElement {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <R.Button onClick={() => setOpen(true)}>Open sheet</R.Button>
      <R.Sheet open={open} title="Details" onClose={() => setOpen(false)}>
        <R.Button>First action</R.Button>
        <R.Button>Second action</R.Button>
      </R.Sheet>
    </div>
  );
}

/**
 * The document's tooltip over a sheet: the sheet's close button takes the keyboard focus while
 * the sheet still slides in, so its tooltip appears at once on a control that is still moving.
 */
export function SheetTooltipScenario(): ReactElement {
  return (
    <>
      <R.TooltipLayer />
      <SheetScenario />
    </>
  );
}

export function MoreSheetScenario(): ReactElement {
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState("reader");
  return (
    <div>
      <R.Button onClick={() => setOpen(true)}>Open more</R.Button>
      <output data-testid="role">{role}</output>
      <R.MoreSheet
        open={open}
        onClose={() => setOpen(false)}
        items={[{ key: "tasks", label: "Tasks", icon: "check" }]}
        choice={{
          label: "Role",
          current: role,
          onPick: setRole,
          options: [
            { key: "reader", label: "Reader" },
            { key: "editor", label: "Editor" },
            { key: "admin", label: "Admin" },
          ],
        }}
      />
    </div>
  );
}

const TAB_ITEMS = [
  { value: "one", label: "One" },
  { value: "two", label: "Two" },
  { value: "three", label: "Three" },
];

export function TabsScenario(): ReactElement {
  const [value, setValue] = useState("one");
  return (
    <div>
      <R.Tabs
        label="Sections"
        value={value}
        items={TAB_ITEMS}
        onChange={setValue}
        idPrefix="sec"
        panelId="sec-panel"
      />
      <R.TabPanel id="sec-panel" tabKey={value} labelledBy={`sec-tab-${value}`}>
        Panel {value}
      </R.TabPanel>
    </div>
  );
}

export function AreaTabsScenario(): ReactElement {
  const [value, setValue] = useState("one");
  return (
    <div>
      <R.AreaBar
        title="Area"
        kind="tabs"
        value={value}
        tabs={TAB_ITEMS}
        onChange={setValue}
        idPrefix="area"
        panelId="area-panel"
      />
      <R.TabPanel id="area-panel" tabKey={value} labelledBy={`area-tab-${value}`}>
        Panel {value}
      </R.TabPanel>
    </div>
  );
}

type Row = { id: string; name: string; size: number };
const ROWS: Row[] = [
  { id: "a", name: "Alpha", size: 3 },
  { id: "b", name: "Beta", size: 5 },
  { id: "c", name: "Gamma", size: 1 },
];

export function TableScenario(): ReactElement {
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" }>({
    key: "name",
    dir: "asc",
  });
  const [opened, setOpened] = useState("none");
  const rows = R.sortRows(ROWS, (r) => (sort.key === "size" ? r.size : r.name), sort.dir);
  return (
    <div>
      <R.DataTable
        label="Items"
        rows={rows}
        rowKey={(r) => r.id}
        sort={sort}
        onSort={(key) =>
          setSort((s) => ({ key, dir: s.key === key && s.dir === "asc" ? "desc" : "asc" }))
        }
        onRowClick={(r) => setOpened(r.id)}
        selectedKey={opened}
        columns={[
          { key: "name", label: "Name", sortable: true, render: (r) => r.name },
          { key: "size", label: "Size", sortable: true, numeric: true, render: (r) => r.size },
        ]}
      />
      <output data-testid="opened">{opened}</output>
    </div>
  );
}

export function SelectionScenario(): ReactElement {
  const [view, setView] = useState("list");
  const [on, setOn] = useState(false);
  const [colour, setColour] = useState("amber");
  const [pressed, setPressed] = useState(false);
  const [size, setSize] = useState("m");
  return (
    <div>
      <R.Segment
        label="View"
        value={view}
        onChange={setView}
        options={[
          { value: "list", label: "List" },
          { value: "grid", label: "Grid" },
          { value: "locked", label: "Locked", disabled: true, reason: "Not available" },
          { value: "board", label: "Board" },
        ]}
      />
      <R.Switch label="Notifications" checked={on} onChange={setOn} />
      <R.ColorSwatches
        label="Colour"
        value={colour}
        onChange={setColour}
        options={[
          { value: "amber", label: "Amber", color: "#d97706" },
          { value: "blue", label: "Blue", color: "#2563eb" },
          { value: "green", label: "Green", color: "#16a34a" },
        ]}
      />
      <R.Chip pressed={pressed} onClick={() => setPressed((p) => !p)}>
        Mine only
      </R.Chip>
      <R.Field label="Size">
        {(id) => (
          <R.Select
            id={id}
            value={size}
            onValueChange={setSize}
            options={[
              { value: "s", label: "Small" },
              { value: "m", label: "Medium" },
              { value: "l", label: "Large" },
            ]}
          />
        )}
      </R.Field>
      <output data-testid="size">{size}</output>
    </div>
  );
}

/** A select with groups and a disabled option, a checkbox, and a control after them. */
export function SelectScenario(): ReactElement {
  const [colour, setColour] = useState("drift");
  const [review, setReview] = useState(false);
  return (
    <div>
      <R.Field label="Colour">
        {(id) => (
          <R.Select
            id={id}
            value={colour}
            onValueChange={setColour}
            options={[
              {
                label: "Coverage",
                options: [
                  { value: "tests", label: "Tests" },
                  { value: "anchors", label: "Anchors", disabled: true },
                ],
              },
              {
                label: "Change",
                options: [
                  { value: "drift", label: "Drift", description: "Out of step with the code" },
                  { value: "age", label: "Age" },
                  { value: "authors", label: "Authors" },
                ],
              },
            ]}
          />
        )}
      </R.Field>
      <output data-testid="colour">{colour}</output>
      <R.Checkbox label="Code review" checked={review} onCheckedChange={setReview} />
      <output data-testid="review">{String(review)}</output>
      <input aria-label="After" />
    </div>
  );
}

/** Forms with a required select and a required text field in both orders, and two selects. */
export function SelectFormScenario(): ReactElement {
  const [sent, setSent] = useState("none");
  const owners = [
    { value: "ana", label: "Ana" },
    { value: "ben", label: "Ben" },
  ];
  const form = (name: string, selectFirst: boolean) => {
    const select = (
      <R.Select
        aria-label={`Owner ${name}`}
        name="owner"
        required
        placeholder="Choose"
        options={owners}
      />
    );
    const field = <input aria-label={`Title ${name}`} name="title" required />;
    return (
      <form
        aria-label={`Form ${name}`}
        onSubmit={(e) => {
          e.preventDefault();
          setSent(name);
        }}
      >
        {selectFirst ? select : field}
        {selectFirst ? field : select}
        <button type="submit">Save {name}</button>
      </form>
    );
  };
  return (
    <div>
      {form("A", true)}
      {form("B", false)}
      <form
        aria-label="Form C"
        onSubmit={(e) => {
          e.preventDefault();
          setSent("C");
        }}
      >
        <R.Select
          aria-label="Owner C"
          name="owner"
          required
          placeholder="Choose"
          options={owners}
        />
        <R.Select
          aria-label="Reviewer C"
          name="reviewer"
          required
          placeholder="Choose"
          options={owners}
        />
        <button type="submit">Save C</button>
      </form>
      <output data-testid="sent">{sent}</output>
    </div>
  );
}

export function ToolbarScenario(): ReactElement {
  return (
    <R.Toolbar label="Tools">
      <R.IconButton icon="search" label="Find" />
      <R.IconButton icon="sort" label="Sort" />
      <R.ToolbarSeparator />
      <R.IconButton icon="trash" label="Delete" />
    </R.Toolbar>
  );
}

export function BreadcrumbsScenario(): ReactElement {
  const [openKey, setOpenKey] = useState<string | null>(null);
  return (
    <R.Breadcrumbs
      openKey={openKey}
      onToggleSiblings={(key) => setOpenKey((k) => (k === key ? null : key))}
      onClose={() => setOpenKey(null)}
      crumbs={[
        {
          key: "home",
          label: "Home",
          href: "/",
          siblings: [
            { key: "docs", label: "Docs", onSelect: noop },
            { key: "blog", label: "Blog", onSelect: noop },
          ],
        },
        { key: "here", label: "Here" },
      ]}
    />
  );
}

/** The scenarios by the name the browser harness is opened with (`#menu`). */
export const SCENARIOS: Readonly<Record<string, () => ReactElement>> = {
  menu: MenuScenario,
  "menu-button": MenuButtonScenario,
  dialog: DialogScenario,
  sheet: SheetScenario,
  "sheet-tooltip": SheetTooltipScenario,
  more: MoreSheetScenario,
  tabs: TabsScenario,
  "area-tabs": AreaTabsScenario,
  table: TableScenario,
  selection: SelectionScenario,
  select: SelectScenario,
  "select-form": SelectFormScenario,
  toolbar: ToolbarScenario,
  breadcrumbs: BreadcrumbsScenario,
};
