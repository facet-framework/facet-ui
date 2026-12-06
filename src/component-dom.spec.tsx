import { act, render } from "@testing-library/react";
import { createElement, createRef, type ReactNode } from "react";
import { exportedComponents } from "../test/exported-components";

type Fixture = {
  props?: Record<string, unknown>;
  target?: string;
  activate?: (container: HTMLElement) => void;
};

const child = "Content";
const label = "Sample";
const overlay = { open: true, title: label, children: child };
const classicOverlay = { props: { open: true, label, children: child }, target: "section.t-sheet" };
const option = { value: "a", label };

const fixtures: Record<string, Fixture> = {
  "./AppFrame": { props: { nav: [], children: child } },
  "./AppShell": { props: { top: child, children: child } },
  "./AreaBar": { props: { title: label, tabs: [option] } },
  "./Avatar": { props: { name: label } },
  "./BandChart": { props: { label, min: 0, max: 2, median: 1 } },
  "./BarChart": { props: { label, bars: [] } },
  "./Breadcrumbs": { props: { crumbs: [] } },
  "./Button": { props: { children: child, href: "/example" }, target: "a.t-btn" },
  "./CalendarHeatmap": { props: { label, days: [], from: "2026-01-01", to: "2026-01-02" } },
  "./Checkbox": { props: { label }, target: "input.t-checkbox__input" },
  "./Chip": { props: { children: child, onClick: () => undefined }, target: "button.t-chip" },
  "./Collection": { props: { state: "ready", children: child } },
  "./CollectionToolbar": { props: { queryLabel: label } },
  "./Columns": { props: { children: child } },
  "./ColorSwatches": { props: { label, options: [{ ...option, color: "black" }] } },
  "./ConfirmButton": { props: { label, onConfirm: () => true }, target: "button.t-confirm" },
  "./DataTable": {
    props: { label, columns: [], rows: [], rowKey: String },
    target: "table.t-table",
  },
  "./DateHistogram": { props: { label, events: [] } },
  "./DepthDeck": { props: { label, items: [], focus: 0, render: String } },
  "./Dialog": { props: overlay, target: "section.t-dialog" },
  "./Distribution": { props: { label, parts: [] } },
  "./ErrorSummary": { props: { items: [{ id: "x", message: label }] } },
  "./EmptyState": { props: { title: label } },
  "./Field": { props: { label, children: (id: string) => <input id={id} /> } },
  "./Finding": { props: { sentence: label } },
  "./HistoryMenu": { props: { entries: [] } },
  "./HistoryNav": { props: { canBack: false, canForward: false } },
  "./Icon": { props: { name: "close" }, target: "svg.t-icon" },
  "./IconButton": { props: { icon: "close", label }, target: "button.t-btn" },
  "./LineChart": { props: { label, categories: ["One"], series: [] } },
  "./ListRow": { props: { title: label, href: "/row" }, target: "a.t-list-row" },
  "./MasterDetail": { props: { list: child, detail: child } },
  "./Menu": { props: { label, groups: [] } },
  "./MenuButton": { props: { children: label, groups: [] }, target: ".t-menubtn > .t-btn" },
  "./Meter": { props: { label, value: 0.5 } },
  "./Metric": { props: { label, value: 1 } },
  "./MobileTabBar": { props: { items: [] } },
  "./MoreSheet": { props: { ...overlay, items: [] }, target: "section.t-sheet" },
  "./NavBar": { props: { items: [] } },
  "./OverviewLayout": { props: { title: label } },
  "./Pagination": { props: { total: 25 } },
  "./Pyramid": { props: { label, layers: [] } },
  "./RingMeter": { props: { label, value: 0.5 } },
  "./SearchField": { props: { label }, target: "input[type=search]" },
  "./Section": { props: { title: label, children: child } },
  "./Segment": { props: { label, options: [option] }, target: '[role="radiogroup"]' },
  "./Select": { props: { options: [option] }, target: ".t-selectbox > button.t-select" },
  "./ShareBar": { props: { label, parts: [] } },
  "./SettingsLayout": { props: { title: label, nav: child } },
  "./SettingsNav": { props: { items: [] } },
  "./SettingsGroup": { props: { children: child } },
  "./SettingRow": { props: { label, control: child } },
  "./Sheet": { props: overlay, target: "section.t-sheet" },
  "./SortHint": { props: { label, dir: "asc" } },
  "./Sparkline": { props: { label, values: [0, 1] } },
  "./Sunburst": { props: { label, nodes: [{ key: "a", label, value: 1 }] } },
  "./Surface": { props: { children: child } },
  "./Switch": { props: { label, hint: "Hint" }, target: "button.t-switch" },
  "./TabPanel": { props: { id: "panel", tabKey: "a", labelledBy: "tab", children: child } },
  "./Tabs": { props: { label, items: [option] } },
  "./Timeline": { props: { label, items: [] } },
  "./Toast": { props: { children: child, duration: null } },
  "./ToastRegion": { target: ".t-toast-region" },
  "./Toolbar": { props: { label, children: child } },
  "./TooltipLayer": {
    target: ".t-tooltip--layer",
    activate: (container) => {
      const trigger = document.createElement("button");
      trigger.title = "Hint";
      container.appendChild(trigger);
      act(() => trigger.focus());
    },
  },
  "./Treemap": { props: { label, items: [] } },

  "./primitives/Bar": { props: { label, value: 1, total: 2 } },
  "./primitives/BarControl": { props: { label, value: 1, total: 2 } },
  "./primitives/Blind": classicOverlay,
  "./primitives/BlindControl": classicOverlay,
  "./primitives/Button": { props: { children: child } },
  "./primitives/ButtonControl": { props: { children: child } },
  "./primitives/Counter": { props: { value: 1, animate: false } },
  "./primitives/CounterControl": { props: { value: 1, animate: false } },
  "./primitives/EmptyState": { props: { headline: label } },
  "./primitives/EmptyStateControl": { props: { headline: label } },
  "./primitives/EntryCards": { props: { entries: [] } },
  "./primitives/EntryCardsControl": { props: { entries: [] } },
  "./primitives/ErrorState": { props: { error: new Error(label) } },
  "./primitives/ErrorStateControl": { props: { error: new Error(label) } },
  "./primitives/FieldRow": { props: { label, value: 1 } },
  "./primitives/FieldRowControl": { props: { label, value: 1 } },
  "./primitives/Kbd": { props: { keys: "K" } },
  "./primitives/KbdControl": { props: { keys: "K" } },
  "./primitives/SegmentBand": { props: { segments: [], label } },
  "./primitives/SegmentBandControl": { props: { segments: [], label } },
  "./primitives/Sheet": classicOverlay,
  "./primitives/SheetControl": classicOverlay,
  "./primitives/StatValue": { props: { label, value: 1 } },
  "./primitives/StatValueControl": { props: { label, value: 1 } },
};

