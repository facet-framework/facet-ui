import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fireEvent, render, screen } from "@testing-library/react";
import { createRef, type ReactElement } from "react";
import * as classic from "../../primitives";
import * as tokens from "../../design-system";
import {
  BarControl,
  BlindControl,
  ButtonControl,
  CounterControl,
  DotControl,
  EmptyStateControl,
  EntryCardsControl,
  ErrorStateControl,
  FieldRowControl,
  HairlineControl,
  KbdControl,
  SegmentBandControl,
  SheetControl,
  SkeletonControl,
  StackControl,
  StatValueControl,
  SurfaceControl,
  TextControl,
  withBarLogic,
  withTextLogic,
} from "../../primitives";

const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
afterAll(() => warn.mockRestore());

describe("classic Bar", () => {
  it("draws the share of the total as a meter", () => {
    render(<BarControl value={31} total={38} label="Coverage" />);
    const meter = screen.getByRole("meter", { name: "Coverage" });
    expect(meter).toHaveAttribute("aria-valuenow", "82");
    expect(meter).toHaveClass("t-meter", "t-meter--signal", "t-meter--thin");
  });

  it("stays empty without a reference total and caps an overshoot", () => {
    const { rerender } = render(<BarControl value={5} total={0} label="Share" />);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "0");
    rerender(<BarControl value={9} total={4} label="Share" autoComplete={false} height={6} />);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByRole("meter")).not.toHaveClass("t-meter--thin");
  });

  it("turns ok when complete and keeps the tones the meter lacks", () => {
    const { rerender } = render(<BarControl value={4} total={4} label="Done" />);
    expect(screen.getByRole("meter")).not.toHaveClass("t-meter--signal");
    rerender(<BarControl value={1} total={4} label="Late" tone="due" />);
    expect(screen.getByRole("meter")).toHaveClass("t-meter--bad");
    rerender(<BarControl value={1} total={4} label="Plain" meaning="neutral" />);
    expect(screen.getByRole("meter")).toHaveClass("t-meter--neutral");
    rerender(<BarControl value={1} total={4} label="Planned" tone="plan" />);
    expect(screen.getByRole("meter")).toHaveClass("t-meter--plan");
  });
});

