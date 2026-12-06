import { deprecatedProp, useControllableValue } from "../../component-state";
import {
  forwardRef,
  type Ref,
  createContext,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import {
  type DataAttributes,
  type DomProps,
  mergeClassNames,
  useMergedRef,
} from "../../component-dom";
import { useText } from "../i18n/TextProvider";
import { OverlayLayer, focusableIn, useOverlay } from "./overlayHost";
import { Icon, type IconName } from "./Icon";
import { Button, IconButton, type ButtonProps } from "./controls";

/**
 * Overlays are pure: whether they are open is a prop, and closing is a callback.
 * Focus handling and outside clicks belong to the logic layer of the app; the
 * breadcrumb's sibling list is the exception, since every page that shows one
 * needs the same search, Esc and outside press, and it still only calls back.
 *
 * A menu's keyboard is the other exception (WAI-ARIA menu button): the arrows
 * walk its items and wrap, Home and End reach the ends, and when it closes with
 * the focus inside, the focus goes back to the control that opened it instead of
 * falling to the page. Whether it is open still stays with the app.
 */

/** Which item takes the focus when a menu opens from the keyboard. */
export type MenuFocus = "first" | "last";

/**
 * Hands the opening focus to a menu that a component draws from a slot (the
 * role menu in the top bar), where the trigger cannot pass a prop.
 */
export const MenuFocusContext = createContext<MenuFocus | undefined>(undefined);

const MENU_ITEM = '[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]';

function menuItems(menu: Element | null): HTMLElement[] {
  if (!menu) return [];
  return Array.from(menu.querySelectorAll<HTMLElement>(MENU_ITEM)).filter(
    (el) => !(el as HTMLButtonElement).disabled,
  );
}

function focusItem(menu: Element | null, at: MenuFocus) {
  const items = menuItems(menu);
  items[at === "first" ? 0 : items.length - 1]?.focus();
}

/**
 * The keyboard of an open menu. Focuses the first or last item when it was
 * opened from the keyboard, and gives the focus back to the opener when it
 * closes with the focus inside it. A layout effect, so the cleanup still sees
 * the focused item before React removes the menu from the document.
 */
export function useMenuKeyboard(ref: RefObject<HTMLElement | null>, openFocus?: MenuFocus) {
  const fromContext = useContext(MenuFocusContext);
  const initial = useRef(openFocus ?? fromContext);
  useLayoutEffect(() => {
    const menu = ref.current;
    const opener = document.activeElement as HTMLElement | null;
    if (initial.current) focusItem(menu, initial.current);
    return () => {
      if (!menu || !opener || opener === document.body) return;
      if (menu.contains(document.activeElement) && !menu.contains(opener)) opener.focus();
    };
  }, [ref]);
  return (e: ReactKeyboardEvent<HTMLElement>) => {
    const items = menuItems(ref.current);
    if (!items.length) return;
    const at = items.indexOf(e.target as HTMLElement);
    let next: number | null = null;
    if (e.key === "ArrowDown") next = at < 0 ? 0 : (at + 1) % items.length;
    else if (at < 0)
      return; // a field in the menu's header keeps its other keys
    else if (e.key === "ArrowUp") next = (at - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;
    if (next == null) return;
    e.preventDefault();
    items[next].focus();
  };
}

/**
 * The control that opens a menu: Enter, Space and the arrows open it from the
 * keyboard with the focus on an item (Down and Enter the first, Up the last); a
 * pointer opens it without moving the focus. `focus` goes to the menu's
 * `openFocus` (or through `MenuFocusContext`). An arrow on the control of an
 * open menu moves into it; the menu stands beside the control in one wrapper.
 */
export function useMenuTrigger(open: boolean, onToggle?: () => void) {
  const [focus, setFocus] = useState<MenuFocus | undefined>(undefined);
  return {
    focus,
    onClick: (e: ReactMouseEvent<HTMLElement>) => {
      // A click from Enter or Space carries no pointer press (detail 0).
      setFocus(e.detail === 0 ? "first" : undefined);
      onToggle?.();
    },
    onKeyDown: (e: ReactKeyboardEvent<HTMLElement>) => {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const at: MenuFocus = e.key === "ArrowDown" ? "first" : "last";
      if (open) {
        focusItem(e.currentTarget.parentElement?.querySelector('[role="menu"]') ?? null, at);
        return;
      }
      setFocus(at);
      onToggle?.();
    },
  };
}

/**
 * The dismissal of a popup that stands beside its control in one wrapper (a menu button, a
 * select): while `open`, a press outside `boxRef` calls `onOutside` and leaves the focus where it
 * lands. The returned ref is true from a press inside the wrapper until its release; set it from
 * the wrapper's `onPointerDown`. Some browsers (WebKit, Firefox on macOS) blur the control without
 * a related target when an item of the popup is pressed, and that press must not close the popup
 * before the item's click lands.
 */
export function useOutsidePress(
  open: boolean,
  boxRef: RefObject<HTMLElement | null>,
  onOutside: () => void,
) {
  const pressing = useRef(false);
  const outside = useRef(onOutside);
  useLayoutEffect(() => {
    outside.current = onOutside;
  });
  useLayoutEffect(() => {
    if (!open) pressing.current = false;
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const box = boxRef.current;
      if (box && e.target instanceof Node && !box.contains(e.target)) {
        pressing.current = false;
        outside.current();
      }
    };
    const onUp = () => {
      pressing.current = false;
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
      // A press that was under way when the popup closed never reports its release here.
      pressing.current = false;
    };
  }, [open, boxRef]);
  return pressing;
}

export type MenuItem = {
  key: string;
  label: ReactNode;
  sub?: ReactNode;
  icon?: IconName;
  meta?: ReactNode;
  current?: boolean;
  active?: boolean;
  /** In a group with `select`, whether the item is chosen (`aria-checked`). */
  checked?: boolean;
  onSelect?: () => void;
};

/**
 * Items under one optional label. With `select`, the items are choices rather than actions:
 * `"single"` makes them `menuitemradio` (one of them checked, e.g. a role), `"multiple"` makes
 * them `menuitemcheckbox`; each says whether it is chosen with `checked`.
 */
export type MenuGroup = {
  label?: string;
  items: MenuItem[];
  select?: "single" | "multiple";
};

const ITEM_ROLE = { single: "menuitemradio", multiple: "menuitemcheckbox" } as const;

export const Menu = forwardRef(MenuRender);

function MenuRender(
  {
    label,
    labelledBy,
    groups,
    style,
    className,
    header,
    footer,
    openFocus,
    onClose,
    ...rest
  }: DomProps & {
    /** The menu's accessible name, as `aria-label`. */
    label: string;
    /** The id of a visible element that names the menu (`aria-labelledby`); it wins over `label`. */
    labelledBy?: string;
    groups: MenuGroup[];
    style?: CSSProperties;
    className?: string;
    header?: ReactNode;
    footer?: ReactNode;
    /** The item that takes the focus when the menu opens from the keyboard. */
    openFocus?: MenuFocus;
    /** Escape asks to close the menu; the focus then returns to the control that opened it. */
    onClose?: () => void;
  },
  forwardedRef: Ref<HTMLDivElement>,
) {
  const ref = useRef<HTMLDivElement>(null);
  const targetRef = useMergedRef(ref, forwardedRef);
  const onMenuKeys = useMenuKeyboard(ref, openFocus);
  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key === "Escape" && onClose) {
      // Handled here, so an Escape inside a dialog around the menu closes only the menu.
      e.preventDefault();
      onClose();
      return;
    }
    onMenuKeys(e);
  };
  const hasItems = groups.some((g) => g.items.length > 0);
  const body = groups.map((g, gi) => (
    <div key={gi} role="group" aria-label={g.label}>
      {g.label ? <div className="t-menu-label">{g.label}</div> : null}
      {g.items.map((it) => (
        <button
          key={it.key}
          type="button"
          role={g.select ? ITEM_ROLE[g.select] : "menuitem"}
          className="t-menu-item"
          aria-checked={g.select ? !!it.checked : undefined}
          aria-current={it.current || undefined}
          data-active={it.active || undefined}
          onClick={it.onSelect}
        >
          {it.icon ? <Icon name={it.icon} size={16} /> : null}
          <span style={{ display: "flex", flexDirection: "column", minWidth: 0, flex: 1 }}>
            <span className="t-wrap">{it.label}</span>
            {it.sub ? <span className="t-meta t-wrap">{it.sub}</span> : null}
          </span>
          {it.meta ? <span className="t-meta">{it.meta}</span> : null}
        </button>
      ))}
    </div>
  ));
  // A menu owns menu items and nothing else: a header (a search field) or a footer (a status
  // line) stands beside the element with the role, never inside it, and a menu without any
  // item has no role to promise.
  const name = labelledBy ? { "aria-labelledby": labelledBy } : { "aria-label": label };
  const menuProps = hasItems ? { role: "menu", ...name, tabIndex: -1 } : { tabIndex: -1 };
  const frame = `t-popover t-float ${className ?? ""}`;
  /* The keys of the whole popover, header fields included, belong to its one handler. */
  /* eslint-disable jsx-a11y/no-static-element-interactions */
  if (header == null && footer == null) {
    return (
      <div
        ref={targetRef}
        className={frame}
        style={style}
        onKeyDown={onKeyDown}
        {...menuProps}
        {...rest}
      >
        {body}
      </div>
    );
  }
  return (
    <div ref={targetRef} className={frame} style={style} onKeyDown={onKeyDown} {...rest}>
      {header}
      <div {...menuProps}>{body}</div>
      {footer}
    </div>
  );
  /* eslint-enable jsx-a11y/no-static-element-interactions */
}