// Functions which only supply context or place consumer-owned nodes have no public DOM target.
const noDomTarget = {
  "./TextProvider": {
    reason: "Supplies a text context and renders its children directly",
    props: {},
  },
  "./OverlayLayer": {
    reason: "Places consumer content without a wrapper and uses a private marker for portals",
    props: { portal: false, host: null, markerRef: () => undefined },
  },
};

// Read the built JavaScript entries named in the package manifest. This also covers new subpaths.
const components = exportedComponents((file) => jest.requireActual(file));
const domComponents = components.filter(({ key }) => !(key in noDomTarget));

describe("public component DOM contract", () => {
  it.each(domComponents)(
    "$key forwards and updates the props on its DOM target",
    ({ key, component }) => {
      const { props, target, activate } = fixtures[key] ?? {};
      const ref = createRef<Element>();
      const element = (suffix: string) =>
        createElement(component, {
          ...props,
          ref,
          className: `custom-${suffix}`,
          "data-consumer": suffix,
          "aria-description": suffix,
        });
      const { container, rerender, unmount } = render(element("first"));
      activate?.(container);

      const node = target ? document.querySelector(target) : container.firstElementChild;
      expect(node).toBeInstanceOf(Element);
      expect(ref.current).toBe(node);
      expect(node).toHaveClass("custom-first");
      expect(node).toHaveAttribute("data-consumer", "first");
      expect(node).toHaveAttribute("aria-description", "first");

      rerender(element("second"));
      expect(ref.current).toBe(node);
      expect(node).toHaveClass("custom-second");
      expect(node).not.toHaveClass("custom-first");
      expect(node).toHaveAttribute("data-consumer", "second");
      expect(node).toHaveAttribute("aria-description", "second");

      unmount();
      expect(ref.current).toBeNull();
    },
  );

  it.each(Object.entries(noDomTarget).map(([key, details]) => ({ key, ...details })))(
    "$key has no DOM target. $reason",
    ({ key, props }) => {
      const entry = components.find((candidate) => candidate.key === key);
      expect(entry).toBeDefined();
      if (!entry) return;
      const content: ReactNode = <span>Child</span>;
      const { container } = render(createElement(entry.component, props, content));
      expect(container).toHaveTextContent("Child");
      expect(container.children).toHaveLength(1);
      expect(container.firstElementChild).toHaveTextContent("Child");
      expect(container.firstElementChild?.tagName).toBe("SPAN");
    },
  );
});
