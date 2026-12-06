import {
  forwardRef,
  type Ref,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { type DomProps, mergeClassNames, useMergedRef } from "../../component-dom";

/**
 * One tooltip for every `title` inside the app, and one a keyboard can reach.
 *
 * The browser's own tooltip appears after a second or two, in a font nobody
 * chose, and never on keyboard focus: a reader who tabs to an icon button gets
 * no explanation at all. This layer replaces it. It shows after 350 ms on
 * hover and at once on keyboard focus, in the app's own type, placed inside
 * the window, and goes away on Escape.
 *
 * It is mounted once (the AppShell does) and listens on the document rather
 * than being wrapped around each control: every `title` in the tree — an
 * IconButton's label included — gets it without its author knowing this
 * exists. The `title` is held aside while the pointer or the keyboard is on
 * the control, which keeps the browser's own tooltip from appearing beside it,
 * and is put back when both have left. The attribute stays React's: a title the
 * app removes or changes in between is never brought back, and the next tooltip
 * reads what the control carries then.
 */

/** What the anchor occupies on screen. */
export type TipBox = { left: number; top: number; width: number; height: number };

/** Where the tooltip ends up, and which way its arrow points. */
export type TipPlacement = {
  left: number;
  top: number;
  /** "top" means above the anchor; the arrow then points down. */
  pos: "top" | "bottom";
  /** Where the arrow sits along the tooltip's own width. */
  arrow: number;
};

/** The gap between anchor and tooltip. */
const GAP = 8;
/** How close to a window edge the tooltip may come. */
const EDGE = 6;
/** How close to the tooltip's own corner the arrow may come. */
const ARROW_INSET = 10;

/**
 * Centred above the anchor, flipped below when there is no room above, and
 * never past a window edge.
 *
 * The arrow is computed after the clamping, not before: once the tooltip has
 * been pushed sideways to stay on screen, an arrow at its own centre points at
 * empty space. It stays with the anchor instead, which is what makes a clamped
 * tooltip still say what it belongs to.
 */
export function placeTooltip(
  anchor: TipBox,
  tip: { width: number; height: number },
  view: { width: number; height?: number },
): TipPlacement {
  const roomAbove = anchor.top - tip.height - GAP >= EDGE;
  const pos: "top" | "bottom" = roomAbove ? "top" : "bottom";
  const top = pos === "top" ? anchor.top - tip.height - GAP : anchor.top + anchor.height + GAP;

  const centred = anchor.left + anchor.width / 2 - tip.width / 2;
  const left = Math.max(EDGE, Math.min(centred, view.width - tip.width - EDGE));

  const arrowAt = anchor.left + anchor.width / 2 - left;
  const arrow = Math.max(ARROW_INSET, Math.min(tip.width - ARROW_INSET, arrowAt));

  return { left: Math.round(left), top: Math.round(top), pos, arrow: Math.round(arrow) };
}

/**
 * How long to wait before showing. Nothing for the keyboard: a reader who
 * tabbed to a control asked for it. A mouse waits, so that crossing the screen
 * does not light up every control on the way.
 */
export function tooltipDelay(byKeyboard: boolean): number {
  return byKeyboard ? 0 : 350;
}

type Shown = {
  text: string;
  /**
   * Null until the rendered tooltip has been measured. The tooltip waits at the
   * window's corner, hidden, so its size is its own and not what an edge left of it.
   */
  place: TipPlacement | null;
  /**
   * False while the tooltip is only on screen to be measured. It has to exist
   * before it can be sized and be sized before it can be placed; during that
   * time it is hidden from sight AND from the accessibility tree, or the text
   * would be announced during the very delay that keeps it from showing.
   */
  ready: boolean;
};

const UNPLACED: TipPlacement = { left: 0, top: 0, pos: "top", arrow: 0 };

function samePlace(a: TipPlacement | null, b: TipPlacement): boolean {
  return !!a && a.left === b.left && a.top === b.top && a.pos === b.pos && a.arrow === b.arrow;
}

/** A control whose `title` is held aside, and that title. */
type Held = { node: HTMLElement; title: string | null };

/**
 * Reads the text and takes the `title` away until `restore`. "" for a node that
 * has neither, which tells a click on empty space from a control with nothing to say.
 */
function claim(node: HTMLElement, held: Held[]): string {
  const known = held.find((h) => h.node === node);
  if (known) return known.title ?? node.dataset.tip ?? "";
  const title = node.getAttribute("title");
  if (title !== null) node.removeAttribute("title");
  held.push({ node, title });
  return title ?? node.dataset.tip ?? "";
}

/** Gives a held `title` back, unless the app has set one of its own since. */
function restore({ node, title }: Held): void {
  if (title !== null && !node.hasAttribute("title")) node.setAttribute("title", title);
}

function anchorOf(event: Event, held: Held[]): HTMLElement | null {
  const target = event.target;
  if (!(target instanceof Element)) return null;
  const near = target.closest<HTMLElement>("[title],[data-tip]");
  // A held control has no `title` while it is held, so `closest` would pass over it to an
  // outer one; the innermost held control around the target counts, unless `near` is inside it.
  let inner: HTMLElement | null = null;
  for (const { node } of held) {
    if (node.contains(target) && (!inner || inner.contains(node))) inner = node;
  }
  if (inner && !(near && inner.contains(near))) return inner;
  return near;
}

function hovered(node: HTMLElement): boolean {
  try {
    return node.matches(":hover");
  } catch {
    return false;
  }
}

function byKeyboard(node: HTMLElement): boolean {
  try {
    return node.matches(":focus-visible");
  } catch {
    // An engine without :focus-visible: focus that is not a click counts as the keyboard's.
    return true;
  }
}

/**
 * The document's tooltip. Render it once, near the root.
 *
 * A control whose tooltip only repeats its accessible name (an IconButton's
 * label) is not pointed at it through `aria-describedby`: a screen reader
 * would read the same words twice. Any other tooltip describes its control.
 */
export const TooltipLayer = forwardRef(TooltipLayerRender);

function TooltipLayerRender(
  { className, id: givenId, ...rest }: DomProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const generated = `t-tip-${useId().replace(/:/g, "")}`;
  const id = givenId ?? generated;
  const [shown, setShown] = useState<Shown | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useMergedRef(tipRef, forwardedRef);
  const timer = useRef<number | null>(null);
  const anchor = useRef<HTMLElement | null>(null);
  const held = useRef<Held[]>([]);
  const frame = useRef<number | null>(null);

  /**
   * Measures the rendered tooltip and its control now and places it. Runs after
   * React has committed the text (a layout effect), never inside the timer: with
   * the keyboard's delay of 0 the timer can fire before the tooltip exists, and a
   * size of 0 by 0 put it against the window's edge, one letter per line. It runs
   * again whenever either box changes size, and when an animation or transition
   * ends, because a control inside a sheet that slides in moves without resizing.
   */
  const place = useCallback(function placeNow() {
    const tip = tipRef.current;
    const node = anchor.current;
    if (!tip || !node || !node.isConnected) return;
    const box = node.getBoundingClientRect();
    // Layout sizes, not the bounding box: the entrance animation scales the tooltip.
    const size = { width: tip.offsetWidth, height: tip.offsetHeight };
    const next = placeTooltip(
      { left: box.left, top: box.top, width: box.width, height: box.height },
      size,
      { width: window.innerWidth, height: window.innerHeight },
    );
    setShown((current) =>
      current && current.ready && !samePlace(current.place, next)
        ? { ...current, place: next }
        : current,
    );
    // Not laid out yet (no size): try again on the next frame.
    if ((!size.width || !size.height) && typeof requestAnimationFrame === "function") {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(() => {
        frame.current = null;
        const again = tipRef.current;
        if (again && again.offsetWidth && again.offsetHeight) placeNow();
      });
    }
  }, []);

  const ready = shown?.ready ?? false;
  const text = shown?.text;
  useLayoutEffect(() => {
    if (ready) place();
  }, [ready, text, place]);

  useEffect(() => {
    if (!ready) return;
    const tip = tipRef.current;
    const node = anchor.current;
    const replace = () => place();
    const settled = (event: Event) => {
      if (event.target !== tipRef.current) place();
    };
    const observer = typeof ResizeObserver === "function" ? new ResizeObserver(replace) : undefined;
    if (tip) observer?.observe(tip);
    if (node) observer?.observe(node);
    document.addEventListener("transitionend", settled, true);
    document.addEventListener("animationend", settled, true);
    return () => {
      observer?.disconnect();
      document.removeEventListener("transitionend", settled, true);
      document.removeEventListener("animationend", settled, true);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null;
    };
  }, [ready, text, place]);

  useEffect(() => {
    const clear = () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
    };
    const hide = () => {
      clear();
      const node = anchor.current;
      if (node?.getAttribute("aria-describedby") === id) node.removeAttribute("aria-describedby");
      anchor.current = null;
      setShown(null);
    };
    // A title goes back once neither the pointer nor the focus is on its control.
    const releaseUnless = (stays: (node: HTMLElement) => boolean) => {
      held.current = held.current.filter((h) => {
        if (stays(h.node)) return true;
        restore(h);
        return false;
      });
    };

    const arm = (node: HTMLElement, keyboard: boolean) => {
      releaseUnless((h) => h.contains(node) || h.contains(document.activeElement) || hovered(h));
      const text = claim(node, held.current);
      if (!text) return;
      clear();
      anchor.current = node;
      timer.current = window.setTimeout(() => {
        timer.current = null;
        const name = node.getAttribute("aria-label");
        if (name !== text && !node.hasAttribute("aria-describedby"))
          node.setAttribute("aria-describedby", id);
        // Placed by the layout effect once this state is on screen and has a size.
        setShown({ text, ready: true, place: null });
      }, tooltipDelay(keyboard));
      // Drawn once, unready, so it can be measured; placed when the delay is over.
      setShown({ text, ready: false, place: null });
    };

    const onOver = (event: MouseEvent) => {
      const node = anchorOf(event, held.current);
      if (!node || node === anchor.current) return;
      hide();
      arm(node, false);
    };
    const onOut = (event: MouseEvent) => {
      const to = event.relatedTarget as Node | null;
      const node = anchorOf(event, held.current);
      if (node && node === anchor.current && !node.contains(to)) hide();
      releaseUnless((h) => h.contains(to) || h.contains(document.activeElement));
    };
    const onBlur = (event: FocusEvent) => {
      hide();
      const to = event.relatedTarget as Node | null;
      // The pointer may still rest on the control; its title goes back when the pointer leaves.
      releaseUnless((h) => h.contains(to) || hovered(h));
    };
    const onFocus = (event: FocusEvent) => {
      const node = anchorOf(event, held.current);
      if (!node) return;
      hide();
      // Only for the keyboard: a click focuses too, and a tooltip on every
      // click would cover the thing just pressed.
      if (byKeyboard(node)) arm(node, true);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && anchor.current) hide();
    };

    document.addEventListener("mouseover", onOver);
    document.addEventListener("mouseout", onOut);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", onBlur);
    document.addEventListener("mousedown", hide);
    document.addEventListener("keydown", onKey);
    // Capture, because the box that scrolls is usually not the document.
    document.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      clear();
      releaseUnless(() => false);
      document.removeEventListener("mouseover", onOver);
      document.removeEventListener("mouseout", onOut);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", onBlur);
      document.removeEventListener("mousedown", hide);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, [id]);

  if (!shown) return null;
  const at = shown.place ?? UNPLACED;
  const visible = shown.ready && shown.place !== null;
  return (
    <div
      id={id}
      ref={targetRef}
      className={mergeClassNames("t-tooltip t-tooltip--layer", className)}
      role="tooltip"
      aria-hidden={!visible || undefined}
      data-ready={visible ? "yes" : "no"}
      data-pos={at.pos}
      style={
        {
          // Viewport coordinates returned by placeTooltip share the DOMRect axes.
          left: at.left,
          top: at.top,
          visibility: visible ? undefined : "hidden",
          "--t-tip-arrow": `${at.arrow}px`,
        } as CSSProperties
      }
      {...rest}
    >
      {shown.text}
    </div>
  );
}