export type MenuButtonProps = Omit<ButtonProps, "onClick" | "href" | "pressed" | "children"> & {
  /** The visible label of the button, e.g. the current choice. */
  children: ReactNode;
  /** The menu's accessible name. Without it the button names the menu (`aria-labelledby`). */
  menuLabel?: string;
  groups: MenuGroup[];
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Which edge of the button the menu lines up with; `end` for a button at the end of a bar. */
  align?: "start" | "end";
};

/**
 * A button that opens a `Menu` below it (WAI-ARIA menu button). The button carries
 * `aria-haspopup="menu"` and `aria-expanded`; Enter, Space and ArrowDown open the menu on its
 * first item, ArrowUp on its last, and a pointer opens it without moving the focus.
 *
 * Escape, Tab, a press outside and a pick close it, from the button and from the menu alike:
 * Escape and a pick leave the focus on the button, Tab moves on to the control after it and
 * Shift+Tab back to the button. In a `select: "multiple"` group a pick toggles one item and the
 * menu stays open, so several items can be ticked in a row; actions and `select: "single"`
 * close it. Whether it is open is the app's when it passes `open`.
 */
export const MenuButton = forwardRef(MenuButtonRender);

function MenuButtonRender(
  {
    children,
    menuLabel,
    groups,
    open: givenOpen,
    defaultOpen = false,
    onOpenChange,
    align = "start",
    iconAfter = "chevronDown",
    className,
    onKeyDown,
    ...rest
  }: MenuButtonProps,
  forwardedRef: Ref<HTMLButtonElement>,
) {
  const [open, setOpen] = useControllableValue(givenOpen, defaultOpen, onOpenChange);
  const buttonId = useId();
  const boxRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const targetRef = useMergedRef(buttonRef, forwardedRef);
  const keys = useMenuTrigger(open, () => setOpen(!open));
  // Set while Tab moves the focus out of the menu itself, so the blur of that move does not close
  // the menu a second time and `onOpenChange(false)` is reported once. It covers that one move
  // only: a consumer that keeps the menu open still gets every later request to close.
  const tabbing = useRef(false);
  // A press outside the button and its menu closes the menu and leaves the focus where it lands.
  const pressingRef = useOutsidePress(open, boxRef, () => setOpen(false));
  const close = () => {
    pressingRef.current = false;
    setOpen(false);
  };
  const pick = (item: MenuItem, keepOpen: boolean) => () => {
    item.onSelect?.();
    if (keepOpen) return;
    close();
    buttonRef.current?.focus();
  };
  return (
    // Tab and the focus leaving belong to the button and its menu together, not to one control.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <span
      ref={boxRef}
      className="t-menubtn"
      data-align={align}
      onPointerDown={() => {
        if (open) pressingRef.current = true;
      }}
      onKeyDown={(e) => {
        const box = boxRef.current;
        const button = buttonRef.current;
        if (!open || !box || !button) return;
        const onButton = e.target === button;
        // Escape on the button closes a menu opened by a pointer; in the menu, Menu handles it.
        if (e.key === "Escape" && onButton) {
          e.preventDefault();
          close();
          return;
        }
        // Shift+Tab from the button: the browser moves back, and the blur closes the menu.
        if (e.key !== "Tab" || (e.shiftKey && onButton)) return;
        // Otherwise Tab leaves as if from the button: to the control after it, or from an item
        // with Shift to the button. The menu's items are not stops of the page's Tab order.
        e.preventDefault();
        const stops = focusableIn(document.body).filter((el) => el === button || !box.contains(el));
        const next = e.shiftKey ? button : stops[stops.indexOf(button) + 1];
        close();
        tabbing.current = true;
        try {
          (next ?? button).focus();
        } finally {
          tabbing.current = false;
        }
      }}
      onBlur={(e) => {
        // The focus leaving the button and its menu closes the menu, unless a press inside it is
        // under way.
        if (!open || pressingRef.current || tabbing.current) return;
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) close();
      }}
    >
      <Button
        ref={targetRef as Ref<HTMLButtonElement>}
        id={buttonId}
        className={className}
        iconAfter={iconAfter}
        aria-haspopup="menu"
        aria-expanded={open}
        {...rest}
        onClick={keys.onClick}
        onKeyDown={(e) => {
          onKeyDown?.(e);
          if (!e.defaultPrevented) keys.onKeyDown(e);
        }}
      >
        {children}
      </Button>
      {open ? (
        <MenuFocusContext.Provider value={keys.focus}>
          <Menu
            label={menuLabel ?? ""}
            labelledBy={menuLabel ? undefined : (rest.id ?? buttonId)}
            onClose={close}
            groups={groups.map((g) => ({
              ...g,
              items: g.items.map((it) => ({ ...it, onSelect: pick(it, g.select === "multiple") })),
            }))}
          />
        </MenuFocusContext.Provider>
      ) : null}
    </span>
  );
}

