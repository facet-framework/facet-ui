import { deprecatedProp, useControllableValue } from "../../component-state";
import {
  forwardRef,
  type Ref,
  type ReactElement,
  type RefAttributes,
  Fragment,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { type DomProps } from "../../component-dom";
import { reducedMotion } from "../shell/motion";
import { tabId } from "./controls";

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

/** One tab of an area bar. */
export type AreaTab<V extends string = string> = {
  value: V;
  label: ReactNode;
  /** Link target with `variant="pages"`. */
  href?: string;
  /** A count after the label. */
  count?: ReactNode;
  /** A separator stands before the first tab of a new group. */
  group?: string;
};

export type AreaBarProps<V extends string = string> = DomProps & {
  /** The area's title; also the accessible name of the tab bar. */
  title: ReactNode;
  /** One line beside the title: a state, a count, a time. Announced politely when it changes. */
  meta?: ReactNode;
  /**
   * `pages` (the default): links between pages, the current one with `aria-current="page"`.
   * `tabs`: an in-page tablist with one tab stop and arrow keys; pair it with `TabPanel`.
   */
  variant?: "pages" | "tabs";
  /** @deprecated Use variant. */
  kind?: "pages" | "tabs";
  /** The active tab when controlled. */
  value?: V;
  defaultValue?: V;
  onValueChange?: (value: V) => void;
  tabs: AreaTab<V>[];
  /** @deprecated Use onValueChange. */
  onChange?: (value: V) => void;
  /** The area's one primary action, e.g. a `Button`. */
  action?: ReactNode;
  /** Only the tab bar; the title stays as its accessible name, visually hidden. */
  compact?: boolean;
  /** Id of the panel below, for `aria-controls` with `variant="tabs"`. */
  panelId?: string;
  /** Prefix of the tab ids (`tabId(idPrefix, value)`); generated when absent. */
  idPrefix?: string;
  /**
   * Key of the area: the indicator glides in from the tab last visited under the same key, so
   * a page change between tabs still reads as one motion.
   */
  area?: string;
};

/** Where the indicator stands: offset and width of the active tab, and whether it glides. */
type Indicator = { x: number; width: number; glide: boolean };

const storageKey = (area: string) => `t-area-${area}`;
/** Session storage may be blocked (private window, sandbox); the indicator then does not glide in. */
function readLast(area: string): string | null {
  try {
    return window.sessionStorage.getItem(storageKey(area));
  } catch {
    return null;
  }
}
function remember(area: string, value: string): void {
  try {
    window.sessionStorage.setItem(storageKey(area), value);
  } catch {
    // Storage blocked: no glide on the next page, no harm.
  }
}

/**
 * The head of an area with tabs: title, one meta line, one action, and the tab bar below at a
 * fixed height, so the bar stands at the same place on every tab. Only the indicator moves: it
 * glides to the active tab (transform only); a long bar scrolls the active tab into view and
 * fades the edge that hides tabs. Nothing waits for a running transition and nothing turns
 * pointer events off; every press starts the next change at once.
 */
export const AreaBar = forwardRef(AreaBarRender) as <V extends string = string>(
  props: AreaBarProps<V> & RefAttributes<HTMLDivElement>,
) => ReactElement | null;

function AreaBarRender<V extends string = string>(
  {
    title,
    meta,
    variant,
    kind: legacyKind,
    value: givenValue,
    defaultValue,
    onValueChange,
    tabs,
    onChange,
    action,
    compact,
    panelId,
    idPrefix,
    area,
    className,
    ...rest
  }: AreaBarProps<V>,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const notify = deprecatedProp("AreaBar", "onChange", "onValueChange", onValueChange, onChange);
  const [selection, setValue] = useControllableValue<V>(
    givenValue,
    defaultValue ?? tabs[0]?.value,
    notify,
  );
  const value = selection ?? tabs[0]?.value;
  const kind = deprecatedProp("AreaBar", "kind", "variant", variant, legacyKind) ?? "pages";
  const generated = useId();
  const prefix = idPrefix ?? generated;
  const titleId = `${prefix}-title`;
  const inPage = kind === "tabs";
  const barRef = useRef<HTMLDivElement & HTMLElement>(null);
  const [indicator, setIndicatorState] = useState<Indicator | null>(null);
  // The effect below runs for every new `tabs` array, usually one written inline. An unchanged
  // indicator is not set again, so the bar renders once per render of its parent.
  const placed = useRef<Indicator | null>(null);
  const setIndicator = useCallback((next: Indicator) => {
    const old = placed.current;
    if (old && old.x === next.x && old.width === next.width && old.glide === next.glide) return;
    placed.current = next;
    setIndicatorState(next);
  }, []);
  const [edges, setEdges] = useState({ start: false, end: false });
  // Compared here, not in an updater: React may render once more before it drops an update
  // whose updater returns the old state, and this runs after every render of the bar.
  const edgesSeen = useRef(edges);
  const measured = useRef(false);
  const remembered = useRef<string | null>(null);

  const measureEdges = useCallback(() => {
    const bar = barRef.current;
    if (!bar) return;
    const scrolled = bar.matches(":dir(rtl)") ? -bar.scrollLeft : bar.scrollLeft;
    const start = scrolled > 2;
    const end = scrolled + bar.clientWidth < bar.scrollWidth - 2;
    const old = edgesSeen.current;
    if (old.start === start && old.end === end) return;
    edgesSeen.current = { start, end };
    setEdges(edgesSeen.current);
  }, []);

  useLayoutEffect(() => {
    const bar = barRef.current;
    if (value === undefined) return undefined;
    const target = document.getElementById(tabId(prefix, value));
    if (!bar || !target) return undefined;
    const reduced = reducedMotion();
    const rtl = bar.matches(":dir(rtl)");
    const inlineOffset = (tab: HTMLElement) =>
      rtl ? bar.clientWidth - tab.offsetLeft - tab.offsetWidth : tab.offsetLeft;
    const to = {
      x: inlineOffset(target),
      width: target.offsetWidth,
      glide: measured.current && !reduced,
    };
    let frame = 0;
    const last = !measured.current && area ? readLast(area) : null;
    const from =
      last && last !== value && !reduced ? document.getElementById(tabId(prefix, last)) : null;
    if (from) {
      setIndicator({ x: inlineOffset(from), width: from.offsetWidth, glide: false });
      frame = window.requestAnimationFrame(() => setIndicator({ ...to, glide: true }));
    } else {
      setIndicator(to);
    }
    const key = area ? `${area}\u0000${value}` : null;
    if (area && remembered.current !== key) {
      remember(area, value);
      remembered.current = key;
    }
    // The active tab scrolls into view: at once on mount, smoothly afterwards.
    const margin = 32;
    const scrolled = rtl ? -bar.scrollLeft : bar.scrollLeft;
    const start = to.x;
    const end = start + to.width;
    let x: number | null = null;
    if (start - margin < scrolled) x = Math.max(0, start - margin);
    else if (end + margin > scrolled + bar.clientWidth) x = end + margin - bar.clientWidth;
    if (x !== null && typeof bar.scrollTo === "function") {
      bar.scrollTo({
        left: rtl ? -x : x,
        behavior: measured.current && !reduced ? "smooth" : "auto",
      });
    }
    measured.current = true;
    measureEdges();
    return () => window.cancelAnimationFrame(frame);
  }, [value, tabs, prefix, area, measureEdges, setIndicator]);

  const select = (next: V, e: MouseEvent<HTMLElement>) => {
    const tab = tabs.find((t) => t.value === next);
    if (inPage || !tab?.href) e.preventDefault();
    if (next !== value) setValue(next);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const n = tabs.length;
    const at = tabs.findIndex((t) => t.value === value);
    const rtl = e.currentTarget.matches(":dir(rtl)");
    const to =
      e.key === (rtl ? "ArrowLeft" : "ArrowRight")
        ? (at + 1) % n
        : e.key === (rtl ? "ArrowRight" : "ArrowLeft")
          ? (at - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : -1;
    if (to < 0 || !n) return;
    e.preventDefault();
    const next = tabs[to].value;
    if (next !== value) setValue(next);
    document.getElementById(tabId(prefix, next))?.focus();
  };

  const indicatorStyle = {
    "--t-indicator-x": `${indicator?.x ?? 0}px`,
    "--t-indicator-w": `${indicator?.width ?? 0}`,
    "--t-indicator-o": indicator ? 1 : 0,
  } as CSSProperties;

  const items = tabs.map((tab, i) => {
    const current = tab.value === value;
    const separator = i > 0 && !!tab.group && tab.group !== tabs[i - 1].group;
    const count =
      tab.count != null && tab.count !== "" ? (
        // The space keeps label and count apart for assistive technology.
        <>
          {" "}
          <span className="t-area-bar__count">{tab.count}</span>
        </>
      ) : null;
    const common = {
      id: tabId(prefix, tab.value),
      className: "t-area-bar__tab",
      "data-tab": tab.value,
      onClick: (e: MouseEvent<HTMLElement>) => select(tab.value, e),
    };
    return (
      <Fragment key={tab.value}>
        {separator ? (
          <span className="t-area-bar__separator" aria-hidden="true" data-testid="area-separator" />
        ) : null}
        {inPage ? (
          <button
            {...common}
            type="button"
            role="tab"
            aria-selected={current}
            aria-controls={panelId}
            tabIndex={current ? 0 : -1}
            onKeyDown={onKeyDown}
          >
            {tab.label}
            {count}
          </button>
        ) : (
          <a {...common} href={tab.href ?? "#"} aria-current={current ? "page" : undefined}>
            {tab.label}
            {count}
          </a>
        )}
      </Fragment>
    );
  });

  // The indicator comes first, so the tabs paint above it and receive every pointer event.
  const bar = (
    <>
      <span
        className="t-area-bar__indicator"
        data-testid="area-indicator"
        aria-hidden="true"
        data-glide={indicator?.glide ? "true" : "false"}
        style={indicatorStyle}
      />
      {items}
    </>
  );
  const barProps = {
    ref: barRef,
    className: "t-area-bar__tabs",
    "aria-labelledby": titleId,
    "data-edge-start": edges.start ? "true" : "false",
    "data-edge-end": edges.end ? "true" : "false",
    onScroll: measureEdges,
  };

  return (
    <div
      ref={forwardedRef}
      className={cx("t-area-bar", compact && "t-area-bar--compact", className)}
      {...rest}
    >
      {compact ? (
        <span id={titleId} className="t-sr-only">
          {title}
        </span>
      ) : (
        <div className="t-area-bar__head">
          <h1 id={titleId} className="t-area-bar__title">
            {title}
          </h1>
          {meta != null ? (
            <span className="t-meta t-area-bar__meta" role="status">
              {meta}
            </span>
          ) : null}
          <span className="t-spacer" />
          {action}
        </div>
      )}
      {inPage ? (
        <div {...barProps} role="tablist">
          {bar}
        </div>
      ) : (
        <nav {...barProps}>{bar}</nav>
      )}
    </div>
  );
}

export type TabPanelProps = DomProps & {
  /** Element id; the bar's or tabs' `panelId` points here. */
  id?: string;
  /** The active tab. A new value mounts fresh content and restarts the entry transition. */
  tabKey: string;
  /** With in-page tabs: the id of the active tab (`tabId(idPrefix, value)`). */
  labelledBy?: string;
  children?: ReactNode;
  className?: string;
};

/**
 * The content below tabs. The one tab transition lives here: opacity and a 6 px rise. Every
 * change of `tabKey` mounts a fresh element, so a second press during a running change is
 * never queued and never swallowed.
 */
export const TabPanel = forwardRef(TabPanelRender);

function TabPanelRender(
  { id, tabKey, labelledBy, children, className, ...rest }: TabPanelProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  return (
    <div
      ref={forwardedRef}
      key={tabKey}
      id={id}
      className={cx("t-tab-panel", className)}
      role={labelledBy ? "tabpanel" : undefined}
      aria-labelledby={labelledBy}
      data-tab={tabKey}
      {...rest}
    >
      {children}
    </div>
  );
}
