/**
 * The document's tooltip. The placement is arithmetic, because jsdom computes
 * no layout; the layer is driven through real controls, so the cases prove the
 * tooltip arrives — for an ordinary `title` and for the keyboard.
 */
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IconButton } from "./controls";
import { placeTooltip, tooltipDelay, TooltipLayer } from "./tooltip";

describe("placeTooltip", () => {
  const tip = { width: 100, height: 30 };

  it("centres the tooltip above the control, with the arrow at its centre", () => {
    const at = placeTooltip({ left: 200, top: 300, width: 40, height: 20 }, tip, { width: 1000 });
    expect(at).toEqual({ left: 170, top: 262, pos: "top", arrow: 50 });
  });

  it("flips below when there is no room above", () => {
    const at = placeTooltip({ left: 200, top: 10, width: 40, height: 20 }, tip, { width: 1000 });
    expect(at.pos).toBe("bottom");
    expect(at.top).toBe(38);
  });

  it("stays a margin inside the window at both edges", () => {
    const left = placeTooltip({ left: 0, top: 300, width: 20, height: 20 }, tip, { width: 1000 });
    const right = placeTooltip({ left: 985, top: 300, width: 15, height: 20 }, tip, {
      width: 1000,
    });
    expect(left.left).toBe(6);
    expect(right.left + tip.width).toBe(994);
  });

  it("keeps the arrow on the control when the tooltip was pushed aside, never on its corner", () => {
    const pushed = placeTooltip({ left: 20, top: 300, width: 20, height: 20 }, tip, {
      width: 1000,
    });
    // The control's centre is at 30; the box starts at 6, so the arrow sits at 24.
    expect(pushed.arrow).toBe(24);
    const corner = placeTooltip({ left: 0, top: 300, width: 4, height: 20 }, tip, { width: 1000 });
    expect(corner.arrow).toBe(10);
  });

  it("starts at the window's edge when the tooltip is wider than the window", () => {
    const at = placeTooltip(
      { left: 300, top: 300, width: 20, height: 20 },
      { width: 500, height: 30 },
      {
        width: 400,
      },
    );
    expect(at.left).toBe(6);
  });

  it("waits for a mouse and not for the keyboard", () => {
    expect(tooltipDelay(true)).toBe(0);
    expect(tooltipDelay(false)).toBe(350);
  });
});

