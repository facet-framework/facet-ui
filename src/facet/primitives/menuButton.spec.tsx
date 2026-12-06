import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useRef, useState } from "react";
import { MenuButton, type MenuGroup } from "..";

const roles: MenuGroup = {
  select: "single",
  items: ["Developer", "Lead"].map((label) => ({ key: label, label, checked: label === "Lead" })),
};

describe("MenuButton", () => {
  it("opens on a click without moving the focus and marks the open state", async () => {
    const user = userEvent.setup();
    render(<MenuButton groups={[roles]}>Lead</MenuButton>);
    const trigger = screen.getByRole("button", { name: "Lead" });
    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveFocus();
    // Without menuLabel the button names the menu; there is never an empty aria-label.
    const menu = screen.getByRole("menu", { name: "Lead" });
    expect(menu).toHaveAttribute("aria-labelledby", trigger.id);
    expect(menu).not.toHaveAttribute("aria-label");
    const radios = within(menu).getAllByRole("menuitemradio");
    expect(radios.map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true"]);
    await user.click(trigger);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("closes on a press outside and leaves the focus where it lands", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <MenuButton groups={[roles]} menuLabel="Role">
          Lead
        </MenuButton>
        <button type="button">Elsewhere</button>
      </div>,
    );
    await user.click(screen.getByRole("button", { name: "Lead" }));
    expect(screen.getByRole("menu", { name: "Role" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
  });

  it("calls the item's onSelect and reports every open and close when it is controlled", async () => {
    const user = userEvent.setup();
    const onSelect = jest.fn();
    const changes: boolean[] = [];
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <MenuButton
          open={open}
          onOpenChange={(next) => {
            changes.push(next);
            setOpen(next);
          }}
          groups={[{ items: [{ key: "copy", label: "Copy link", onSelect }] }]}
        >
          Actions
        </MenuButton>
      );
    }
    render(<Controlled />);
    await user.click(screen.getByRole("button", { name: "Actions" }));
    await user.click(screen.getByRole("menuitem", { name: "Copy link" }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(changes).toEqual([true, false]);
    expect(screen.getByRole("button", { name: "Actions" })).toHaveFocus();
  });

  it("keeps a plain group as actions and lines the menu up with the chosen edge", async () => {
    const user = userEvent.setup();
    render(
      <MenuButton align="end" groups={[{ items: [{ key: "open", label: "Open" }] }]}>
        Actions
      </MenuButton>,
    );
    await user.click(screen.getByRole("button", { name: "Actions" }));
    const item = screen.getByRole("menuitem", { name: "Open" });
    expect(item).not.toHaveAttribute("aria-checked");
    expect(screen.getByRole("menu").closest(".t-menubtn")).toHaveAttribute("data-align", "end");
  });

  function Page({ group = roles }: { group?: MenuGroup }) {
    const [picked, setPicked] = useState("nothing");
    return (
      <div>
        <button type="button">Before</button>
        <MenuButton
          menuLabel="Role"
          groups={[
            {
              ...group,
              items: group.items.map((it) => ({ ...it, onSelect: () => setPicked(it.key) })),
            },
          ]}
        >
          Lead
        </MenuButton>
        <input aria-label="After" />
        <output data-testid="picked">{picked}</output>
      </div>
    );
  }
  const trigger = () => screen.getByRole("button", { name: "Lead" });

  it("closes on Escape after a pointer opened it and keeps the focus on the button", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(trigger());
    expect(trigger()).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveFocus();
  });

  it("closes on Tab after a pointer opened it and moves on to the control after the button", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(trigger());
    await user.tab();
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("textbox", { name: "After" })).toHaveFocus();
  });

  it("closes on Shift+Tab after a pointer opened it and lets the focus move back", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(trigger());
    await user.tab({ shift: true });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("button", { name: "Before" })).toHaveFocus();
  });

  it("goes back to the button on Shift+Tab from an item", async () => {
    const user = userEvent.setup();
    render(<Page />);
    trigger().focus();
    await user.keyboard("{ArrowDown}");
    expect(screen.getByRole("menuitemradio", { name: "Developer" })).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it("keeps the menu open while an item is pressed, even when the button blurs to nowhere", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(trigger());
    const lead = screen.getByRole("menuitemradio", { name: "Lead" });
    fireEvent.pointerDown(lead);
    // WebKit and Firefox on macOS blur the button without a related target on this press.
    fireEvent.blur(trigger(), { relatedTarget: null });
    expect(screen.getByRole("menu", { name: "Role" })).toBeInTheDocument();
    fireEvent.pointerUp(lead);
    fireEvent.click(lead);
    expect(screen.getByTestId("picked")).toHaveTextContent("Lead");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it("closes when the focus leaves to nowhere without a press inside", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(trigger());
    fireEvent.blur(trigger(), { relatedTarget: null });
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("keeps a multiple choice open on a pick, so several items can be ticked in a row", async () => {
    const user = userEvent.setup();
    render(<Page group={{ ...roles, select: "multiple" }} />);
    await user.click(trigger());
    const developer = screen.getByRole("menuitemcheckbox", { name: "Developer" });
    await user.click(developer);
    expect(screen.getByTestId("picked")).toHaveTextContent("Developer");
    expect(screen.getByRole("menu", { name: "Role" })).toBeInTheDocument();
    await user.click(screen.getByRole("menuitemcheckbox", { name: "Lead" }));
    expect(screen.getByTestId("picked")).toHaveTextContent("Lead");
    expect(screen.getByRole("menu", { name: "Role" })).toBeInTheDocument();
  });

  it("removes its document listeners when the menu closes and when it unmounts", async () => {
    const user = userEvent.setup();
    const added: EventListenerOrEventListenerObject[] = [];
    const removed: EventListenerOrEventListenerObject[] = [];
    const add = jest.spyOn(document, "addEventListener");
    const remove = jest.spyOn(document, "removeEventListener");
    add.mockImplementation(function (this: Document, type, listener, options) {
      if (type.startsWith("pointer") && listener) added.push(listener);
      return EventTarget.prototype.addEventListener.call(this, type, listener, options);
    });
    remove.mockImplementation(function (this: Document, type, listener, options) {
      if (type.startsWith("pointer") && listener) removed.push(listener);
      return EventTarget.prototype.removeEventListener.call(this, type, listener, options);
    });
    const onOpenChange = jest.fn();
    try {
      const { unmount } = render(
        <div>
          <MenuButton groups={[roles]} onOpenChange={onOpenChange}>
            Lead
          </MenuButton>
          <button type="button">Elsewhere</button>
        </div>,
      );
      await user.click(trigger());
      expect(added.length).toBeGreaterThan(0);
      await user.keyboard("{Escape}");
      expect(removed).toEqual(expect.arrayContaining(added));
      // Closed, a press outside reports nothing.
      await user.click(screen.getByRole("button", { name: "Elsewhere" }));
      expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
      await user.click(trigger());
      unmount();
      expect(removed).toEqual(expect.arrayContaining(added));
    } finally {
      add.mockRestore();
      remove.mockRestore();
    }
  });

  function Reported() {
    const [open, setOpen] = useState(false);
    const [log, setLog] = useState<boolean[]>([]);
    return (
      <div>
        <button type="button">Before</button>
        <MenuButton
          open={open}
          onOpenChange={(next) => {
            setLog((l) => [...l, next]);
            setOpen(next);
          }}
          groups={[roles]}
        >
          Lead
        </MenuButton>
        <input aria-label="After" />
        <output data-testid="log">{log.join(",")}</output>
      </div>
    );
  }

  it.each([
    ["Tab", false, "After"],
    ["Shift+Tab", true, "Before"],
  ])("reports one close on %s after a click open", async (_name, shift, lands) => {
    const user = userEvent.setup();
    render(<Reported />);
    await user.click(trigger());
    await user.tab({ shift });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByTestId("log")).toHaveTextContent(/^true,false$/);
    expect(document.activeElement).toHaveAccessibleName(lands);
  });

  it("reports one close on Tab from an item", async () => {
    const user = userEvent.setup();
    render(<Reported />);
    trigger().focus();
    await user.keyboard("{ArrowDown}");
    await user.tab();
    expect(screen.getByTestId("log")).toHaveTextContent(/^true,false$/);
    expect(screen.getByRole("textbox", { name: "After" })).toHaveFocus();
  });

  it("forgets a press that was under way when the menu closed", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(trigger());
    const lead = screen.getByRole("menuitemradio", { name: "Lead" });
    // A press starts on an item and the menu closes before it is released.
    fireEvent.pointerDown(lead);
    fireEvent.keyDown(lead, { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    // Opened again from the keyboard, a blur to nowhere closes it: no press is under way.
    trigger().focus();
    await user.keyboard("{Enter}");
    const item = screen.getByRole("menuitemradio", { name: "Developer" });
    expect(item).toHaveFocus();
    fireEvent.blur(item, { relatedTarget: null });
    expect(screen.queryByRole("menu")).toBeNull();
  });

  /** A consumer that keeps the menu open on the first request to close it. */
  function Stubborn() {
    const [open, setOpen] = useState(false);
    const [log, setLog] = useState<boolean[]>([]);
    const refused = useRef(false);
    return (
      <div>
        <MenuButton
          open={open}
          onOpenChange={(next) => {
            setLog((l) => [...l, next]);
            if (!next && !refused.current) {
              refused.current = true;
              return;
            }
            setOpen(next);
          }}
          groups={[roles]}
        >
          Lead
        </MenuButton>
        <button type="button">Elsewhere</button>
        <output data-testid="log">{log.join(",")}</output>
      </div>
    );
  }

  it("asks again on Escape after a consumer kept the menu open", async () => {
    const user = userEvent.setup();
    render(<Stubborn />);
    await user.click(trigger());
    await user.keyboard("{Escape}");
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getByTestId("log")).toHaveTextContent(/^true,false$/);
    await user.keyboard("{Escape}");
    expect(screen.getByTestId("log")).toHaveTextContent(/^true,false,false$/);
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("asks again on a press outside after a consumer kept the menu open", async () => {
    const user = userEvent.setup();
    render(<Stubborn />);
    await user.click(trigger());
    const elsewhere = screen.getByRole("button", { name: "Elsewhere" });
    fireEvent.pointerDown(elsewhere);
    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(screen.getByTestId("log")).toHaveTextContent(/^true,false$/);
    fireEvent.pointerDown(elsewhere);
    expect(screen.getByTestId("log")).toHaveTextContent(/^true,false,false$/);
    expect(screen.queryByRole("menu")).toBeNull();
  });
});