type DismissibleOverlayProps = {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** @deprecated Use onOpenChange. */
  onClose?: () => void;
  /** Whether pressing the scrim requests dismissal. Defaults to true. */
  closeOnScrimClick?: boolean;
  /** Whether to show the dismiss button in the header. Defaults to true. */
  showCloseButton?: boolean;
  scrimProps?: DataAttributes &
    Omit<HTMLAttributes<HTMLDivElement>, "children" | "dangerouslySetInnerHTML">;
};

function useDismissal(
  name: string,
  {
    open: givenOpen,
    defaultOpen = false,
    onOpenChange,
    onClose: legacyClose,
  }: DismissibleOverlayProps,
) {
  const notify = deprecatedProp(
    name,
    "onClose",
    "onOpenChange",
    onOpenChange,
    legacyClose && (() => legacyClose()),
  );
  const [open, setOpen] = useControllableValue(givenOpen, defaultOpen, notify);
  const dismiss = givenOpen === undefined || notify ? () => setOpen(false) : undefined;
  return { open, dismiss };
}

function renderScrim(props: DismissibleOverlayProps["scrimProps"], dismiss?: () => void) {
  const { className, onClick, ...rest } = props ?? {};
  return (
    <div
      className={mergeClassNames("t-scrim", className)}
      aria-hidden="true"
      {...rest}
      onClick={
        onClick || dismiss
          ? (event) => {
              onClick?.(event);
              if (!event.defaultPrevented) dismiss?.();
            }
          : undefined
      }
    />
  );
}

