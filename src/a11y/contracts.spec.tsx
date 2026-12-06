import { useState } from "react";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import * as R from "../index";
import * as P from "../primitives";
import { A11Y_CONTRACTS } from "./contracts";
import { publicComponents } from "./exports";
import { fixtures } from "./fixtures";
import {
  AreaTabsScenario,
  BreadcrumbsScenario,
  DialogScenario,
  MenuButtonScenario,
  MenuScenario,
  MoreSheetScenario,
  SelectionScenario,
  SelectScenario,
  SheetScenario,
  TableScenario,
  TabsScenario,
  ToolbarScenario,
} from "./scenarios";

const text = R.en;

/** Focuses an element the way a script does, inside `act`, so React settles its updates. */
const focusOn = (element: HTMLElement) => act(() => element.focus());

const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const audit = (context: Element) =>
  axe.run(context, {
    runOnly: { type: "tag", values: WCAG },
    // jsdom paints nothing; contrast is checked on the real pages in Chromium (test/browser).
    rules: { "color-contrast": { enabled: false } },
  });
const keys = Object.keys(A11Y_CONTRACTS).sort();

const TABBABLE = "a[href], button:not([disabled]), input, select, textarea, [tabindex]";
const tabbable = (root: HTMLElement) =>
  Array.from(root.querySelectorAll<HTMLElement>(TABBABLE)).filter(
    (el) => el.getAttribute("tabindex") !== "-1",
  );

/* The counting test -------------------------------------------------------- */

/**
 * Every keyboard interaction a contract lists is pressed by a test below. The registry is keyed
 * `<component>#<interaction id>`, so a contract that promises a key nobody presses fails.
 */
const KEYBOARD: Record<string, () => Promise<void>> = {};
const add = (key: string, id: string, test: () => Promise<void>) => {
  KEYBOARD[`${key}#${id}`] = test;
};

describe("the axe check", () => {
  it("is not blind: it reports a button without a name and an image without text", async () => {
    render(
      <div>
        <button type="button" />
        {/* eslint-disable-next-line jsx-a11y/alt-text */}
        <img src="/x.png" />
      </div>,
    );
    const result = await audit(document.body);
    expect(result.violations.map((v) => v.id).sort()).toEqual(["button-name", "image-alt"]);
  });
});

