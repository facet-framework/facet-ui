import { useState } from "react";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppBar, matchesShortcut } from "./Shell";
import { MoreSheet } from "./chrome";
import { ModeSwitch, type ColorMode } from "./mode";
import { SettingRow, SettingsGroup, SettingsNav, type SettingsNavItem } from "./settings";
import { AppFrame } from "./templates";
import { Switch } from "../primitives/controls";
import { renderInGerman } from "../i18n/testing";
import { de } from "../i18n";

const key = (init: KeyboardEventInit) => new KeyboardEvent("keydown", init);

describe("AppBar's optional parts", () => {
  it("draws none of them unless asked", () => {
    render(<AppBar brand="Atlas" title="core" />);
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByRole("button", { name: "Settings" })).toBeNull();
    expect(screen.queryByRole("button", { name: /search|go to/i })).toBeNull();
  });

  it("puts the actions, the mode switch and the settings in that order at the end", () => {
    render(
      <AppBar
        brand="Atlas"
        title="core"
        meta="develop · e15dfc71"
        actions={<button type="button">Developer</button>}
        modeSwitch={{ mode: "dark" }}
        settings={{ onOpen: () => {} }}
      />,
    );
    const banner = screen.getByRole("banner");
    expect(within(banner).getByText("develop · e15dfc71")).toBeInTheDocument();
    const names = Array.from(banner.querySelectorAll("button")).map(
      (el) => el.getAttribute("aria-label") ?? el.textContent,
    );
    expect(names).toEqual(["Developer", "Dark mode", "Settings"]);
  });

  it("names a fresh settings page in the settings button's description, not its name", () => {
    render(<AppBar brand="Atlas" settings={{ onOpen: () => {}, fresh: true }} />);
    const button = screen.getByRole("button", { name: "Settings" });
    expect(button).toHaveAccessibleDescription("a settings page is new");
  });

  it("opens the settings on a press", async () => {
    const open = jest.fn();
    render(<AppBar brand="Atlas" settings={{ onOpen: open, label: "Preferences" }} />);
    await userEvent.click(screen.getByRole("button", { name: "Preferences" }));
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("leaves the actions, the mode switch and the settings out of the compact bar", () => {
    render(
      <AppBar
        compact
        brand="Atlas"
        onMenu={() => {}}
        actions={<button type="button">Developer</button>}
        modeSwitch={{ mode: "dark" }}
        settings={{ onOpen: () => {} }}
      />,
    );
    expect(screen.queryByRole("switch")).toBeNull();
    expect(screen.queryByRole("button", { name: "Settings" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Developer" })).toBeNull();
    expect(screen.getByRole("button", { name: "Menu" })).toBeInTheDocument();
  });

  it("opens the command field on its shortcut, and announces the shortcut on both forms", async () => {
    const open = jest.fn();
    const command = {
      label: "Search",
      onOpen: open,
      keys: ["Ctrl", "K"],
      shortcut: "Control+K Meta+K",
    };
    const { rerender } = render(<AppBar brand="Atlas" command={command} />);
    expect(screen.getByRole("button", { name: /Search/ })).toHaveAttribute(
      "aria-keyshortcuts",
      "Control+K Meta+K",
    );
    await userEvent.keyboard("{Meta>}k{/Meta}");
    await userEvent.keyboard("{Control>}{Shift>}k{/Shift}{/Control}");
    await userEvent.keyboard("k");
    expect(open).toHaveBeenCalledTimes(1);
    rerender(<AppBar brand="Atlas" compact command={command} />);
    expect(screen.getByRole("button", { name: "Search" })).toHaveAttribute(
      "aria-keyshortcuts",
      "Control+K Meta+K",
    );
  });

  it("binds no key without a shortcut, and stops listening once it is removed", async () => {
    const open = jest.fn();
    const { rerender, unmount } = render(
      <AppBar brand="Atlas" command={{ label: "Search", onOpen: open }} />,
    );
    await userEvent.keyboard("{Control>}k{/Control}");
    expect(open).not.toHaveBeenCalled();
    rerender(
      <AppBar brand="Atlas" command={{ label: "Search", onOpen: open, shortcut: "Control+K" }} />,
    );
    unmount();
    act(() => {
      document.dispatchEvent(key({ key: "k", ctrlKey: true }));
    });
    expect(open).not.toHaveBeenCalled();
  });

  it("leaves a shortcut another handler already took", () => {
    const open = jest.fn();
    render(
      <AppBar brand="Atlas" command={{ label: "Search", onOpen: open, shortcut: "Control+K" }} />,
    );
    const event = key({ key: "k", ctrlKey: true, cancelable: true });
    event.preventDefault();
    act(() => {
      document.dispatchEvent(event);
    });
    expect(open).not.toHaveBeenCalled();
  });
});

describe("AppBar's shortcut leaves keys that belong elsewhere", () => {
  const press = (target: EventTarget, init: KeyboardEventInit) => {
    const event = key({ bubbles: true, cancelable: true, ...init });
    act(() => {
      target.dispatchEvent(event);
    });
    return event;
  };

  it("ignores a key that composes text in an input method", () => {
    const open = jest.fn();
    render(<AppBar brand="Atlas" command={{ label: "Search", onOpen: open, shortcut: "/" }} />);
    press(document.body, { key: "/", isComposing: true });
    press(document.body, { key: "/", keyCode: 229 });
    expect(open).not.toHaveBeenCalled();
    press(document.body, { key: "/" });
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("lets a text field keep a shortcut without Control, Meta or Alt, but not Control+K", () => {
    const open = jest.fn();
    render(
      <>
        <AppBar
          brand="Atlas"
          command={{ label: "Search", onOpen: open, shortcut: "/ Control+K" }}
        />
        <input aria-label="Name" />
        <textarea aria-label="Note" />
        <select aria-label="Pick">
          <option>One</option>
        </select>
        <div contentEditable aria-label="Text" role="textbox" />
      </>,
    );
    for (const name of ["Name", "Note", "Pick", "Text"]) {
      const field = screen.getByLabelText(name);
      expect(press(field, { key: "/" }).defaultPrevented).toBe(false);
    }
    expect(open).not.toHaveBeenCalled();
    expect(press(screen.getByLabelText("Name"), { key: "k", ctrlKey: true }).defaultPrevented).toBe(
      true,
    );
    expect(open).toHaveBeenCalledTimes(1);
  });

  it("does nothing while a modal is open or the target is inert", () => {
    const open = jest.fn();
    const { rerender } = render(
      <>
        <AppBar brand="Atlas" command={{ label: "Search", onOpen: open, shortcut: "Control+K" }} />
        <div inert>
          <button type="button">Behind</button>
        </div>
      </>,
    );
    press(screen.getByText("Behind"), { key: "k", ctrlKey: true });
    expect(open).not.toHaveBeenCalled();
    rerender(
      <>
        <AppBar brand="Atlas" command={{ label: "Search", onOpen: open, shortcut: "Control+K" }} />
        <div role="dialog" aria-modal="true" aria-label="Confirm">
          <button type="button">Keep</button>
        </div>
      </>,
    );
    press(screen.getByText("Keep"), { key: "k", ctrlKey: true });
    press(document.body, { key: "k", ctrlKey: true });
    expect(open).not.toHaveBeenCalled();
  });
});

describe("matchesShortcut", () => {
  it("matches the key and exactly the modifiers of one alternative", () => {
    expect(matchesShortcut(key({ key: "K", ctrlKey: true }), "Control+K")).toBe(true);
    expect(matchesShortcut(key({ key: "k", metaKey: true }), "Control+K Meta+K")).toBe(true);
    expect(matchesShortcut(key({ key: "k", ctrlKey: true, altKey: true }), "Control+K")).toBe(
      false,
    );
    expect(matchesShortcut(key({ key: "/" }), "/")).toBe(true);
    expect(matchesShortcut(key({ key: "k" }), "")).toBe(false);
  });
});

describe("ModeSwitch", () => {
  it("is a switch named Dark mode that is on in dark mode and keeps its name", async () => {
    function Controlled() {
      const [mode, setMode] = useState<ColorMode>("dark");
      return <ModeSwitch mode={mode} onModeChange={setMode} />;
    }
    render(<Controlled />);
    const toggle = screen.getByRole("switch", { name: "Dark mode" });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    await userEvent.click(toggle);
    expect(screen.getByRole("switch", { name: "Dark mode" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });

  it("switches on its own without a controlled mode and reports the next mode", async () => {
    const change = jest.fn();
    render(<ModeSwitch defaultMode="light" onModeChange={change} />);
    const toggle = screen.getByRole("switch");
    expect(toggle).toHaveAttribute("aria-checked", "false");
    toggle.focus();
    await userEvent.keyboard(" ");
    expect(change).toHaveBeenCalledWith("dark");
    expect(toggle).toHaveAttribute("aria-checked", "true");
  });

  it("shows its name beside the icon with showLabel, and speaks German", () => {
    renderInGerman(<ModeSwitch showLabel defaultMode="dark" />);
    expect(screen.getByRole("switch", { name: de["primitives.mode.dark"] })).toHaveTextContent(
      de["primitives.mode.dark"],
    );
  });
});

describe("MoreSheet's foot", () => {
  it("carries the mode switch with its name and the settings with their dot", async () => {
    const open = jest.fn();
    render(
      <MoreSheet
        open
        items={[]}
        modeSwitch={{ mode: "light" }}
        settings={{ onOpen: open, fresh: true }}
        footer={<span>Version 1</span>}
      />,
    );
    const sheet = screen.getByRole("dialog");
    expect(within(sheet).getByRole("switch", { name: "Dark mode" })).toHaveAttribute(
      "aria-checked",
      "false",
    );
    await userEvent.click(within(sheet).getByRole("button", { name: /Settings/ }));
    expect(open).toHaveBeenCalled();
    expect(within(sheet).getByText("Version 1")).toBeInTheDocument();
  });
});

describe("AppFrame on a phone", () => {
  const nav = ["a", "b", "c", "d", "e", "f"].map((k, i) => ({
    key: k,
    label: `Area ${k}`,
    icon: "home" as const,
    current: i === 5,
  }));

  it("shows four areas and More, and More opens every area with the bar's controls", async () => {
    const pick = jest.fn();
    render(
      <AppFrame
        mobile
        nav={nav}
        onNav={pick}
        bar={{ modeSwitch: { mode: "dark" }, settings: { onOpen: () => {} } }}
      >
        Page
      </AppFrame>,
    );
    const tabs = within(screen.getByRole("navigation"));
    expect(tabs.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Area a",
      "Area b",
      "Area c",
      "Area d",
      "More",
    ]);
    // More opens a sheet: it is never the current page, it says whether its sheet is open.
    const more = tabs.getByRole("button", { name: "More" });
    expect(more).not.toHaveAttribute("aria-current");
    expect(more).toHaveAttribute("aria-haspopup", "dialog");
    expect(more).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    const sheet = screen.getByRole("dialog");
    expect(within(sheet).getByRole("switch", { name: "Dark mode" })).toBeInTheDocument();
    await userEvent.click(within(sheet).getByRole("button", { name: "Area f" }));
    expect(pick).toHaveBeenCalledWith("f");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens the same sheet from the compact bar's menu button", async () => {
    render(
      <AppFrame mobile nav={nav}>
        Page
      </AppFrame>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("leaves the menu button to the app when the bar brings its own", async () => {
    const menu = jest.fn();
    render(
      <AppFrame mobile nav={nav} bar={{ onMenu: menu }}>
        Page
      </AppFrame>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Menu" }));
    expect(menu).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "More" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("keeps up to five areas as tabs without More when nothing else needs the sheet", () => {
    render(
      <AppFrame mobile nav={nav.slice(0, 5)}>
        Page
      </AppFrame>,
    );
    expect(screen.queryByRole("button", { name: "More" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Menu" })).toBeNull();
  });
});

const sections: SettingsNavItem[] = [
  {
    key: "appearance",
    label: "Appearance",
    sub: "Palette, mode",
    icon: "theme",
    keywords: ["dark"],
  },
  { key: "language", label: "Language", sub: "Interface, dates", icon: "globe" },
  {
    key: "decisions",
    label: "Decisions",
    icon: "plug",
    group: "Plugins",
    fresh: true,
    badge: { label: "Signed out", tone: "warn" },
  },
];

describe("SettingsNav", () => {
  it("is a navigation landmark with the open section current and groups under headings", async () => {
    const pick = jest.fn();
    render(<SettingsNav items={sections} current="language" onPick={pick} />);
    const nav = screen.getByRole("navigation", { name: "Settings" });
    expect(within(nav).getByRole("button", { name: /Language/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(nav).getByRole("list", { name: "Plugins" })).toBeInTheDocument();
    const fresh = within(nav).getByRole("button", { name: /Decisions/ });
    expect(fresh).toHaveTextContent("Signed out");
    expect(fresh).toHaveTextContent("new");
    await userEvent.click(within(nav).getByRole("button", { name: /Appearance/ }));
    expect(pick).toHaveBeenCalledWith("appearance");
  });

  it("filters by label, line and keywords, and says when nothing matches", async () => {
    render(<SettingsNav items={sections} search />);
    const field = screen.getByRole("searchbox", { name: "Find a setting" });
    await userEvent.type(field, "dark");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("button", { name: /Appearance/ })).toBeInTheDocument();
    await userEvent.clear(field);
    await userEvent.type(field, "fonts");
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.getByRole("status")).toHaveTextContent("No setting matches “fonts”");
    await userEvent.click(screen.getByRole("button", { name: "Clear the search" }));
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("puts the focus back into the search box when the search is cleared", async () => {
    render(<SettingsNav items={sections} search />);
    const field = screen.getByRole("searchbox", { name: "Find a setting" });
    await userEvent.type(field, "fonts");
    await userEvent.click(screen.getByRole("button", { name: "Clear the search" }));
    expect(field).toHaveValue("");
    expect(field).toHaveFocus();
  });

  it("keeps one empty status region from the start and fills it when nothing matches", async () => {
    render(<SettingsNav items={sections} search />);
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();
    await userEvent.type(screen.getByRole("searchbox"), "fonts");
    expect(screen.getAllByRole("status")).toEqual([status]);
    expect(status).toHaveTextContent("No setting matches “fonts”");
  });

  it("holds a controlled query", async () => {
    const change = jest.fn();
    render(<SettingsNav items={sections} search={{ query: "lang", onQueryChange: change }} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    await userEvent.type(screen.getByRole("searchbox"), "u");
    expect(change).toHaveBeenLastCalledWith("langu");
  });
});

describe("SettingsGroup and SettingRow", () => {
  it("names the group by its heading and the control by the row's label and description", () => {
    render(
      <SettingsGroup title="History">
        <SettingRow
          label="Keep sessions"
          description="Off: sessions end with the tab."
          control={(ids) => <Switch label="Ignored second name" {...ids} />}
        />
      </SettingsGroup>,
    );
    const group = screen.getByRole("group", { name: "History" });
    const toggle = within(group).getByRole("switch", { name: "Keep sessions" });
    expect(toggle).toHaveAccessibleDescription("Off: sessions end with the tab.");
  });

  it("renders a plain control as given, and a stacked row", () => {
    const { container } = render(
      <SettingRow label="Name" stacked control={<input aria-label="Name" />} />,
    );
    expect(screen.getByRole("textbox", { name: "Name" })).toBeInTheDocument();
    expect(container.firstChild).toHaveClass("t-setting-row--stacked");
  });

  it("announces why a change was not saved, in a region that is there from the start", () => {
    const { rerender } = render(
      <SettingRow label="Restore" control={(ids) => <Switch label="Restore" {...ids} />} />,
    );
    const alert = screen.getByRole("alert");
    expect(alert).toBeEmptyDOMElement();
    rerender(
      <SettingRow
        label="Restore"
        error="Not saved: no storage."
        control={(ids) => <Switch label="Restore" {...ids} />}
      />,
    );
    expect(screen.getByRole("alert")).toBe(alert);
    expect(alert).toHaveTextContent("Not saved: no storage.");
    expect(screen.getByRole("switch", { name: "Restore" })).toHaveAccessibleDescription(
      "Not saved: no storage.",
    );
  });

  it("heads the destructive settings group in the bad tone", () => {
    render(
      <SettingsGroup title="Destructive settings" tone="bad">
        <SettingRow label="Clear all" control={<button type="button">Clear</button>} />
      </SettingsGroup>,
    );
    const group = screen.getByRole("group", { name: "Destructive settings" });
    expect(group).toHaveAttribute("data-tone", "bad");
    expect(within(group).getByText("Destructive settings")).toHaveClass("t-bad");
  });
});