export type SheetProps = DomProps &
  DismissibleOverlayProps & {
    side?: "right" | "bottom" | "full";
    title: ReactNode;
    meta?: ReactNode;
    actions?: ReactNode;
    footer?: ReactNode;
    children: ReactNode;
    /**
     * Modal (the default): a scrim covers the page, the focus moves in and stays inside, Esc
     * closes, and the focus returns to the trigger. Without it the page behind stays usable
     * (e.g. a docked side panel) and nothing is trapped.
     */
    modal?: boolean;
    width?: number;
  };

/**
 * A panel from the edge. It renders into the overlay host of its palette root, so a sheet
 * opened inside a scrolled or transformed panel still covers the viewport.
 */
export const Sheet = forwardRef(SheetRender);

function SheetRender(
  {
    open: givenOpen,
    defaultOpen,
    onOpenChange,
    side = "right",
    title,
    meta,
    actions,
    footer,
    children,
    onClose,
    closeOnScrimClick = true,
    showCloseButton = true,
    scrimProps,
    modal = true,
    width,
    className,
    ...rest
  }: SheetProps,
  forwardedRef: Ref<HTMLElement>,
) {
  const { t } = useText();
  const titleId = useId();
  const { open, dismiss } = useDismissal("Sheet", {
    open: givenOpen,
    defaultOpen,
    onOpenChange,
    onClose,
  });
  const { markerRef, host, shown, ref, onKeyDown } = useOverlay(open, dismiss, {
    modal,
    portal: true,
  });
  const targetRef = useMergedRef(ref, forwardedRef);
  if (!open) return null;
  return (
    <OverlayLayer markerRef={markerRef} host={host} portal>
      {shown ? (
        <>
          {modal ? renderScrim(scrimProps, closeOnScrimClick ? dismiss : undefined) : null}
          {/* Esc and the Tab trap belong to the overlay as a whole, not to one control. */}
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
          <section
            ref={targetRef}
            className={mergeClassNames(`t-sheet t-sheet--${side}`, className)}
            role={modal ? "dialog" : "complementary"}
            aria-modal={modal || undefined}
            aria-labelledby={titleId}
            tabIndex={-1}
            style={width && side === "right" ? { width } : undefined}
            onKeyDown={onKeyDown}
            {...rest}
          >
            {side === "bottom" ? <div className="t-sheet__grip" aria-hidden="true" /> : null}
            <header className="t-sheet__head">
              <div className="t-stack" style={{ gap: 2, flex: 1, minWidth: 0 }}>
                <h2 id={titleId} className="t-h3 t-wrap t-overlay__title">
                  {title}
                </h2>
                {meta ? <span className="t-meta t-wrap">{meta}</span> : null}
              </div>
              {actions}
              {showCloseButton && dismiss ? (
                <IconButton icon="close" label={t("primitives.overlay.close")} onClick={dismiss} />
              ) : null}
            </header>
            <div className="t-sheet__body">{children}</div>
            {footer ? <footer className="t-sheet__foot">{footer}</footer> : null}
          </section>
        </>
      ) : null}
    </OverlayLayer>
  );
}