describe("the accessibility contract covers the public API", () => {
  const components = publicComponents().map((c) => c.key);

  it("finds the components of both entries", () => {
    expect(components.length).toBeGreaterThanOrEqual(100);
    expect(components).toEqual(expect.arrayContaining(["root:Button", "primitives:ButtonControl"]));
  });

  it("gives every exported component a contract and no contract outlives its export", () => {
    expect(keys).toEqual(components);
  });

  it("gives every exported component a fixture that the checks below render", () => {
    expect(Object.keys(fixtures()).sort()).toEqual(components);
  });

  it("presses every keyboard interaction a contract lists, and lists every one that is pressed", () => {
    const declared = keys.flatMap((key) =>
      A11Y_CONTRACTS[key].keyboard.map((interaction) => `${key}#${interaction.id}`),
    );
    expect(Object.keys(KEYBOARD).sort()).toEqual(declared.sort());
  });

  it("states a name source, a focus model and an announcement for every contract", () => {
    for (const key of keys) {
      const c = A11Y_CONTRACTS[key];
      expect(c.name.note).not.toBe("");
      expect(c.focus.note).not.toBe("");
      expect(c.announcements.note).not.toBe("");
      const ids = c.keyboard.map((k) => k.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

/* The contract, held against the fixture ------------------------------------ */

describe.each(keys)("%s", (key) => {
  const contract = A11Y_CONTRACTS[key];
  const fixture = () => fixtures()[key];

  it("exposes its role and its accessible name", () => {
    const { name } = fixture();
    render(fixture().element);
    if (contract.role !== "none") {
      const found = screen.getAllByRole(contract.role, name === undefined ? {} : { name });
      expect(found.length).toBeGreaterThan(0);
    }
    if (contract.name.source === "none") expect(name).toBeUndefined();
    else expect(name).toBeDefined();
  });

  it("moves focus as its model says", () => {
    const { container } = render(fixture().element);
    const stops = tabbable(document.body);
    if (contract.focus.model === "none") expect(stops).toHaveLength(0);
    else if (contract.focus.model !== "slots") expect(stops.length).toBeGreaterThan(0);
    expect(container).toBeDefined();
  });

  it("announces as it says", () => {
    render(fixture().element);
    const { kind, onState } = contract.announcements;
    if (onState) return;
    const status = document.querySelectorAll('[role="status"], [aria-live="polite"]');
    const alert = document.querySelectorAll('[role="alert"], [aria-live="assertive"]');
    if (kind === "status") expect(status.length + alert.length).toBeGreaterThan(0);
    if (kind === "alert") expect(alert.length).toBeGreaterThan(0);
    if (kind === "none") expect(alert).toHaveLength(0);
  });

  it("has no WCAG 2.2 A or AA violation axe can find without a layout engine", async () => {
    render(fixture().element);
    const result = await audit(document.body);
    expect(
      result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`),
    ).toEqual([]);
  });

  for (const { id } of contract.keyboard) {
    it(`answers the keys of ${id}`, async () => {
      await KEYBOARD[`${key}#${id}`]();
    });
  }
});

/* Keyboard tests ------------------------------------------------------------- */

const ACTIVATE_KEYS = [
  "root:Button",
  "root:IconButton",
  "root:Chip",
  "root:ListRow",
  "root:Distribution",
  "root:Pagination",
  "root:CollectionToolbar",
  "root:BarChart",
  "root:Treemap",
  "root:Pyramid",
  "root:CalendarHeatmap",
  "root:AppBar",
  "root:NavBar",
  "root:SettingsNav",
  "root:MobileTabBar",
  "primitives:Button",
  "primitives:ButtonControl",
  "primitives:EntryCards",
  "primitives:EntryCardsControl",
];

/** Enter and Space on the first button or link press it, as a click does. */
for (const key of ACTIVATE_KEYS) {
  add(key, "activate", async () => {
    const on = jest.fn();
    const { container } = render(fixtures(on)[key].element);
    const user = userEvent.setup();
    const target = container.querySelector<HTMLElement>(
      "button:not([disabled]):not([aria-disabled='true']), a[href]",
    );
    expect(target).not.toBeNull();
    focusOn(target!);
    await user.keyboard("{Enter}");
    const afterEnter = on.mock.calls.length;
    expect(afterEnter).toBeGreaterThan(0);
    await user.keyboard(" ");
    expect(on.mock.calls.length).toBeGreaterThan(afterEnter);
  });
}

for (const key of ["primitives:ErrorState", "primitives:ErrorStateControl"]) {
  add(key, "retry", async () => {
    const on = jest.fn();
    render(fixtures(on)[key].element);
    const user = userEvent.setup();
    await user.tab();
    expect(screen.getByRole("button")).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(on).toHaveBeenCalledTimes(1);
  });
}

add("root:ErrorSummary", "follow", async () => {
  render(
    <>
      {fixtures()["root:ErrorSummary"].element}
      <input id="owner-name" aria-label="Name" />
    </>,
  );
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByRole("link", { name: "Name is required" })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(screen.getByLabelText("Name")).toHaveFocus();
});

add("root:Switch", "toggle", async () => {
  const on = jest.fn();
  render(fixtures(on)["root:Switch"].element);
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByRole("switch", { name: "Notifications" })).toHaveFocus();
  await user.keyboard("{Enter}");
  await user.keyboard(" ");
  expect(on).toHaveBeenCalledTimes(2);
});

add("root:ModeSwitch", "toggle", async () => {
  const on = jest.fn();
  render(fixtures(on)["root:ModeSwitch"].element);
  const user = userEvent.setup();
  await user.tab();
  const toggle = screen.getByRole("switch", { name: text["primitives.mode.dark"] });
  expect(toggle).toHaveFocus();
  expect(toggle).toHaveAttribute("aria-checked", "true");
  await user.keyboard("{Enter}");
  await user.keyboard(" ");
  expect(on).toHaveBeenCalledTimes(2);
});

add("root:AppBar", "shortcut", async () => {
  const on = jest.fn();
  render(
    <>
      {fixtures(on)["root:AppBar"].element}
      <input aria-label="Elsewhere" />
    </>,
  );
  const user = userEvent.setup();
  expect(screen.getByRole("button", { name: /Search/ })).toHaveAttribute(
    "aria-keyshortcuts",
    "Control+K",
  );
  await user.click(screen.getByLabelText("Elsewhere"));
  await user.keyboard("{Control>}k{/Control}");
  expect(on).toHaveBeenCalledTimes(1);
});

for (const key of [
  "root:SearchField",
  "root:TextInput",
  "root:TextArea",
  "root:CollectionToolbar",
]) {
  add(key, "type", async () => {
    const on = jest.fn();
    const { container } = render(fixtures(on)[key].element);
    const user = userEvent.setup();
    const field = container.querySelector<HTMLInputElement>("input, textarea")!;
    await user.tab();
    expect(field).toHaveFocus();
    await user.keyboard("a");
    expect(on.mock.calls.length > 0 || field.value === "a").toBe(true);
  });
}

/* Select and checkbox */

function selectScenario() {
  render(<SelectScenario />);
  const user = userEvent.setup();
  const trigger = screen.getByRole("combobox", { name: "Colour" });
  const listbox = () => screen.getByRole("listbox", { name: "Colour" });
  /** The name of the option the trigger points at, or null when none is active. */
  const active = () => {
    const id = trigger.getAttribute("aria-activedescendant");
    return id ? document.getElementById(id)!.textContent : null;
  };
  const value = () => screen.getByTestId("colour").textContent;
  return { user, trigger, listbox, active, value };
}

add("root:Select", "open", async () => {
  const { user, trigger, listbox, active } = selectScenario();
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
  // Closed, the list is hidden but present, so `aria-controls` names an element.
  const list = document.getElementById(trigger.getAttribute("aria-controls")!);
  expect(list).toHaveAttribute("role", "listbox");
  expect(list).not.toBeVisible();
  expect(trigger).not.toHaveAttribute("aria-activedescendant");
  for (const keys of ["{Enter}", " ", "{ArrowDown}", "{ArrowUp}"]) {
    focusOn(trigger);
    await user.keyboard(keys);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveFocus();
    expect(active()).toMatch(/^Drift/);
    expect(within(listbox()).getByRole("option", { name: /Drift/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.keyboard("{Escape}");
  }
});

add("root:Select", "arrows", async () => {
  const { user, trigger, active } = selectScenario();
  focusOn(trigger);
  await user.keyboard("{ArrowDown}{ArrowDown}");
  expect(active()).toBe("Age");
  await user.keyboard("{ArrowDown}{ArrowDown}");
  expect(active()).toBe("Authors");
  await user.keyboard("{ArrowUp}{ArrowUp}{ArrowUp}");
  // Anchors is disabled and skipped.
  expect(active()).toBe("Tests");
  await user.keyboard("{ArrowUp}");
  expect(active()).toBe("Tests");
  await user.keyboard("{PageDown}");
  expect(active()).toBe("Authors");
  await user.keyboard("{PageUp}");
  expect(active()).toBe("Tests");
});

add("root:Select", "ends", async () => {
  const { user, trigger, active } = selectScenario();
  focusOn(trigger);
  await user.keyboard("{End}");
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  expect(active()).toBe("Authors");
  await user.keyboard("{Home}");
  expect(active()).toBe("Tests");
});

add("root:Select", "type-ahead", async () => {
  const { user, trigger, active } = selectScenario();
  focusOn(trigger);
  await user.keyboard("a");
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  expect(active()).toBe("Age");
  await user.keyboard("a");
  expect(active()).toBe("Authors");
  // Anchors is disabled: the walk wraps past it to Age.
  await user.keyboard("a");
  expect(active()).toBe("Age");
  // Letters typed in a row form one search; Space within it types.
  await new Promise((done) => setTimeout(done, 600));
  await user.keyboard("au");
  expect(active()).toBe("Authors");
});

add("root:Select", "choose", async () => {
  const { user, trigger, active, value } = selectScenario();
  focusOn(trigger);
  await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  expect(value()).toBe("age");
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(trigger).toHaveFocus();
  expect(trigger).toHaveTextContent("Age");
  await user.keyboard("{ArrowDown}");
  expect(active()).toBe("Age");
  await user.keyboard("{ArrowDown} ");
  expect(value()).toBe("authors");
  expect(trigger).toHaveAttribute("aria-expanded", "false");
});

add("root:Select", "escape", async () => {
  const { user, trigger, value } = selectScenario();
  focusOn(trigger);
  await user.keyboard("{ArrowDown}{ArrowDown}{Escape}");
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(trigger).not.toHaveAttribute("aria-activedescendant");
  expect(value()).toBe("drift");
  expect(trigger).toHaveFocus();
});

add("root:Select", "tab", async () => {
  const { user, trigger, value } = selectScenario();
  focusOn(trigger);
  await user.keyboard("{ArrowDown}{ArrowDown}");
  await user.tab();
  expect(value()).toBe("age");
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(screen.getByRole("checkbox", { name: "Code review" })).toHaveFocus();
});

add("root:Checkbox", "toggle", async () => {
  render(<SelectScenario />);
  const user = userEvent.setup();
  const box = screen.getByRole("checkbox", { name: "Code review" });
  focusOn(box);
  await user.keyboard(" ");
  expect(box).toBeChecked();
  expect(screen.getByTestId("review")).toHaveTextContent("true");
  await user.keyboard(" ");
  expect(box).not.toBeChecked();
});

/* Selection: radio group, tabs, swatches, toolbar */

const radio = (group: HTMLElement, name: string) => within(group).getByRole("radio", { name });

add("root:Segment", "arrows", async () => {
  render(<SelectionScenario />);
  const user = userEvent.setup();
  const group = screen.getByRole("radiogroup", { name: "View" });
  expect(
    within(group)
      .getAllByRole("radio")
      .filter((r) => r.tabIndex === 0),
  ).toHaveLength(1);
  focusOn(radio(group, "List"));
  await user.keyboard("{ArrowRight}");
  expect(radio(group, "Grid")).toHaveFocus();
  expect(radio(group, "Grid")).toHaveAttribute("aria-checked", "true");
  await user.keyboard("{ArrowRight}");
  expect(radio(group, "Board")).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(radio(group, "List")).toHaveFocus();
  await user.keyboard("{ArrowLeft}");
  expect(radio(group, "Board")).toHaveAttribute("aria-checked", "true");
});

add("root:Segment", "ends", async () => {
  render(<SelectionScenario />);
  const user = userEvent.setup();
  const group = screen.getByRole("radiogroup", { name: "View" });
  focusOn(radio(group, "List"));
  await user.keyboard("{End}");
  expect(radio(group, "Board")).toHaveFocus();
  expect(radio(group, "Board")).toHaveAttribute("aria-checked", "true");
  await user.keyboard("{Home}");
  expect(radio(group, "List")).toHaveAttribute("aria-checked", "true");
});

add("root:ColorSwatches", "arrows", async () => {
  render(<SelectionScenario />);
  const user = userEvent.setup();
  const group = screen.getByRole("radiogroup", { name: "Colour" });
  expect(
    within(group)
      .getAllByRole("radio")
      .filter((r) => r.tabIndex === 0),
  ).toHaveLength(1);
  focusOn(radio(group, "Amber"));
  await user.keyboard("{ArrowRight}");
  expect(radio(group, "Blue")).toHaveFocus();
  await user.keyboard("{ArrowLeft}{ArrowLeft}");
  expect(radio(group, "Green")).toHaveFocus();
});

add("root:ColorSwatches", "choose", async () => {
  render(<SelectionScenario />);
  const user = userEvent.setup();
  const group = screen.getByRole("radiogroup", { name: "Colour" });
  focusOn(radio(group, "Amber"));
  await user.keyboard("{ArrowRight}");
  await user.keyboard("{Enter}");
  expect(radio(group, "Blue")).toHaveAttribute("aria-checked", "true");
});

/** Tabs and the area bar's tabs share one pattern: arrows and ends select and move. */
async function tabsFlow(Scenario: () => React.ReactElement, list: string) {
  render(<Scenario />);
  const user = userEvent.setup();
  const tabs = screen.getByRole("tablist", { name: list });
  const tab = (name: string) => within(tabs).getByRole("tab", { name });
  expect(
    within(tabs)
      .getAllByRole("tab")
      .filter((t) => t.tabIndex === 0),
  ).toHaveLength(1);
  focusOn(tab("One"));
  await user.keyboard("{ArrowRight}");
  expect(tab("Two")).toHaveFocus();
  expect(tab("Two")).toHaveAttribute("aria-selected", "true");
  expect(screen.getByRole("tabpanel")).toHaveTextContent("Panel two");
  await user.keyboard("{End}");
  expect(tab("Three")).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(tab("One")).toHaveFocus();
  await user.keyboard("{ArrowLeft}");
  expect(tab("Three")).toHaveAttribute("aria-selected", "true");
  await user.keyboard("{Home}");
  expect(tab("One")).toHaveFocus();
  expect(screen.getByRole("tabpanel")).toHaveAccessibleName("One");
}
add("root:Tabs", "arrows", () => tabsFlow(TabsScenario, "Sections"));
add("root:Tabs", "ends", () => tabsFlow(TabsScenario, "Sections"));
add("root:AreaBar", "arrows", () => tabsFlow(AreaTabsScenario, "Area"));
add("root:AreaBar", "ends", () => tabsFlow(AreaTabsScenario, "Area"));

add("root:Toolbar", "arrows", async () => {
  render(<ToolbarScenario />);
  const user = userEvent.setup();
  const find = screen.getByRole("button", { name: "Find" });
  focusOn(find);
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("button", { name: "Sort" })).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
  await user.keyboard("{ArrowRight}");
  expect(find).toHaveFocus();
  await user.keyboard("{ArrowLeft}");
  expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
});

add("root:Toolbar", "ends", async () => {
  render(<ToolbarScenario />);
  const user = userEvent.setup();
  focusOn(screen.getByRole("button", { name: "Sort" }));
  await user.keyboard("{End}");
  expect(screen.getByRole("button", { name: "Delete" })).toHaveFocus();
  await user.keyboard("{Home}");
  expect(screen.getByRole("button", { name: "Find" })).toHaveFocus();
});

/* Tables */

const header = (name: string) => screen.getByRole("columnheader", { name: new RegExp(name) });
const rowNames = () => screen.getAllByRole("row").slice(1);

add("root:DataTable", "sort", async () => {
  render(<TableScenario />);
  const user = userEvent.setup();
  expect(header("Size")).toHaveAttribute("aria-sort", "none");
  focusOn(within(header("Size")).getByRole("button"));
  await user.keyboard("{Enter}");
  expect(header("Size")).toHaveAttribute("aria-sort", "ascending");
  await user.keyboard(" ");
  expect(header("Size")).toHaveAttribute("aria-sort", "descending");
  expect(header("Name")).toHaveAttribute("aria-sort", "none");
});

add("root:DataTable", "rows", async () => {
  render(<TableScenario />);
  const user = userEvent.setup();
  expect(rowNames().filter((r) => r.tabIndex === 0)).toHaveLength(1);
  focusOn(rowNames()[0]);
  await user.keyboard("{ArrowDown}");
  expect(rowNames()[1]).toHaveFocus();
  await user.keyboard("{ArrowUp}{ArrowUp}");
  expect(rowNames()[0]).toHaveFocus();
});

add("root:DataTable", "row-ends", async () => {
  render(<TableScenario />);
  const user = userEvent.setup();
  focusOn(rowNames()[0]);
  await user.keyboard("{End}");
  expect(rowNames()[2]).toHaveFocus();
  await user.keyboard("{Home}");
  expect(rowNames()[0]).toHaveFocus();
});

add("root:DataTable", "row-activate", async () => {
  render(<TableScenario />);
  const user = userEvent.setup();
  focusOn(rowNames()[1]);
  await user.keyboard("{Enter}");
  expect(screen.getByTestId("opened")).toHaveTextContent("b");
  focusOn(rowNames()[2]);
  await user.keyboard(" ");
  expect(screen.getByTestId("opened")).toHaveTextContent("c");
});

/* Menus */

async function openMenu() {
  render(<MenuScenario />);
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Actions" });
  focusOn(trigger);
  await user.keyboard("{ArrowDown}");
  const menu = screen.getByRole("menu", { name: "Actions menu" });
  return {
    user,
    trigger,
    menu,
    item: (name: string) => within(menu).getByRole("menuitem", { name }),
  };
}

add("root:Menu", "arrows", async () => {
  const { user, item } = await openMenu();
  expect(item("Open")).toHaveFocus();
  await user.keyboard("{ArrowDown}");
  expect(item("Rename")).toHaveFocus();
  await user.keyboard("{ArrowDown}{ArrowDown}");
  expect(item("Open")).toHaveFocus();
  await user.keyboard("{ArrowUp}");
  expect(item("Delete")).toHaveFocus();
});

add("root:Menu", "ends", async () => {
  const { user, item } = await openMenu();
  await user.keyboard("{End}");
  expect(item("Delete")).toHaveFocus();
  await user.keyboard("{Home}");
  expect(item("Open")).toHaveFocus();
});

add("root:Menu", "activate", async () => {
  const { user, item } = await openMenu();
  await user.keyboard("{ArrowDown}");
  expect(item("Rename")).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(screen.getByTestId("picked")).toHaveTextContent("Rename");
  expect(screen.queryByRole("menu")).toBeNull();
});

add("root:Menu", "escape", async () => {
  const { user, trigger } = await openMenu();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).toBeNull();
  expect(trigger).toHaveFocus();
});

function menuButton() {
  render(<MenuButtonScenario />);
  const user = userEvent.setup();
  const trigger = screen.getByRole("button", { name: "Developer" });
  const item = (name: string) =>
    within(screen.getByRole("menu", { name: "Role" })).getByRole("menuitemradio", { name });
  return { user, trigger, item };
}

add("root:MenuButton", "open", async () => {
  const { user, trigger, item } = menuButton();
  expect(trigger).toHaveAttribute("aria-haspopup", "menu");
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  for (const keys of ["{Enter}", " ", "{ArrowDown}"]) {
    focusOn(trigger);
    await user.keyboard(keys);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(item("Developer")).toHaveFocus();
    await user.keyboard("{Escape}");
  }
});

add("root:MenuButton", "open-last", async () => {
  const { user, trigger, item } = menuButton();
  focusOn(trigger);
  await user.keyboard("{ArrowUp}");
  expect(item("Support")).toHaveFocus();
});

add("root:MenuButton", "pick", async () => {
  const { user, trigger, item } = menuButton();
  focusOn(trigger);
  await user.keyboard("{ArrowDown}");
  expect(item("Developer")).toHaveAttribute("aria-checked", "true");
  await user.keyboard("{ArrowDown}{Enter}");
  expect(screen.queryByRole("menu")).toBeNull();
  const picked = screen.getByRole("button", { name: "Lead" });
  expect(picked).toHaveFocus();
  expect(picked).toHaveAttribute("aria-expanded", "false");
  await user.keyboard("{ArrowDown}");
  expect(item("Lead")).toHaveAttribute("aria-checked", "true");
  expect(item("Developer")).toHaveAttribute("aria-checked", "false");
});

add("root:MenuButton", "escape", async () => {
  const { user, trigger } = menuButton();
  focusOn(trigger);
  await user.keyboard("{ArrowDown}{Escape}");
  expect(screen.queryByRole("menu")).toBeNull();
  expect(trigger).toHaveFocus();
});

add("root:MenuButton", "tab", async () => {
  const { user, trigger } = menuButton();
  focusOn(trigger);
  await user.keyboard("{ArrowDown}");
  await user.tab();
  expect(screen.queryByRole("menu")).toBeNull();
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(screen.getByRole("textbox", { name: "After" })).toHaveFocus();
});

add("root:HistoryMenu", "arrows", async () => {
  const entries = ["One", "Two", "Three"].map((label) => ({ key: label, label }));
  render(<R.HistoryMenu entries={entries} />);
  const user = userEvent.setup();
  const item = (name: string) => screen.getByRole("menuitem", { name: new RegExp(name) });
  focusOn(item("One"));
  await user.keyboard("{ArrowDown}");
  expect(item("Two")).toHaveFocus();
  await user.keyboard("{ArrowUp}{ArrowUp}");
  expect(item("Three")).toHaveFocus();
});

add("root:HistoryMenu", "escape", async () => {
  const onClose = jest.fn();
  render(<R.HistoryMenu entries={[{ key: "a", label: "One" }]} onClose={onClose} />);
  const user = userEvent.setup();
  focusOn(screen.getByRole("menuitem"));
  await user.keyboard("{Escape}");
  expect(onClose).toHaveBeenCalledTimes(1);
});

add("root:HistoryNav", "open", async () => {
  const onToggle = jest.fn();
  render(<R.HistoryNav canBack canForward history={{ open: false, onToggle, menu: null }} />);
  const user = userEvent.setup();
  focusOn(screen.getByRole("button", { name: text["primitives.history.label"] }));
  await user.keyboard("{ArrowDown}");
  await user.keyboard("{ArrowUp}");
  expect(onToggle).toHaveBeenCalledTimes(2);
});

/* Breadcrumbs */

const caret = () => screen.getByRole("button", { name: text["primitives.crumbs.showSiblings"] });

add("root:Breadcrumbs", "open-siblings", async () => {
  render(<BreadcrumbsScenario />);
  const user = userEvent.setup();
  focusOn(caret());
  await user.keyboard("{Enter}");
  expect(screen.getByRole("menu")).toBeInTheDocument();
  expect(screen.getByRole("searchbox", { name: text["primitives.crumbs.filter"] })).toHaveFocus();
});

add("root:Breadcrumbs", "filter", async () => {
  render(<BreadcrumbsScenario />);
  const user = userEvent.setup();
  focusOn(caret());
  await user.keyboard("{Enter}");
  await user.keyboard("zzz");
  expect(screen.getByRole("status")).toHaveTextContent(text["primitives.crumbs.noMatch"]);
});

add("root:Breadcrumbs", "escape", async () => {
  render(<BreadcrumbsScenario />);
  const user = userEvent.setup();
  focusOn(caret());
  await user.keyboard("{Enter}");
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).toBeNull();
  expect(caret()).toHaveFocus();
});

/* Dialogs and sheets */

type Modal = { Scenario: () => React.ReactElement; opener: string; name: string };
const MODALS: Record<string, Modal> = {
  "root:Dialog": { Scenario: DialogScenario, opener: "Open dialog", name: "Rename" },
  "root:Sheet": { Scenario: SheetScenario, opener: "Open sheet", name: "Details" },
  "root:MoreSheet": { Scenario: MoreSheetScenario, opener: "Open more", name: "More" },
};

for (const [key, { Scenario, opener, name }] of Object.entries(MODALS)) {
  const open = async () => {
    render(<Scenario />);
    const user = userEvent.setup();
    const button = screen.getByRole("button", { name: opener });
    focusOn(button);
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", { name });
    expect(dialog.contains(document.activeElement)).toBe(true);
    return { user, button, dialog };
  };
  add(key, "escape", async () => {
    const { user, button } = await open();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
  });
  add(key, "trap", async () => {
    const { user, dialog } = await open();
    const stops = tabbable(dialog);
    expect(stops.length).toBeGreaterThan(1);
    focusOn(stops[stops.length - 1]);
    await user.tab();
    expect(stops[0]).toHaveFocus();
    await user.tab({ shift: true });
    expect(stops[stops.length - 1]).toHaveFocus();
  });
}

add("root:MoreSheet", "choice", async () => {
  render(<MoreSheetScenario />);
  const user = userEvent.setup();
  focusOn(screen.getByRole("button", { name: "Open more" }));
  await user.keyboard("{Enter}");
  const group = await screen.findByRole("radiogroup", { name: "Role" });
  focusOn(radio(group, "Reader"));
  await user.keyboard("{ArrowRight}");
  expect(radio(group, "Editor")).toHaveFocus();
  expect(screen.getByTestId("role")).toHaveTextContent("editor");
});

/* Legacy modal panels */

function LegacyPanel({ Panel }: { Panel: typeof P.SheetControl }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open
      </button>
      <Panel open={open} label="Panel" onClose={() => setOpen(false)}>
        <button type="button">One</button>
        <button type="button">Two</button>
      </Panel>
    </div>
  );
}

for (const [key, Panel] of [
  ["primitives:Blind", P.Blind],
  ["primitives:BlindControl", P.BlindControl],
  ["primitives:Sheet", P.Sheet],
  ["primitives:SheetControl", P.SheetControl],
] as const) {
  add(key, "escape", async () => {
    render(<LegacyPanel Panel={Panel} />);
    const user = userEvent.setup();
    const opener = screen.getByRole("button", { name: "Open" });
    focusOn(opener);
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "Panel" })).toContainElement(
      document.activeElement as HTMLElement,
    );
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(opener).toHaveFocus();
  });
  add(key, "trap", async () => {
    render(<LegacyPanel Panel={Panel} />);
    const user = userEvent.setup();
    focusOn(screen.getByRole("button", { name: "Open" }));
    await user.keyboard("{Enter}");
    const close = screen.getByRole("button", { name: "Close" });
    expect(close).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "One" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("button", { name: "Two" })).toHaveFocus();
    await user.tab();
    expect(close).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("button", { name: "Two" })).toHaveFocus();
  });
}