describe("classic Sheet and Blind", () => {
  it.each([
    ["Sheet", SheetControl, "t-sheet--bottom"],
    ["Blind", BlindControl, "t-sheet--right"],
  ] as const)("%s opens the current sheet with its label as the title", (_, Panel, side) => {
    const onClose = jest.fn();
    const ref = createRef<HTMLElement>();
    const { rerender } = render(
      <Panel ref={ref} open={false} label="Register" onClose={onClose}>
        <p>Body</p>
      </Panel>,
    );
    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(
      <Panel ref={ref} open label="Register" onClose={onClose}>
        <p>Body</p>
      </Panel>,
    );
    const dialog = screen.getByRole("dialog", { name: "Register" });
    expect(dialog).toHaveClass(side);
    expect(ref.current).toBe(dialog);
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("keeps a panel without onClose open and sizes it as asked", () => {
    const { rerender } = render(
      <SheetControl open label="Register" height="60%">
        <p>Body</p>
      </SheetControl>,
    );
    const sheet = screen.getByRole("dialog");
    expect(sheet).toHaveStyle({ height: "60%" });
    expect(screen.queryByRole("button")).toBeNull();
    fireEvent.keyDown(sheet, { key: "Escape" });
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    rerender(
      <BlindControl open label="Detail" width={480}>
        <p>Body</p>
      </BlindControl>,
    );
    expect(screen.getByRole("dialog", { name: "Detail" })).toHaveStyle({ width: "480px" });
  });
});

describe("classic Button", () => {
  it.each([
    ["signal", "t-btn--primary"],
    ["ghost", "t-btn--quiet"],
  ] as const)("draws %s as %s", (variant, className) => {
    render(<ButtonControl variant={variant}>Save</ButtonControl>);
    expect(screen.getByRole("button", { name: "Save" })).toHaveClass("t-btn", className);
  });

  it("is the default button when quiet and reports a press without the event", () => {
    const onClick = jest.fn();
    render(
      <ButtonControl block onClick={onClick}>
        Save
      </ButtonControl>,
    );
    const button = screen.getByRole("button");
    expect(button.className).toBe("t-btn t-btn--block");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledWith();
  });

  it("stays disabled", () => {
    const onClick = jest.fn();
    render(
      <ButtonControl disabled onClick={onClick}>
        Save
      </ButtonControl>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button")).toBeDisabled();
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe("classic Counter", () => {
  it("counts up with the CSS counter and reads the final value", () => {
    const { container } = render(<CounterControl value={42} unit="%" duration={200} />);
    const counter = container.querySelector(".t-counter") as HTMLElement;
    expect(counter.style.getPropertyValue("--t-counter-target")).toBe("42");
    expect(counter.style.animationDuration).toBe("200ms");
    expect(container.querySelector(".t-sr-only")).toHaveTextContent("42%");
  });

  it("shows a value it cannot count as it is", () => {
    const { container, rerender } = render(<CounterControl value={2.5} />);
    expect(container.querySelector(".t-counter")).toBeNull();
    expect(container).toHaveTextContent("2.5");
    rerender(<CounterControl value={3} animate={false} />);
    expect(container.querySelector(".t-counter")).toBeNull();
  });

  it("does not count under reduced motion", () => {
    const matchMedia = window.matchMedia;
    window.matchMedia = ((query: string) => ({ ...matchMedia(query), matches: true })) as never;
    const { container } = render(<CounterControl value={7} />);
    window.matchMedia = matchMedia;
    expect(container.querySelector(".t-counter")).toBeNull();
  });
});

describe("classic Dot", () => {
  it("is decoration without a label and an image with one", () => {
    const { container, rerender } = render(<DotControl tone="ok" />);
    const dot = container.firstChild as HTMLElement;
    expect(dot).toHaveClass("t-dot", "t-dot--ok");
    expect(dot).toHaveAttribute("aria-hidden", "true");
    rerender(<DotControl meaning="due" hollow size={6} label="overdue" />);
    const labelled = screen.getByRole("img", { name: "overdue" });
    expect(labelled).toHaveClass("t-dot--bad", "t-dot--hollow");
    expect(labelled).toHaveStyle({ width: "6px", height: "6px" });
  });
});

describe("classic EmptyState and ErrorState", () => {
  it("states what is missing inline", () => {
    render(
      <EmptyStateControl
        headline="No anchor yet."
        body="An anchor ties the record to code."
        tone="open"
        action={<button type="button">Add</button>}
      />,
    );
    const state = screen.getByRole("status");
    expect(state).toHaveClass("t-empty", "t-empty--plain", "t-empty--inline", "t-empty--open");
    expect(state).toHaveTextContent("No anchor yet.");
    expect(screen.getByRole("button", { name: "Add" })).toBeInTheDocument();
  });

  it("names the cause and the origin with its line", () => {
    const error = Object.assign(new Error("Unexpected key"), { line: 4 });
    const onRetry = jest.fn();
    render(<ErrorStateControl error={error} path="docs/a.yaml" onRetry={onRetry} />);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveClass("t-empty--inline", "t-empty--error");
    expect(alert).toHaveTextContent("Unexpected key");
    expect(alert).toHaveTextContent("docs/a.yaml:5");
    fireEvent.click(screen.getByRole("button", { name: "read again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it.each([
    [Object.assign(new Error("Bad"), { line: 0 }), undefined, "Line 1"],
    ["Plain text", "docs/b.yaml", "docs/b.yaml"],
    [42, undefined, "Unknown error while reading."],
  ])("reads the error %p", (error, path, text) => {
    render(<ErrorStateControl error={error} path={path} onRetry={() => {}} retryLabel="Again" />);
    expect(screen.getByRole("alert")).toHaveTextContent(text);
    expect(screen.getByRole("button", { name: "Again" })).toBeInTheDocument();
  });
});

describe("classic EntryCards", () => {
  const entries = [
    { key: "a", tag: "Items", title: "Items", value: "42", valueMeta: "28 active", lead: "Fine." },
    {
      key: "b",
      tag: "Tasks",
      title: "Tasks",
      value: "68 %",
      valueMeta: "31/46",
      lead: "15 open.",
      action: "Open tasks",
      open: true,
      figure: <span data-testid="figure" />,
    },
  ];

  it("puts open entry points first and opens one by key", () => {
    const onOpen = jest.fn();
    render(<EntryCardsControl entries={entries} onOpen={onOpen} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons.map((button) => button.dataset.entry)).toEqual(["b", "a"]);
    expect(buttons[0]).toHaveClass("t-surface", "t-entry-card--open", "t-interactive");
    expect(buttons[0]).toHaveTextContent("▸ Tasks");
    expect(screen.getByTestId("figure")).toBeInTheDocument();
    fireEvent.click(buttons[1]);
    expect(onOpen).toHaveBeenCalledWith("a");
  });

  it("stays information without onOpen and says when there is nothing", () => {
    const { container, rerender } = render(<EntryCardsControl entries={entries} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelectorAll("[data-entry]")).toHaveLength(2);
    rerender(<EntryCardsControl entries={[]} />);
    expect(container).toHaveTextContent("Nothing to show.");
    rerender(<EntryCardsControl entries={[]} emptyText="None yet." />);
    expect(container).toHaveTextContent("None yet.");
  });
});

describe("classic FieldRow and Hairline", () => {
  it("draws a field row as KeyValue", () => {
    const { container } = render(
      <dl>
        <FieldRowControl label="Owner" value="Ada" emphasis meaning="due" preserveLines />
      </dl>,
    );
    const row = container.querySelector(".t-key-value") as HTMLElement;
    expect(row).toHaveClass("t-key-value--emphasis", "t-key-value--bad", "t-key-value--lines");
    expect(row.style.getPropertyValue("--t-key-value-label")).toBe("116px");
    expect(row.querySelector("dt")).toHaveTextContent("Owner");
    expect(row.querySelector("dd")).toHaveTextContent("Ada");
  });

  it("draws a hairline as Divider", () => {
    const { rerender } = render(<HairlineControl />);
    expect(screen.getByRole("separator")).toHaveClass("t-divider");
    rerender(<HairlineControl orientation="vertical" strength="line2" inset={8} />);
    const line = screen.getByRole("separator");
    expect(line).toHaveAttribute("aria-orientation", "vertical");
    expect(line).toHaveClass("t-divider--vertical", "t-divider--strong");
    expect(line).toHaveStyle({ marginBlock: "8px" });
    rerender(<HairlineControl inset={4} />);
    expect(screen.getByRole("separator")).toHaveStyle({ marginInline: "4px" });
  });
});

describe("classic Kbd", () => {
  it("prints the keys and reads special keys by name", () => {
    const { rerender } = render(<KbdControl keys="⌘K" />);
    expect(screen.getByLabelText("Command K")).toHaveTextContent("⌘K");
    rerender(<KbdControl keys={["Esc", "↑"]} />);
    expect(screen.getByLabelText("Escape Arrow up")).toHaveTextContent("Esc ↑");
    rerender(<KbdControl keys="K" label="Key K" />);
    expect(screen.getByLabelText("Key K")).toHaveClass("t-kbd");
  });
});

describe("classic SegmentBand", () => {
  it("draws the measured parts as a full-width share bar", () => {
    const { container } = render(
      <SegmentBandControl
        segments={[
          { key: "a", label: "active", value: 3, color: "var(--t-intent-ok)" },
          { key: "p", label: "planned", value: 1, color: "var(--t-series-2)" },
          { key: "m", label: "muted", value: 1, color: "var(--t-fg-muted)" },
          { key: "x", label: "other", value: 1, color: "red" },
          { key: "z", label: "none", value: 0, color: "var(--t-intent-bad)" },
        ]}
        height={6}
      />,
    );
    const band = screen.getByRole("img", { name: "active 3 · planned 1 · muted 1 · other 1" });
    expect(band).toHaveClass("t-share");
    expect(band).toHaveClass("t-share--full");
    expect(band).toHaveStyle({ height: "6px" });
    const parts = [...container.querySelectorAll<HTMLElement>(".t-share__part")];
    expect(parts.map((part) => part.style.background)).toEqual([
      "var(--t-intent-ok)",
      "var(--t-series-2)",
      "var(--t-fg-muted)",
      "var(--t-series-4)",
    ]);
  });

  it("names an empty band and takes its own words", () => {
    const { rerender } = render(<SegmentBandControl segments={[]} />);
    expect(screen.getByRole("img")).toHaveAccessibleName(/no entries/);
    rerender(
      <SegmentBandControl
        label="Lifecycle"
        segments={[
          { key: "a", label: "a", value: 1, color: "var(--t-intent-nope)" },
          { key: "b", label: "b", value: 1, color: "var(--t-series-9)" },
        ]}
      />,
    );
    expect(screen.getByRole("img", { name: "Lifecycle" })).toBeInTheDocument();
  });
});

describe("classic Skeleton", () => {
  it("announces what is loading in the final geometry", () => {
    const { rerender } = render(<SkeletonControl height={20} width={120} />);
    const skeleton = screen.getByRole("status", { name: "loading" });
    expect(skeleton).toHaveClass("t-skel");
    expect(skeleton).toHaveAttribute("aria-busy", "true");
    expect(skeleton).not.toHaveAttribute("aria-hidden");
    expect(skeleton).toHaveStyle({ width: "120px", height: "20px" });
    rerender(<SkeletonControl label="Loading rows" />);
    expect(screen.getByRole("status", { name: "Loading rows" })).toBeInTheDocument();
  });
});

describe("classic Stack", () => {
  it("is a column Stack with an exact pixel gap", () => {
    const { container } = render(
      <StackControl gap={10} justify="center" wrap grow>
        <span />
      </StackControl>,
    );
    const stack = container.firstChild as HTMLElement;
    expect(stack).toHaveClass("t-stack", "t-shrink");
    expect(stack).toHaveStyle({ gap: "10px", justifyContent: "center", flexWrap: "wrap" });
    expect(stack.style.flex).toBe("1 1 auto");
  });

  it("is a Row with a spacing step", () => {
    const { container } = render(
      <StackControl direction="row" gap="s3" align="center">
        <span />
      </StackControl>,
    );
    const row = container.firstChild as HTMLElement;
    expect(row).toHaveClass("t-row");
    expect(row.style.gap).toBe("var(--t-space-md)");
    expect(row).toHaveStyle({ alignItems: "center" });
  });
});

describe("classic StatValue", () => {
  it("draws a number as Metric", () => {
    const { container } = render(
      <StatValueControl label="Overdue" value="12" hint="of 38" meaning="due" size="stage" />,
    );
    const metric = container.querySelector(".t-metric") as HTMLElement;
    expect(metric).toHaveClass("t-metric--large");
    expect(screen.getByTestId("metric-value")).toHaveClass("t-bad");
    expect(metric).toHaveTextContent("12");
    expect(metric).toHaveTextContent("of 38");
  });

  it("draws any other value in the same places", () => {
    const { container, rerender } = render(
      <StatValueControl label="Stage" value="31/38" tone="signal" hint="mapped" />,
    );
    const metric = container.querySelector(".t-metric") as HTMLElement;
    expect(metric.querySelector(".t-metric__value")).toHaveClass("t-signal");
    expect(metric).toHaveTextContent("31/38");
    expect(metric).toHaveTextContent("mapped");
    rerender(<StatValueControl label="Plain" value={7} />);
    expect(screen.getByTestId("metric-value")).toHaveTextContent("7");
    rerender(<StatValueControl label="Word" value={<em>none</em>} size="compact" />);
    expect(container.querySelector(".t-metric--large")).toBeNull();
  });
});

describe("classic Surface", () => {
  it("draws surface and tint as the current Surface", () => {
    const { container, rerender } = render(
      <SurfaceControl padding="s4" edge="top" scroll>
        x
      </SurfaceControl>,
    );
    let surface = container.firstChild as HTMLElement;
    expect(surface).toHaveClass("t-surface", "t-inset--lg", "t-edge--block-start", "t-scroll");
    expect(surface).not.toHaveClass("t-pad");
    rerender(
      <SurfaceControl tone="tint" padding={12} rail="var(--t-intent-ok)">
        x
      </SurfaceControl>,
    );
    surface = container.firstChild as HTMLElement;
    expect(surface).toHaveClass("t-sunken", "t-rail");
    expect(surface.style.getPropertyValue("--t-rail-color")).toBe("var(--t-intent-ok)");
    expect(surface).toHaveStyle({ padding: "12px" });
  });

  it.each([
    ["paper", "t-plane--ground"],
    ["tint2", "t-plane--selected"],
    ["transparent", "t-plane"],
  ] as const)("draws %s as a flat plane", (variant, className) => {
    const { container } = render(
      <SurfaceControl variant={variant} edge="right">
        x
      </SurfaceControl>,
    );
    const plane = container.firstChild as HTMLElement;
    expect(plane).toHaveClass("t-plane", className, "t-edge--inline-end");
    expect(plane).not.toHaveClass("t-surface");
  });
});

describe("classic Text", () => {
  it("keeps the size of each classic step through its role", () => {
    const { container, rerender } = render(<TextControl>Body</TextControl>);
    const text = () => container.firstChild as HTMLElement;
    expect(text()).toHaveClass("t-text", "t-text-base", "t-text--neutral");
    expect(text().tagName).toBe("SPAN");
    rerender(
      <TextControl as="p" variant="hero" tone="due" mono truncate tabular nowrap>
        Hero
      </TextControl>,
    );
    expect(text().tagName).toBe("P");
    expect(text()).toHaveClass(
      "t-text-display",
      "t-text--bad",
      "t-mono",
      "t-text--truncate",
      "t-num",
      "t-text--nowrap",
    );
    rerender(
      <TextControl variant="micro" tone="inherit" clamp={2} align="end" weight={500}>
        Label
      </TextControl>,
    );
    expect(text()).toHaveClass("t-text-micro", "t-text--caps", "t-text--clamp");
    expect(text()).not.toHaveClass("t-text--neutral");
    expect(text().style.getPropertyValue("--t-text-clamp")).toBe("2");
    expect(text()).toHaveStyle({ textAlign: "end", fontWeight: "500" });
  });
});

describe("classic logic wrappers", () => {
  it("return the control and say so in development", () => {
    warn.mockClear();
    expect(withBarLogic()).toBe(BarControl);
    expect(withTextLogic(() => null)).toBe(TextControl);
    expect(warn).toHaveBeenCalledWith("[withBarLogic] is deprecated. It returns BarControl.");
    expect(warn).toHaveBeenCalledWith(
      "[withTextLogic] ignores the custom view; it returns TextControl.",
    );
  });

  it("keep every view name as the control", () => {
    for (const name of Object.keys(classic).filter((key) => key.endsWith("Control"))) {
      const base = name.slice(0, -"Control".length);
      expect(classic[base as keyof typeof classic]).toBe(classic[name as keyof typeof classic]);
    }
  });

  it("warn once per classic component in development", () => {
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fresh = require("../../primitives") as typeof classic;
      warn.mockClear();
      render(<fresh.TextControl>a</fresh.TextControl>);
      render(<fresh.TextControl>b</fresh.TextControl>);
    });
    expect(
      warn.mock.calls.filter(([message]) => String(message).startsWith("[TextControl]")),
    ).toEqual([["[TextControl] is deprecated. Use Text from @facet-tools/ui instead."]]);
  });
});

/**
 * The inline properties a classic export may still set: geometry the caller passes in pixels,
 * custom properties a stylesheet reads, and the proportion colours a share bar draws for its
 * data. Colour, type and edges come from classes that read the roles.
 */
const geometry = new Set([
  "width",
  "height",
  "max-width",
  "min-width",
  "min-height",
  "gap",
  "row-gap",
  "column-gap",
  "flex",
  "flex-grow",
  "flex-shrink",
  "flex-basis",
  "flex-wrap",
  "justify-content",
  "align-items",
  "margin-block",
  "margin-block-start",
  "margin-block-end",
  "margin-inline",
  "margin-inline-start",
  "margin-inline-end",
  "padding",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "animation-duration",
]);
// A space step is geometry: a gap and a padding read the same step of the scale.
const tokenValues = new Set(
  [tokens.color, tokens.font, tokens.fontSize, tokens.MEANING_COLOR].flatMap((object) =>
    Object.values(object),
  ),
);

function inlineOffenders(): string[] {
  return [...document.querySelectorAll<HTMLElement>("[style]")].flatMap((node) =>
    Array.from({ length: node.style.length }, (_, i) => node.style.item(i)).flatMap((property) => {
      const value = node.style.getPropertyValue(property).trim();
      if (property.startsWith("--") || geometry.has(property)) {
        return tokenValues.has(value) && !property.startsWith("--")
          ? [`${property}: ${value}`]
          : [];
      }
      if (node.matches(".t-share__part") && property.startsWith("background")) return [];
      return [`${property}: ${value}`];
    }),
  );
}

/** A classic export rendered in each state a fixture can reach. */
const samples: Record<string, ReactElement[]> = {
  Bar: ["neutral", "signal", "ok", "plan", "due"].map((tone) => (
    <BarControl key={tone} value={1} total={2} label="Share" tone={tone as never} />
  )),
  Blind: [
    <BlindControl key="b" open label="Detail" width={400}>
      x
    </BlindControl>,
  ],
  Button: ["signal", "quiet", "ghost"].map((variant) => (
    <ButtonControl key={variant} variant={variant as never} disabled>
      Go
    </ButtonControl>
  )),
  Counter: [<CounterControl key="c" value={3} unit="%" />],
  Dot: ["neutral", "signal", "ok", "plan", "due"].map((tone) => (
    <DotControl key={tone} tone={tone as never} hollow label={tone} />
  )),
  EmptyState: [<EmptyStateControl key="e" headline="None" body="Yet" tone="open" />],
  EntryCards: [
    <EntryCardsControl
      key="e"
      entries={[
        { key: "a", tag: "A", title: "A", value: "1", valueMeta: "m", lead: "l", open: true },
      ]}
      onOpen={() => {}}
    />,
  ],
  ErrorState: [<ErrorStateControl key="e" error="Broken" path="a.yaml" onRetry={() => {}} />],
  FieldRow: ["neutral", "signal", "due"].map((tone) => (
    <dl key={tone}>
      <FieldRowControl label="L" value="V" tone={tone as never} emphasis />
    </dl>
  )),
  Hairline: [<HairlineControl key="h" strength="line2" />],
  Kbd: [<KbdControl key="k" keys="⌘K" />],
  SegmentBand: [
    <SegmentBandControl
      key="s"
      segments={[{ key: "a", label: "a", value: 1, color: tokens.color.ok }]}
    />,
  ],
  Sheet: [
    <SheetControl key="s" open label="Register" height="50%">
      x
    </SheetControl>,
  ],
  Skeleton: [<SkeletonControl key="s" />],
  Stack: [<StackControl key="s" gap="s2" direction="row" />],
  StatValue: [
    <StatValueControl key="n" label="L" value="3" tone="ok" />,
    <StatValueControl key="t" label="L" value="3/4" tone="due" />,
  ],
  Surface: ["paper", "surface", "tint", "tint2", "transparent"].map((variant) => (
    <SurfaceControl key={variant} variant={variant as never} padding="s3" edge="top">
      x
    </SurfaceControl>
  )),
  Text: ["hero", "display", "title", "lead", "body", "meta", "label", "caption", "micro"].map(
    (variant) => (
      <TextControl key={variant} variant={variant as never} tone="soft" mono>
        x
      </TextControl>
    ),
  ),
};

describe("classic exports and inline styles", () => {
  it("cover every classic component", () => {
    const names = Object.keys(classic).filter((key) => key.endsWith("Control"));
    expect(names.map((name) => name.slice(0, -"Control".length)).sort()).toEqual(
      Object.keys(samples).sort(),
    );
  });

  it.each(Object.entries(samples))(
    "%s renders colour, type and edges through classes",
    (_, list) => {
      for (const element of list) {
        const { unmount } = render(element);
        expect(inlineOffenders()).toEqual([]);
        unmount();
      }
    },
  );

  it("no source outside the token entry reads a token object", () => {
    const src = join(__dirname, "../..");
    const walk = (directory: string): string[] =>
      readdirSync(directory, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? walk(join(directory, entry.name))
          : /\.tsx?$/.test(entry.name) && !/\.spec\.tsx?$/.test(entry.name)
            ? [join(directory, entry.name)]
            : [],
      );
    const offenders = walk(src)
      .filter((file) => !relative(src, file).startsWith("design-system"))
      .filter((file) =>
        /^import (?!type )[^;]*from "[./]*design-system(?:\/[a-z]+)?";/m.test(
          readFileSync(file, "utf8"),
        ),
      )
      .map((file) => relative(src, file));
    expect(offenders).toEqual([]);
  });
});

describe("deprecated token objects", () => {
  it("read the roles instead of fixed values", () => {
    const values = [
      ...Object.values(tokens.motion),
      ...Object.values(tokens.MEANING_SURFACE),
      ...Object.values(tokens.TONE_COLOR).filter((value) => value !== "inherit"),
    ];
    for (const value of values) expect(value).toMatch(/^var\(--t-[a-z0-9-]+\)$/);
    expect(tokens.VARIANT_STYLE.micro.fontSize).toBe("var(--t-text-meta-size)");
  });

  it("textStyle builds the classic style and warns once in development", () => {
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const fresh = require("../../design-system") as typeof tokens;
      warn.mockClear();
      expect(
        fresh.textStyle({ variant: "label", tone: "due", mono: true, truncate: true }),
      ).toMatchObject({
        color: "var(--t-intent-bad)",
        fontFamily: "var(--t-font-mono)",
        textTransform: "uppercase",
        textOverflow: "ellipsis",
      });
      expect(
        fresh.textStyle({
          variant: "body",
          tone: "inherit",
          clamp: 2,
          align: "end",
          weight: 600,
          nowrap: true,
          tabular: true,
        }),
      ).toMatchObject({
        color: "inherit",
        WebkitLineClamp: 2,
        textAlign: "end",
        fontWeight: 600,
        fontVariantNumeric: "tabular-nums",
      });
    });
    expect(
      warn.mock.calls.filter(([message]) => String(message).startsWith("[textStyle]")),
    ).toHaveLength(1);
  });
});