describe("TooltipLayer", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => {
    act(() => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  });

  const tip = () => document.querySelector<HTMLElement>('[role="tooltip"]');

  function setup() {
    render(
      <div>
        <TooltipLayer />
        <button type="button" title="Reads the repository again">
          Reload
        </button>
        <IconButton icon="settings" label="Settings" />
        <button type="button">Without explanation</button>
      </div>,
    );
    return {
      explained: screen.getByRole("button", { name: "Reload" }),
      icon: screen.getByRole("button", { name: "Settings" }),
      bare: screen.getByRole("button", { name: "Without explanation" }),
    };
  }

  function after(ms: number) {
    act(() => {
      jest.advanceTimersByTime(ms);
    });
  }

  it("shows nothing until something is hovered", () => {
    setup();
    expect(tip()).toBeNull();
  });

  it("shows a plain title after the delay, hidden from sight and screen reader while measured", () => {
    const { explained } = setup();
    fireEvent.mouseOver(explained);
    after(349);
    expect(tip()).toHaveAttribute("data-ready", "no");
    expect(tip()).toHaveAttribute("aria-hidden", "true");
    expect(tip()).not.toBeVisible();
    after(1);
    expect(tip()).toHaveTextContent("Reads the repository again");
    expect(tip()).toHaveAttribute("data-ready", "yes");
    expect(tip()).not.toHaveAttribute("aria-hidden");
    expect(tip()).toBeVisible();
  });

  it("takes the title away while hovered so the browser does not show its own beside it", () => {
    const { explained } = setup();
    fireEvent.mouseOver(explained);
    expect(explained).not.toHaveAttribute("title");
    after(400);
    fireEvent.mouseOut(explained, { relatedTarget: document.body });
    expect(explained).toHaveAttribute("title", "Reads the repository again");
    expect(explained).not.toHaveAttribute("data-tip");
  });

  it("keeps the title away after Escape while the pointer still rests on the control", () => {
    const { explained } = setup();
    fireEvent.mouseOver(explained);
    after(400);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(tip()).toBeNull();
    expect(explained).not.toHaveAttribute("title");
    fireEvent.mouseOut(explained, { relatedTarget: document.body });
    expect(explained).toHaveAttribute("title", "Reads the repository again");
  });

  it("shows no text once the app has removed the title", () => {
    function Control({ hint }: { hint?: string }) {
      return (
        <div>
          <TooltipLayer />
          <button type="button" title={hint}>
            Reload
          </button>
        </div>
      );
    }
    const { rerender } = render(<Control hint="Old hint" />);
    const button = screen.getByRole("button", { name: "Reload" });
    fireEvent.mouseOver(button);
    after(400);
    expect(tip()).toHaveTextContent("Old hint");
    fireEvent.mouseOut(button, { relatedTarget: document.body });
    rerender(<Control />);
    fireEvent.mouseOver(button);
    after(400);
    expect(tip()).toBeNull();
    expect(button).not.toHaveAttribute("title");
  });

  it("shows the new text once the app has changed the title", () => {
    function Control({ hint }: { hint: string }) {
      return (
        <div>
          <TooltipLayer />
          <button type="button" title={hint}>
            Reload
          </button>
        </div>
      );
    }
    const { rerender } = render(<Control hint="Old hint" />);
    const button = screen.getByRole("button", { name: "Reload" });
    fireEvent.mouseOver(button);
    after(400);
    // Changed while hovered: the new title is the app's and is not overwritten on leaving.
    rerender(<Control hint="New hint" />);
    fireEvent.mouseOut(button, { relatedTarget: document.body });
    expect(button).toHaveAttribute("title", "New hint");
    fireEvent.mouseOver(button);
    after(400);
    expect(tip()).toHaveTextContent("New hint");
  });

  it("still reaches a titled control nested inside the hovered one", () => {
    render(
      <div>
        <TooltipLayer />
        <div title="Outer">
          <button type="button" title="Inner">
            Inner control
          </button>
        </div>
      </div>,
    );
    const outer = screen.getByTitle("Outer");
    const inner = screen.getByRole("button", { name: "Inner control" });
    fireEvent.mouseOver(outer);
    after(400);
    expect(tip()).toHaveTextContent("Outer");
    fireEvent.mouseOut(outer, { relatedTarget: inner });
    fireEvent.mouseOver(inner);
    after(400);
    expect(tip()).toHaveTextContent("Inner");
    // The pointer is still inside the outer one: the browser would show its title otherwise.
    expect(outer).not.toHaveAttribute("title");
    fireEvent.mouseOut(inner, { relatedTarget: document.body });
    expect(outer).toHaveAttribute("title", "Outer");
    expect(inner).toHaveAttribute("title", "Inner");
  });

  it("gives a title taken by the keyboard back when the focus moves on", async () => {
    jest.useRealTimers();
    const { icon } = setup();
    await userEvent.tab();
    await userEvent.tab();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Settings");
    expect(icon).not.toHaveAttribute("title");
    await userEvent.tab();
    expect(icon).toHaveAttribute("title", "Settings");
  });

  it("says nothing about a control with nothing to say", () => {
    const { bare } = setup();
    fireEvent.mouseOver(bare);
    after(400);
    expect(tip()).toBeNull();
  });

  it("appears at once when the keyboard arrives, on an IconButton too", async () => {
    jest.useRealTimers();
    const { icon } = setup();
    // Tab to the second button: the IconButton, whose only text is its label.
    await userEvent.tab();
    await userEvent.tab();
    expect(icon).toHaveFocus();
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Settings");
    expect(tip()).toHaveAttribute("data-ready", "yes");
  });

  it("describes its control through aria-describedby, unless it only repeats the name", () => {
    const { explained, icon } = setup();
    fireEvent.mouseOver(explained);
    after(400);
    expect(explained).toHaveAccessibleDescription("Reads the repository again");
    expect(tip()!.id).toBe(explained.getAttribute("aria-describedby"));
    fireEvent.mouseOut(explained, { relatedTarget: document.body });
    fireEvent.mouseOver(icon);
    after(400);
    expect(tip()).toHaveTextContent("Settings");
    // The label is the name already; pointing at the same words again would read them twice.
    expect(icon).not.toHaveAttribute("aria-describedby");
  });

  describe("placement after render", () => {
    const sizes = { width: 120, height: 28 };
    let anchorBox = { left: 1000, top: 40, width: 24, height: 24 };
    beforeEach(() => {
      jest.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(function (
        this: HTMLElement,
      ) {
        return this.getAttribute("role") === "tooltip" ? sizes.width : 0;
      });
      jest.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (
        this: HTMLElement,
      ) {
        return this.getAttribute("role") === "tooltip" ? sizes.height : 0;
      });
      jest.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
        this: HTMLElement,
      ) {
        const box =
          this.tagName === "BUTTON" ? anchorBox : { left: 0, top: 0, width: 0, height: 0 };
        return { ...box, right: box.left + box.width, bottom: box.top + box.height } as DOMRect;
      });
      anchorBox = { left: 1000, top: 40, width: 24, height: 24 };
    });
    afterEach(() => jest.restoreAllMocks());

    it("measures the rendered tooltip for the keyboard's zero delay, not a size of nothing", () => {
      const { explained } = setup();
      act(() => {
        explained.focus();
      });
      fireEvent.focusIn(explained);
      after(0);
      // A 120 px tooltip at the 1024 px window's right edge: 1024 - 120 - 6.
      expect(tip()).toHaveAttribute("data-ready", "yes");
      expect(tip()!.style.left).toBe(`${window.innerWidth - sizes.width - 6}px`);
      expect(tip()).toHaveAttribute("data-pos", "bottom");
    });

    it("is placed again when its control has moved at the end of an animation", () => {
      const { explained } = setup();
      fireEvent.mouseOver(explained);
      after(400);
      expect(tip()!.style.left).toBe(`${window.innerWidth - sizes.width - 6}px`);
      // A sheet slides in: the control ends 400 px further left and lower.
      anchorBox = { left: 600, top: 300, width: 24, height: 24 };
      act(() => {
        document.body.dispatchEvent(new Event("animationend", { bubbles: true }));
      });
      expect(tip()!.style.left).toBe(`${600 + 12 - sizes.width / 2}px`);
      expect(tip()!.style.top).toBe(`${300 - sizes.height - 8}px`);
      expect(tip()).toHaveAttribute("data-pos", "top");
    });
  });

  it.each([
    ["the mouse leaves", (el: HTMLElement) => fireEvent.mouseOut(el, { relatedTarget: null })],
    ["focus moves on", (el: HTMLElement) => fireEvent.focusOut(el)],
    ["Escape is pressed", () => fireEvent.keyDown(document, { key: "Escape" })],
    ["something scrolls", () => fireEvent.scroll(document)],
    ["the control is pressed", (el: HTMLElement) => fireEvent.mouseDown(el)],
    ["the window resizes", () => fireEvent(window, new Event("resize"))],
  ])("goes away when %s, and the control stops pointing at it", (_, act_) => {
    const { explained } = setup();
    fireEvent.mouseOver(explained);
    after(400);
    expect(tip()).not.toBeNull();
    act(() => act_(explained));
    expect(tip()).toBeNull();
    expect(explained).not.toHaveAttribute("aria-describedby");
  });
});