/* Confirmation and toast */

add("root:ConfirmButton", "arm", async () => {
  const onConfirm = jest.fn(() => true);
  let now = 0;
  render(<R.ConfirmButton label="Delete board" onConfirm={onConfirm} now={() => now} />);
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard("{Enter}");
  expect(
    screen.getByRole("button", {
      name: "Confirm: Delete board",
    }),
  ).toBeInTheDocument();
  expect(onConfirm).not.toHaveBeenCalled();
  now = 1000;
  await user.keyboard("{Enter}");
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

add("root:ConfirmButton", "disarm", async () => {
  const onConfirm = jest.fn(() => true);
  render(<R.ConfirmButton label="Delete board" onConfirm={onConfirm} />);
  const user = userEvent.setup();
  await user.tab();
  await user.keyboard("{Enter}");
  await user.keyboard("{Escape}");
  expect(screen.getByRole("button", { name: "Delete board" })).toBeInTheDocument();
  expect(onConfirm).not.toHaveBeenCalled();
});

add("root:Toast", "undo", async () => {
  const on = jest.fn();
  render(fixtures(on)["root:Toast"].element);
  const user = userEvent.setup();
  await user.tab();
  expect(screen.getByRole("button", { name: text["primitives.toast.undo"] })).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(on).toHaveBeenCalledTimes(1);
});
