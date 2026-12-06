import { render, screen, within } from "@testing-library/react";
import { BandChart, BarChart, LineChart, Sparkline, isMeasured } from "./charts";
import { Distribution, Meter, Metric } from "./display";
import { RingMeter } from "./meters";
import { Pyramid, ShareBar, Sunburst, Treemap } from "./proportion";
import { CalendarHeatmap, DateHistogram } from "./time";
import { renderInGerman } from "../i18n/testing";
import { de } from "../i18n";

/**
 * The data visualisation rules (docs/design-system/data-visualisation.md): a value that was
 * not measured is its own visible state, never zero and never part of a scale or a total;
 * `0` is a measurement and still draws as zero. `null` and `undefined` mean the same.
 */

const NOT_MEASURED = "not measured";

describe("isMeasured", () => {
  it("treats 0 as measured and null, undefined and NaN as not measured", () => {
    expect(isMeasured(0)).toBe(true);
    expect(isMeasured(-3)).toBe(true);
    expect(isMeasured(null)).toBe(false);
    expect(isMeasured(undefined)).toBe(false);
    expect(isMeasured(Number.NaN)).toBe(false);
    expect(isMeasured(Number.POSITIVE_INFINITY)).toBe(false);
  });
});

describe("Sparkline", () => {
  it.each([null, undefined])(
    "draws a hatched strip and the words for a series of %s only",
    (gap) => {
      const { container } = render(<Sparkline label="Latency" values={[gap, gap]} />);
      const chart = screen.getByRole("img", { name: `Latency: ${NOT_MEASURED}` });
      expect(chart).toHaveAttribute("data-state", "unmeasured");
      expect(container.querySelector(".t-spark__none")!.getAttribute("fill")).toMatch(/^url\(#/);
      expect(container.querySelector("text")).toHaveTextContent(NOT_MEASURED);
      expect(container.querySelector(".t-spark__line, .t-spark__dot, .t-spark__gap")).toBeNull();
    },
  );

  it("hatches a gap from the last measured point to the next and still draws 0 on the scale", () => {
    const { container } = render(<Sparkline label="Latency" values={[0, null, 0, 4]} />);
    const chart = screen.getByRole("img", { name: "Latency: 4" });
    expect(chart).not.toHaveAttribute("data-state");
    // One lone dot before the gap, one line after it.
    expect(container.querySelectorAll(".t-spark__dot")).toHaveLength(1);
    expect(container.querySelectorAll(".t-spark__line")).toHaveLength(1);
    expect(container.querySelector(".t-spark__none")).toBeNull();
    // Width 96 and an inset of 2: the points sit at 2, 32.67, 63.33 and 94.
    const gaps = container.querySelectorAll(".t-spark__gap");
    expect(gaps).toHaveLength(1);
    expect(Number(gaps[0].getAttribute("data-x"))).toBeCloseTo(2);
    expect(Number(gaps[0].getAttribute("data-width"))).toBeCloseTo(61.33, 1);
    expect(gaps[0].getAttribute("fill")).toMatch(/^url\(#/);
    // A ribbon from the 0 before the gap to the 0 after it, 3 px either side of the line.
    expect(gaps[0].getAttribute("points")).toBe("2.00,19.00 63.33,19.00 63.33,25.00 2.00,25.00");
  });

  it("hatches a leading and a trailing gap to the edge", () => {
    const { container } = render(
      <Sparkline label="Latency" values={[null, 2, 3, null]} width={96} />,
    );
    const gaps = [...container.querySelectorAll(".t-spark__gap")];
    expect(gaps.map((g) => Number(g.getAttribute("data-x")))).toEqual([
      0,
      expect.closeTo(63.33, 1),
    ]);
    expect(Number(gaps[0].getAttribute("data-width"))).toBeCloseTo(32.67, 1);
    expect(Number(gaps[1].getAttribute("data-width"))).toBeCloseTo(32.67, 1);
  });

  it("reads a latest value of 0 as 0", () => {
    render(<Sparkline label="Errors" values={[3, 0]} />);
    expect(screen.getByRole("img", { name: "Errors: 0" })).toBeInTheDocument();
  });
});

describe("BarChart", () => {
  it("draws a hatched track and the words for a bar that was not measured", () => {
    const { container } = render(
      <BarChart
        label="Coverage"
        bars={[
          { key: "a", label: "Core", value: 40 },
          { key: "b", label: "Atlas", value: null },
          { key: "c", label: "Site", value: undefined },
        ]}
      />,
    );
    const rows = screen.getAllByRole("listitem");
    expect(rows[1]).toHaveTextContent(`Atlas${NOT_MEASURED}`);
    expect(rows[2]).toHaveTextContent(`Site${NOT_MEASURED}`);
    expect(rows[1]).toHaveAttribute("data-state", "unmeasured");
    expect(rows[1].querySelector(".t-bars__fill")).toBeNull();
    expect(rows[1].querySelector(".t-bars__unmeasured")).toHaveClass("t-chart-hatch");
    expect(container.querySelectorAll(".t-bars__fill")).toHaveLength(1);
  });

  it("keeps an unmeasured bar out of the scale", () => {
    const { container } = render(
      <BarChart
        label="Coverage"
        bars={[
          { key: "a", label: "Core", value: 10 },
          { key: "b", label: "Atlas", value: null },
        ]}
      />,
    );
    expect(
      container.querySelector<HTMLElement>(".t-bars__fill")!.style.getPropertyValue("--t-value"),
    ).toBe("1");
  });

  it("draws a bar of 0 as measured zero: no fill width, the value 0, no hatch", () => {
    const { container } = render(
      <BarChart
        label="Coverage"
        bars={[
          { key: "a", label: "Core", value: 0 },
          { key: "b", label: "Atlas", value: 5 },
        ]}
      />,
    );
    const rows = screen.getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Core0");
    expect(rows[0]).not.toHaveAttribute("data-state");
    const fill = rows[0].querySelector<HTMLElement>(".t-bars__fill")!;
    expect(fill.style.getPropertyValue("--t-value")).toBe("0");
    expect(fill).toHaveAttribute("data-zero", "true");
    expect(container.querySelectorAll(".t-chart-hatch")).toHaveLength(0);
  });
});

describe("LineChart", () => {
  const categories = ["W1", "W2", "W3"];

  it("hatches each series from its last measured point to its next and says so in the table and the legend", () => {
    const { container } = render(
      <LineChart
        label="Load"
        categories={categories}
        series={[
          { key: "a", label: "A", values: [1, null, 3] },
          { key: "b", label: "B", values: [2, undefined, 0] },
        ]}
      />,
    );
    const gaps = [...container.querySelectorAll<HTMLElement>(".t-linechart__gap")];
    expect(gaps).toHaveLength(2);
    expect(gaps.map((g) => g.dataset.series)).toEqual(["1", "2"]);
    for (const gap of gaps) {
      expect(gap).toHaveClass("t-chart-hatch");
      expect(gap).toHaveAttribute("data-category", "W2");
      // From W1 (x 2 of 640) to W3 (x 638 of 640).
      expect(parseFloat(gap.style.left)).toBeCloseTo(0.3125);
      expect(parseFloat(gap.style.width)).toBeCloseTo(99.375);
    }
    // Scale 0–3 on 200 px with 8 px above and below: A runs from y 130.67 (1) to y 8 (3), and
    // its band reaches 6 px past both ends.
    expect(parseFloat(gaps[0].style.top)).toBeCloseTo(2);
    expect(parseFloat(gaps[0].style.height)).toBeCloseTo(134.67, 1);
    // The clip cuts a ribbon 12 px high from W1's point down the slope to W3's.
    expect(gaps[0].style.clipPath).toMatch(
      /^polygon\(0 122\.6\d*px, 100% 0px, 100% 12px, 0 134\.6\d*px\)$/,
    );
    expect(container.querySelector(".t-linechart__note")).toHaveTextContent(NOT_MEASURED);
    const rows = within(screen.getByRole("table", { hidden: true })).getAllByRole("row", {
      hidden: true,
    });
    expect(rows[2]).toHaveTextContent(`W2${NOT_MEASURED}${NOT_MEASURED}`);
  });

  it("hatches only the series that has a gap, and a leading gap from the edge", () => {
    const { container } = render(
      <LineChart
        label="Load"
        categories={categories}
        series={[
          { key: "a", label: "A", values: [null, 2, 3] },
          { key: "b", label: "B", values: [2, 2, 2] },
        ]}
      />,
    );
    const gaps = container.querySelectorAll<HTMLElement>(".t-linechart__gap");
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toHaveAttribute("data-series", "1");
    expect(gaps[0]).toHaveAttribute("data-category", "W1");
    expect(gaps[0].style.left).toBe("0%");
    // To W2 at x 320 of 640.
    expect(parseFloat(gaps[0].style.width)).toBeCloseTo(50);
  });

  it("names a series without a single measured value in the legend instead of hatching it", () => {
    const { container } = render(
      <LineChart
        label="Load"
        categories={categories}
        series={[
          { key: "a", label: "A", values: [1, 2, 3] },
          { key: "b", label: "B", values: [null, null, null] },
        ]}
      />,
    );
    expect(container.querySelector(".t-linechart__gap")).toBeNull();
    const silent = container.querySelector('.t-linechart__item[data-state="unmeasured"]')!;
    expect(silent).toHaveTextContent(`B${NOT_MEASURED}`);
    expect(silent.querySelector(".t-chart-hatch")).not.toBeNull();
    expect(container.querySelectorAll(".t-linechart__line")).toHaveLength(1);
  });

  it("centres every axis label on the grid line of its value", () => {
    const { container } = render(
      <LineChart
        label="Load"
        categories={categories}
        height={200}
        series={[{ key: "a", label: "A", values: [0, 4, 10] }]}
      />,
    );
    const labels = [...container.querySelectorAll<HTMLElement>(".t-linechart__axis span")];
    const grid = [...container.querySelectorAll(".t-linechart__grid")];
    // 200 px with 8 px above and below: 10 at y 8, 5 at y 100, 0 at y 192.
    expect(labels.map((l) => [l.textContent, l.style.top])).toEqual([
      ["10", "8px"],
      ["5", "100px"],
      ["0", "192px"],
    ]);
    for (const label of labels) {
      const line = grid.find((g) => g.getAttribute("y1") === String(parseFloat(label.style.top)));
      expect(line).toBeDefined();
    }
    expect(container.querySelector<HTMLElement>(".t-linechart__axis")!.style.height).toBe("200px");
  });

  it("draws the legend keys as strokes of their lines, numbered like the lines", () => {
    const { container } = render(
      <LineChart
        label="Load"
        categories={categories}
        series={[
          { key: "a", label: "A", values: [1, 2, 3] },
          { key: "b", label: "B", values: [3, 2, 1] },
        ]}
      />,
    );
    const keys = [...container.querySelectorAll(".t-linechart__legend .t-linechart__key-line")];
    expect(keys.map((k) => k.getAttribute("data-series"))).toEqual(["1", "2"]);
    expect(keys.map((k) => (k as SVGElement).style.stroke)).toEqual([
      "var(--t-series-1)",
      "var(--t-series-2)",
    ]);
  });

  it("draws no hatch when every position has a value, and a 0 stays a point on the line", () => {
    const { container } = render(
      <LineChart
        label="Load"
        categories={categories}
        series={[{ key: "a", label: "A", values: [0, 0, 0] }]}
      />,
    );
    expect(container.querySelector(".t-linechart__gap")).toBeNull();
    expect(container.querySelector(".t-linechart__note")).toBeNull();
    expect(container.querySelectorAll(".t-linechart__line")).toHaveLength(1);
    expect(container.querySelector(".t-linechart__axis")).toHaveTextContent("0");
    const rows = screen.getAllByRole("row", { hidden: true });
    expect(rows[1]).toHaveTextContent("W10");
  });

  it("leaves a gap out of the axis range", () => {
    const { container } = render(
      <LineChart
        label="Load"
        categories={categories}
        series={[{ key: "a", label: "A", values: [4, null, 8] }]}
      />,
    );
    expect(container.querySelector(".t-linechart__axis")).toHaveTextContent(/^840$/);
    expect(container.querySelector(".t-linechart__axis")).not.toHaveTextContent("NaN");
  });

  it("gives axis labels, the x axis and the tooltip the shared chart roles", () => {
    const { container } = render(
      <LineChart
        label="Load"
        categories={categories}
        series={[{ key: "a", label: "A", values: [1, 2, 3] }]}
      />,
    );
    expect(container.querySelector(".t-linechart__axis")).toHaveClass("t-chart-tick");
    expect(container.querySelector(".t-linechart__x")).toHaveClass("t-chart-tick");
    expect(container.querySelector(".t-linechart__grid")).not.toBeNull();
  });
});

describe("BandChart", () => {
  it("draws no span and names not measured when nothing was measured", () => {
    const { container } = render(
      <BandChart label="Size" min={undefined} max={null} median={null} values={[null]} />,
    );
    expect(screen.getByRole("img", { name: `Size: ${NOT_MEASURED}` })).toHaveAttribute(
      "data-state",
      "unmeasured",
    );
    expect(container.querySelector(".t-band__none")!.getAttribute("fill")).toMatch(/^url\(#/);
    expect(container.querySelector(".t-band__span, .t-band__median, .t-band__dot")).toBeNull();
    // There is no scale to label when nothing was measured: the words stand in its place.
    const texts = container.querySelectorAll("text");
    expect(texts).toHaveLength(1);
    expect(texts[0]).toHaveTextContent(NOT_MEASURED);
  });

  it("draws a median and a span of 0 as measured", () => {
    const { container } = render(<BandChart label="Size" min={0} max={0} median={0} />);
    expect(screen.getByRole("img", { name: "Size: min 0 · median 0 · max 0" })).not.toHaveAttribute(
      "data-state",
    );
    expect(container.querySelector(".t-band__span")).not.toBeNull();
    expect(container.querySelector(".t-band__median")).not.toBeNull();
    expect(container.querySelector(".t-band__none")).toBeNull();
  });
});

describe("CalendarHeatmap", () => {
  it("hatches a day that was not measured like its legend and keeps a day of 0 as zero", () => {
    const { container } = render(
      <CalendarHeatmap
        label="Commits"
        from="2026-03-01"
        to="2026-03-03"
        days={[
          { date: "2026-03-01", count: 0 },
          { date: "2026-03-02", count: null },
        ]}
      />,
    );
    const zero = container.querySelector('rect[data-date="2026-03-01"]')!;
    const gap = container.querySelector('rect[data-date="2026-03-02"]')!;
    expect(zero).not.toHaveClass("t-cal__day--unmeasured");
    expect(zero.querySelector("title")).toHaveTextContent("2026-03-01: 0");
    expect(gap).toHaveClass("t-cal__day--unmeasured");
    const pattern = container.querySelector("pattern")!;
    expect((gap as SVGElement).style.fill).toBe(`url(#${pattern.id})`);
    expect(gap.querySelector("title")).toHaveTextContent(`2026-03-02: ${NOT_MEASURED}`);
    expect(container.querySelector(".t-chart-legend__swatch--unmeasured")).toHaveClass(
      "t-chart-hatch",
    );
    expect(container.querySelector(".t-chart-legend")).toHaveTextContent(NOT_MEASURED);
  });
});

describe("DateHistogram", () => {
  const events = [
    { date: "2026-01-04" },
    { date: "2026-01-20" },
    { date: "2026-03-02" },
    { date: "2026-03-03" },
    { date: "2026-03-09" },
  ];

  it("hatches a month that was not measured over the full height and leaves it out of the totals", () => {
    const { container } = render(
      <DateHistogram label="Records" events={events} unmeasured={["2026-03"]} height={100} />,
    );
    const march = container.querySelector('[data-bucket="2026-03"]')!;
    expect(march).toHaveAttribute("data-state", "unmeasured");
    expect(march).toHaveTextContent(`March 2026 · ${NOT_MEASURED}`);
    const block = march.querySelector<HTMLElement>(".t-hist__block")!;
    expect(block).toHaveClass("t-chart-hatch");
    expect(block.style.height).toBe("100px");
    // The two January events are the whole count and set the scale.
    expect(container).toHaveTextContent("2 events");
    expect(container).toHaveTextContent("most in January 2026 (2)");
    expect(container).toHaveTextContent("1 not measured");
    const january = container.querySelector<HTMLElement>('[data-bucket="2026-01"] .t-hist__block')!;
    expect(january.style.height).toBe("100px");
  });

  it("keeps a measured month without events as a column of zero", () => {
    const { container } = render(<DateHistogram label="Records" events={events} height={100} />);
    const february = container.querySelector('[data-bucket="2026-02"]')!;
    expect(february).not.toHaveAttribute("data-state");
    expect(february).toHaveTextContent("February 2026 · none");
    expect(february.querySelector<HTMLElement>(".t-hist__block")!.style.height).toBe("0px");
    expect(container.querySelector(".t-chart-hatch")).toBeNull();
  });

  it("does not name a peak when every month was not measured", () => {
    const { container } = render(
      <DateHistogram
        label="Records"
        events={events}
        unmeasured={["2026-01", "2026-02", "2026-03"]}
      />,
    );
    expect(container).toHaveTextContent("0 events");
    expect(container).not.toHaveTextContent("most in");
    expect(container.querySelectorAll(".t-chart-hatch")).toHaveLength(3);
  });
});

describe("RingMeter, Meter and Metric", () => {
  it("never draw an unmeasured value as zero, and draw 0 as 0", () => {
    const { container } = render(
      <div>
        <RingMeter value={undefined} label="Ring gap" />
        <RingMeter value={0} label="Ring zero" />
        <Meter value={undefined} label="Meter gap" />
        <Meter value={0} label="Meter zero" />
        <Metric value={undefined} label="Metric gap" />
        <Metric value={0} label="Metric zero" />
      </div>,
    );
    expect(screen.getByRole("meter", { name: "Meter gap" })).toHaveAttribute(
      "aria-valuetext",
      NOT_MEASURED,
    );
    expect(screen.getByRole("meter", { name: "Meter zero" })).toHaveAttribute("aria-valuenow", "0");
    expect(container.querySelectorAll(".t-ring--unmeasured")).toHaveLength(1);
    expect(screen.getByText("Metric gap").closest("[data-measured]")).toHaveAttribute(
      "data-measured",
      "false",
    );
    expect(screen.getByText("Metric zero").closest("[data-measured]")).toHaveAttribute(
      "data-measured",
      "true",
    );
  });
});

describe("Sunburst", () => {
  const nodes = [
    {
      key: "a",
      label: "Core",
      value: 6,
      children: [
        { key: "a1", label: "CLI", value: 4 },
        { key: "a2", label: "Lint", value: null },
      ],
    },
    { key: "b", label: "Atlas", value: null },
    { key: "c", label: "Site", value: 0 },
  ];

  it("draws no arc for a part that was not measured and lists it as not measured", () => {
    const { container } = render(<Sunburst label="Code" nodes={nodes} />);
    expect(container.querySelector('path[data-key="b"]')).toBeNull();
    expect(container.querySelector('path[data-key="a2"]')).toBeNull();
    expect(container.querySelector('path[data-key="a"]')).not.toBeNull();
    const legend = container.querySelector(".t-sun__legend")!;
    expect(
      within(legend as HTMLElement)
        .getByText("Atlas")
        .closest("li"),
    ).toHaveTextContent(`Atlas${NOT_MEASURED}`);
    expect(legend.querySelector(".t-chart-hatch")).not.toBeNull();
    expect(legend).toHaveTextContent(`Lint: ${NOT_MEASURED}`);
  });

  it("shares the circle among the measured parts only, and lists 0 as 0", () => {
    const { container } = render(<Sunburst label="Code" nodes={nodes} />);
    // Core is the only part with a size, so its arc is the whole ring.
    expect(container.querySelector('path[data-key="a"]')!.querySelector("title")).toHaveTextContent(
      "Core: 6",
    );
    expect(container.querySelector(".t-sun__legend")).toHaveTextContent("Site0");
  });

  it("marks a chart with no measured part as not measured", () => {
    const { container } = render(
      <Sunburst label="Code" nodes={[{ key: "a", label: "Core", value: undefined }]} />,
    );
    expect(container.querySelector("figure")).toHaveAttribute("data-state", "unmeasured");
    expect(container.querySelector(".t-sun__empty")).not.toBeNull();
  });
});

describe("Treemap", () => {
  it("puts an item that was not measured into a hatched strip outside the areas", () => {
    const { container } = render(
      <Treemap
        label="Size"
        items={[
          { key: "a", label: "Core", value: 5 },
          { key: "b", label: "Atlas", value: null },
          { key: "c", label: "Site", value: 0 },
        ]}
      />,
    );
    const gap = container.querySelector('li[data-state="unmeasured"]')!;
    expect(gap).toHaveTextContent(`Atlas: ${NOT_MEASURED}`);
    // The words stand on a plain ground; the hatch fills the rest of the cell.
    expect(gap.querySelector(".t-treemap__cell")).not.toHaveClass("t-chart-hatch");
    expect(gap.querySelector(".t-treemap__hatch")).toHaveClass("t-chart-hatch");
    expect(
      gap.querySelector(".t-chart-hatch .t-treemap__label, .t-chart-hatch .t-treemap__value"),
    ).toBeNull();
    expect((gap as HTMLElement).style.height).toBe("14%");
    // The measured cell fills the rest; an item of 0 has no area but is no gap either.
    const cell = container.querySelector<HTMLElement>("li:not([data-state]) ");
    expect(cell!.style.height).toBe("86%");
    expect(container).not.toHaveTextContent(`Site: ${NOT_MEASURED}`);
  });

  it("colours cells by the series order of the items, and by the signal scale with heat", () => {
    const { container, rerender } = render(
      <Treemap
        label="Size"
        items={[
          { key: "a", label: "Core", value: 5 },
          { key: "b", label: "Atlas", value: null },
          { key: "c", label: "Site", value: 2 },
        ]}
      />,
    );
    const slots = [...container.querySelectorAll<HTMLElement>("li:not([data-state])")];
    expect(slots.map((s) => s.style.background)).toEqual([
      expect.stringContaining("var(--t-series-1)"),
      expect.stringContaining("var(--t-series-3)"),
    ]);
    rerender(<Treemap label="Size" items={[{ key: "a", label: "Core", value: 5, heat: 1 }]} />);
    expect(container.querySelector<HTMLElement>("li")!.style.background).toContain(
      "var(--t-intent-signal)",
    );
  });

  it("fills the whole chart with the strip when nothing was measured", () => {
    const { container } = render(
      <Treemap label="Size" items={[{ key: "b", label: "Atlas", value: undefined }]} />,
    );
    expect(container.querySelector("ul")).toHaveAttribute("data-state", "unmeasured");
    expect((container.querySelector("li") as HTMLElement).style.height).toBe("100%");
  });
});

describe("Pyramid", () => {
  it("says not measured on the layer and keeps it out of every share", () => {
    const { container } = render(
      <Pyramid
        label="Funnel"
        layers={[
          { key: "a", label: "Top", value: 1 },
          { key: "b", label: "Middle", value: null },
          { key: "c", label: "Base", value: 3 },
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items[1]).toHaveAttribute("data-state", "unmeasured");
    expect(items[1]).toHaveTextContent(`Middle${NOT_MEASURED}`);
    // A dashed edge and plain ground for the words; the hatch stands where the number would.
    const layer = items[1].querySelector(".t-pyramid__layer")!;
    expect(layer).toHaveClass("t-pyramid__layer--unmeasured");
    expect(layer).not.toHaveClass("t-chart-hatch");
    expect(layer.querySelector(".t-pyramid__value--unmeasured .t-chart-hatch")).not.toBeNull();
    expect(items[0]).toHaveTextContent("25%");
    expect(items[2]).toHaveTextContent("75%");
    expect(container.querySelectorAll(".t-chart-hatch")).toHaveLength(1);
  });

  it("shows a layer of 0 as 0 with its share", () => {
    render(
      <Pyramid
        label="Funnel"
        layers={[
          { key: "a", label: "Top", value: 0 },
          { key: "b", label: "Base", value: 4 },
        ]}
      />,
    );
    const items = screen.getAllByRole("listitem");
    expect(items[0]).toHaveTextContent("Top00%");
    expect(items[0]).not.toHaveAttribute("data-state");
  });
});

describe("ShareBar", () => {
  it("draws no segment for a part that was not measured and names it", () => {
    const { container } = render(
      <ShareBar
        label="Mix"
        parts={[
          { key: "a", label: "Core", value: 3 },
          { key: "b", label: "Atlas", value: null },
        ]}
      />,
    );
    expect(
      screen.getByRole("img", { name: `Mix: Core 3, Atlas ${NOT_MEASURED}` }),
    ).not.toHaveAttribute("data-state");
    expect(container.querySelectorAll(".t-share__part")).toHaveLength(1);
    // The unmeasured part keeps a short hatched slot outside the proportion.
    const slot = container.querySelectorAll(".t-share__unmeasured");
    expect(slot).toHaveLength(1);
    expect(slot[0]).toHaveClass("t-chart-hatch");
    expect((slot[0] as HTMLElement).style.flexGrow).toBe("");
  });

  it("hatches the whole track when no part was measured, and says none for a measured zero", () => {
    const { container, rerender } = render(
      <ShareBar label="Mix" parts={[{ key: "a", value: undefined }]} />,
    );
    const gap = screen.getByRole("img", { name: `Mix: ${NOT_MEASURED}` });
    expect(gap).toHaveAttribute("data-state", "unmeasured");
    expect(gap).toHaveClass("t-chart-hatch");
    expect(gap).not.toHaveClass("t-share--empty");
    rerender(<ShareBar label="Mix" parts={[{ key: "a", value: 0 }]} />);
    const zero = screen.getByRole("img", { name: "Mix: none" });
    expect(zero).toHaveClass("t-share--empty");
    expect(zero).not.toHaveClass("t-chart-hatch");
    expect(container.querySelectorAll(".t-share > span")).toHaveLength(0);
  });
});

describe("Distribution", () => {
  it("draws no segment for a part that was not measured and lists it with a hatched dot", () => {
    const { container } = render(
      <Distribution
        label="States"
        parts={[
          { key: "a", label: "Open", value: 3 },
          { key: "b", label: "Closed", value: null },
          { key: "c", label: "Draft", value: 0 },
        ]}
      />,
    );
    expect(screen.queryByRole("button", { name: /Closed/ })).toBeNull();
    // A measured zero keeps its segment and its number.
    expect(screen.getByRole("button", { name: "Draft: 0" })).toBeInTheDocument();
    const legend = container.querySelector(".t-dist__legend")!;
    expect(legend).toHaveTextContent(`Closed${NOT_MEASURED}`);
    expect(legend.querySelectorAll(".t-chart-hatch")).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Open: 3" }).style.flexGrow).toBe("1");
    expect(
      container.querySelectorAll(".t-dist__band .t-dist__unmeasured.t-chart-hatch"),
    ).toHaveLength(1);
  });

  it("takes the series colours in order and gives band and legend the same forced-colours pattern", () => {
    const { container } = render(
      <Distribution
        label="States"
        parts={[
          { key: "a", label: "Open", value: 3 },
          { key: "b", label: "Closed", value: 2, tone: "var(--t-intent-ok)" },
          { key: "c", label: "Draft", value: 1 },
        ]}
      />,
    );
    const segs = [...container.querySelectorAll<HTMLElement>(".t-dist__seg")];
    const keys = [...container.querySelectorAll<HTMLElement>(".t-dist__key")];
    // backgroundColor, not the shorthand: the hover wash in states.css is a background image.
    expect(segs.map((s) => s.style.backgroundColor)).toEqual([
      "var(--t-series-1)",
      "var(--t-intent-ok)",
      "var(--t-series-3)",
    ]);
    expect(keys.map((k) => k.style.background)).toEqual(segs.map((s) => s.style.backgroundColor));
    expect(segs.map((s) => s.dataset.pattern)).toEqual(["1", "2", "3"]);
    expect(keys.map((k) => k.dataset.pattern)).toEqual(["1", "2", "3"]);
  });

  it("hatches the band when no part was measured", () => {
    const { container } = render(
      <Distribution label="States" parts={[{ key: "a", label: "Open", value: undefined }]} />,
    );
    expect(container.querySelector(".t-dist")).toHaveAttribute("data-state", "unmeasured");
    expect(container.querySelector(".t-dist__band")).toHaveClass("t-chart-hatch");
  });
});

describe("not measured in German", () => {
  it("uses the catalogue term in the chart, the table and the caption", () => {
    const unmeasured = de["primitives.meter.unmeasured"];
    const { container } = renderInGerman(
      <div>
        <BarChart label="Coverage" bars={[{ key: "a", label: "Core", value: null }]} />
        <DateHistogram label="Records" events={[{ date: "2026-01-04" }]} unmeasured={["2026-01"]} />
        <ShareBar label="Mix" parts={[{ key: "a", value: null }]} />
      </div>,
    );
    expect(container).toHaveTextContent(unmeasured);
    expect(container).toHaveTextContent(
      de["primitives.histogram.unmeasured"].replace("{{count}}", "1"),
    );
    expect(screen.getByRole("img", { name: `Mix: ${unmeasured}` })).toBeInTheDocument();
    expect(unmeasured).not.toBe(NOT_MEASURED);
  });
});