export type DialogProps = DomProps &
  DismissibleOverlayProps & {
    title: ReactNode;
    children: ReactNode;
    footer?: ReactNode;
    /** Add a scrim and contain focus. Defaults to true for a floating dialog. */
    modal?: boolean;
    /** In the page flow instead of an overlay: no scrim, no focus trap (patterns, stories). */
    inline?: boolean;
  };

/**
 * A centred dialog. Opening moves the focus in (an element with `data-autofocus` or
 * `autoFocus` first), Tab stays inside, Esc and the scrim request dismissal, and the
 * focus returns to the control that opened it.
 */
export const Dialog = forwardRef(DialogRender);

function DialogRender(
  {
    open: givenOpen,
    defaultOpen,
    onOpenChange,
    title,
    children,
    footer,
    onClose,
    inline,
    modal: givenModal = true,
    closeOnScrimClick = true,
    showCloseButton = true,
    scrimProps,
    className,
    ...rest
  }: DialogProps,
  forwardedRef: Ref<HTMLElement>,
) {
  const { t } = useText();
  const titleId = useId();
  const layered = !inline;
  const modal = layered && givenModal;
  const { open, dismiss } = useDismissal("Dialog", {
    open: givenOpen,
    defaultOpen,
    onOpenChange,
    onClose,
  });
  const { markerRef, host, shown, ref, onKeyDown } = useOverlay(open, dismiss, {
    modal,
    portal: layered,
  });
  const targetRef = useMergedRef(ref, forwardedRef);
  if (!open) return null;
  return (
    <OverlayLayer markerRef={markerRef} host={host} portal={layered}>
      {shown ? (
        <>
          {modal ? renderScrim(scrimProps, closeOnScrimClick ? dismiss : undefined) : null}
          {/* Esc and the Tab trap belong to the overlay as a whole, not to one control. */}
          {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
          <section
            ref={targetRef}
            className={mergeClassNames(
              inline ? "t-dialog t-dialog--inline t-float" : "t-dialog t-float",
              className,
            )}
            role="dialog"
            aria-modal={modal || undefined}
            aria-labelledby={titleId}
            tabIndex={-1}
            onKeyDown={modal ? onKeyDown : undefined}
            {...rest}
          >
            <header className="t-sheet__head">
              <h2 id={titleId} className="t-h3 t-overlay__title" style={{ flex: 1 }}>
                {title}
              </h2>
              {showCloseButton && dismiss ? (
                <IconButton icon="close" label={t("primitives.overlay.close")} onClick={dismiss} />
              ) : null}
            </header>
            <div className="t-sheet__body">{children}</div>
            {footer ? <footer className="t-sheet__foot">{footer}</footer> : null}
          </section>
        </>
      ) : null}
    </OverlayLayer>
  );
}

export const Tooltip = forwardRef(TooltipRender);

function TooltipRender(
  {
    children,
    style,
    className,
    ...rest
  }: DomProps & { children: ReactNode; style?: CSSProperties },
  forwardedRef: Ref<HTMLSpanElement>,
) {
  return (
    <span
      ref={forwardedRef}
      className={mergeClassNames("t-tooltip", className)}
      role="tooltip"
      style={style}
      {...rest}
    >
      {children}
    </span>
  );
}

/* Breadcrumbs ------------------------------------------------------------ */

export type Crumb = {
  key: string;
  label: ReactNode;
  href?: string;
  onClick?: () => void;
  /** Siblings reachable from this segment's caret. */
  siblings?: MenuItem[];
  mono?: boolean;
};

/** The words a sibling is found by: its key, and its label where that is text. */
function siblingText(it: MenuItem): string {
  return typeof it.label === "string" ? `${it.key} ${it.label}` : it.key;
}

/** The siblings whose text holds every word of `query`, in their order. */
export function filterSiblings(items: MenuItem[], query: string): MenuItem[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return items;
  return items.filter((it) => {
    const text = siblingText(it).toLowerCase();
    return words.every((w) => text.includes(w));
  });
}

/**
 * Every segment is a place. The last one is the current page and not a link;
 * a segment without `href` or `onClick` is plain text, never a dead button.
 * A segment with siblings carries a caret that opens them (`openKey`).
 *
 * The open list has a search field: typing filters the siblings, Enter opens
 * the first hit, ArrowDown moves to the list. Esc or a press outside the list
 * calls `onClose`; the caret then holds the focus again after Esc. The query
 * is the container's (`query`, `onQuery`) when it passes one, so a list it
 * restores comes back as it was; otherwise the list keeps its own.
 *
 */
export const Breadcrumbs = forwardRef(BreadcrumbsRender);

function BreadcrumbsRender(
  {
    crumbs,
    openKey,
    onToggleSiblings,
    query,
    onQuery,
    onClose,
    className,
    ...rest
  }: DomProps & {
    crumbs: Crumb[];
    openKey?: string | null;
    onToggleSiblings?: (key: string) => void;
    query?: string;
    onQuery?: (query: string) => void;
    onClose?: () => void;
  },
  forwardedRef: Ref<HTMLElement>,
) {
  const { t } = useText();
  // A list the container does not hold keeps its own search, which starts
  // empty each time a list opens: it belongs to the key it was typed under.
  const [own, setOwn] = useState<{ key: string | null | undefined; query: string }>({
    key: null,
    query: "",
  });
  const openRef = useRef<HTMLSpanElement>(null);
  const q = query ?? (own.key === openKey ? own.query : "");
  const setQuery = onQuery ?? ((next: string) => setOwn({ key: openKey, query: next }));
  const open = openKey != null && crumbs.some((c) => c.key === openKey && c.siblings?.length);
  // The list opens to be searched: its field takes the focus.
  useEffect(() => {
    if (open) openRef.current?.querySelector<HTMLInputElement>("input")?.focus();
  }, [open, openKey]);
  // A press anywhere outside the open list closes it; Esc closes it and hands
  // the focus back to its caret.
  useEffect(() => {
    if (!open || !onClose) return;
    const onDown = (e: PointerEvent) => {
      const box = openRef.current;
      if (box && e.target instanceof Node && !box.contains(e.target)) onClose();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const caret = openRef.current?.querySelector<HTMLElement>(".t-crumbs__caret");
      onClose();
      caret?.focus();
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <nav
      ref={forwardedRef}
      className={mergeClassNames("t-crumbs", className)}
      aria-label={t("primitives.crumbs.label")}
      {...rest}
    >
      <ol>
        {crumbs.map((c, i) => {
          const last = i === crumbs.length - 1;
          const isOpen = openKey === c.key;
          const hits = isOpen && c.siblings ? filterSiblings(c.siblings, q) : [];
          return (
            <li key={c.key}>
              {last ? (
                <span aria-current="page" className={c.mono ? "t-mono" : undefined}>
                  {c.label}
                </span>
              ) : c.href ? (
                <a href={c.href} className={c.mono ? "t-mono" : undefined}>
                  {c.label}
                </a>
              ) : c.onClick ? (
                <button type="button" onClick={c.onClick} className={c.mono ? "t-mono" : undefined}>
                  {c.label}
                </button>
              ) : (
                // A segment that leads nowhere is not offered as a button.
                <span className={c.mono ? "t-mono t-crumbs__text" : "t-crumbs__text"}>
                  {c.label}
                </span>
              )}
              {c.siblings && c.siblings.length ? (
                <span ref={isOpen ? openRef : undefined} className="t-crumbs__anchor">
                  <button
                    type="button"
                    className="t-crumbs__caret"
                    aria-label={t("primitives.crumbs.showSiblings")}
                    aria-expanded={isOpen}
                    data-testid={`crumb-caret-${c.key}`}
                    onClick={() => onToggleSiblings?.(c.key)}
                  >
                    <Icon name="chevronDown" size={12} />
                  </button>
                  {isOpen ? (
                    <Menu
                      label={t("primitives.crumbs.siblings")}
                      className="t-crumbs__menu"
                      groups={[{ items: hits }]}
                      style={{ insetBlockStart: 26, insetInlineStart: -12 }}
                      header={
                        <div className="t-crumbs__find">
                          <label className="t-search">
                            <Icon name="search" size={14} />
                            <input
                              type="search"
                              aria-label={t("primitives.crumbs.filter")}
                              placeholder={t("primitives.crumbs.filter")}
                              value={q}
                              onChange={(e) => setQuery(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  hits[0]?.onSelect?.();
                                } else if (e.key === "ArrowDown") {
                                  e.preventDefault();
                                  openRef.current
                                    ?.querySelector<HTMLElement>('[role="menuitem"]')
                                    ?.focus();
                                }
                              }}
                            />
                          </label>
                        </div>
                      }
                      footer={
                        hits.length ? null : (
                          <div className="t-menu-label" role="status">
                            {t("primitives.crumbs.noMatch")}
                          </div>
                        )
                      }
                    />
                  ) : null}
                </span>
              ) : null}
              {!last ? (
                <span className="t-crumbs__sep" aria-hidden="true">
                  /
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
