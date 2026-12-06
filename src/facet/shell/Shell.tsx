import { forwardRef, type Ref, useEffect, useId, useRef, type ReactNode } from "react";
import { type DomProps, mergeClassNames, useMergedRef } from "../../component-dom";
import { useHeightVar } from "./bars";
import { TooltipLayer } from "../primitives/tooltip";
import { Dot, IconButton, Kbd } from "../primitives/controls";
import { Icon } from "../primitives/Icon";
import { useText } from "../i18n/TextProvider";
import { ModeSwitch, type ModeSwitchProps } from "./mode";

export type AppShellProps = DomProps & {
  top: ReactNode;
  nav?: ReactNode;
  tabbar?: ReactNode;
  children: ReactNode;
  overlay?: ReactNode;
  chat?: ReactNode;
  /** Without a theme the shell inherits the palette of its ancestor. */
  theme?: {
    theme: "facet";
    mode: "dark" | "light";
  };
  /** Mobile layout: no nav bar, a tab bar at the bottom. */
  mobile?: boolean;
  /** Focus mode: a wide page in larger type; what has neither pointer nor focus blurs. */
  focus?: boolean;
  /** Reduced: nothing in the shell animates or transitions. */
  reducedMotion?: boolean;
  /**
   * A modal overlay is open (the palette): the bars, the page, the tab bar and
   * the chat are inert — neither focusable nor read — until it closes.
   */
  modal?: boolean;
};

export const AppShell = forwardRef(AppShellRender);

function AppShellRender(
  {
    top,
    nav,
    tabbar,
    children,
    overlay,
    chat,
    theme,
    mobile,
    focus,
    reducedMotion,
    modal,
    className,
    ...rest
  }: AppShellProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  // The head's real height, for everything that sticks or lands below it.
  const shell = useRef<HTMLDivElement>(null);
  const targetRef = useMergedRef(shell, forwardedRef);
  const head = useRef<HTMLDivElement>(null);
  useHeightVar("--t-layout-chrome-height", head, shell, mobile);
  return (
    <div
      ref={targetRef}
      className={mergeClassNames("t-app t-shell", className)}
      data-testid="app-shell"
      data-t-theme={theme?.theme}
      data-t-mode={theme?.mode}
      data-layout={mobile ? "mobile" : "desktop"}
      data-focus={focus ? "on" : undefined}
      data-motion={reducedMotion ? "reduced" : undefined}
      {...rest}
    >
      <div className="t-shell__head" ref={head} data-testid="shell-head" inert={modal}>
        {top}
        {!mobile && nav ? <div className="t-shell__nav">{nav}</div> : null}
      </div>
      <main className="t-shell__main t-dotted" inert={modal}>
        {children}
      </main>
      {/* Contents-only wrappers: they carry inertness without a box of their own. */}
      <div className="t-shell__part" data-testid="shell-chrome" inert={modal}>
        {mobile ? tabbar : null}
        {chat}
      </div>
      {overlay}
      {/* Every `title` inside the shell, an IconButton's label included, gets a tooltip the keyboard reaches. */}
      <TooltipLayer />
    </div>
  );
}

/** A figure in the app bar. `null` is not measured: a dash, never zero. */
export type AppBarStat = {
  key: string;
  label: ReactNode;
  value: number | null;
  /** Shown instead of the formatted number, e.g. "82 %". */
  display?: ReactNode;
  tone?: "ok" | "warn" | "plan" | "bad";
};

export type AppBarCommand = {
  label: string;
  onOpen: () => void;
  keys?: string[];
  shortcut?: string;
};

export type AppBarModeSwitch = Pick<
  ModeSwitchProps,
  "mode" | "defaultMode" | "onModeChange" | "label"
>;

export type AppBarSettings = {
  onOpen: () => void;
  /** The button's name; "Settings" from the text catalogue by default. */
  label?: string;
  fresh?: boolean;
};

export type AppBarProps = DomProps & {
  /** Controls before the brand, e.g. `HistoryNav`. */
  lead?: ReactNode;
  /** The product mark and name at the start. */
  brand?: ReactNode;
  /** Makes the brand a button that leads home; `homeLabel` is its accessible name. */
  onHome?: () => void;
  homeLabel?: string;
  /** The current page or document. */
  title?: ReactNode;
  /** A quiet line beside the title: a state, a count, a timestamp. */
  meta?: ReactNode;
  /** Key figures after the brand; hidden on narrow screens and in the compact bar. */
  stats?: AppBarStat[];
  /** Controls in the middle, e.g. tabs. */
  children?: ReactNode;
  /**
   * A command field that opens the app's palette or search; the compact bar shows a search
   * button. `keys` are the shortcut as key caps. `shortcut` is the same shortcut in the
   * `aria-keyshortcuts` form, e.g. `"Control+K Meta+K"`: the bar announces it and opens the
   * field when it is pressed anywhere in the document.
   */
  command?: AppBarCommand;
  /** Actions at the end. The compact bar leaves them to `MoreSheet`. */
  actions?: ReactNode;
  /** A switch between dark and light after the actions. The compact bar leaves it to `MoreSheet`. */
  modeSwitch?: AppBarModeSwitch;
  /**
   * The settings button, the last control of the bar. `fresh` marks a settings page the reader
   * has not opened yet. The compact bar leaves it to `MoreSheet`.
   */
  settings?: AppBarSettings;
  /** The phone form: lead, brand, the search button and the menu button. */
  compact?: boolean;
  /** Opens the app's menu, e.g. `MoreSheet`; drawn in the compact bar. */
  onMenu?: () => void;
};

/**
 * The bar at the top of `AppShell`: lead controls, brand, title, key figures,
 * a centre, a command field and actions. A product's own mark goes into
 * `brand`; the bar draws no logo of its own.
 */
export const AppBar = forwardRef(AppBarRender);

function AppBarRender(
  {
    lead,
    brand,
    onHome,
    homeLabel,
    title,
    meta,
    stats,
    children,
    command,
    actions,
    modeSwitch,
    settings,
    compact,
    onMenu,
    className,
    ...rest
  }: AppBarProps,
  forwardedRef: Ref<HTMLElement>,
) {
  const { t, number } = useText();
  useShortcut(command?.shortcut, command?.onOpen);
  const end = compact ? null : (
    <>
      {modeSwitch ? <ModeSwitch {...modeSwitch} /> : null}
      {settings ? <SettingsButton {...settings} /> : null}
    </>
  );
  return (
    <header
      ref={forwardedRef}
      className={mergeClassNames("t-appbar", className)}
      data-compact={compact || undefined}
      {...rest}
    >
      {lead ? <div className="t-appbar__lead">{lead}</div> : null}
      {brand ? (
        onHome ? (
          <button
            type="button"
            className="t-appbar__brand t-appbar__brand--home"
            aria-label={homeLabel}
            onClick={onHome}
          >
            {brand}
          </button>
        ) : (
          <div className="t-appbar__brand">{brand}</div>
        )
      ) : null}
      {title ? (
        <div className="t-appbar__title">
          <span className="t-appbar__name">{title}</span>
          {meta && !compact ? <span className="t-meta">{meta}</span> : null}
        </div>
      ) : null}
      {stats?.length && !compact ? (
        <dl className="t-appbar__stats">
          {stats.map((s) => (
            <div key={s.key}>
              <dt>{s.label}</dt>
              <dd className={s.value != null && s.tone ? `t-num t-${s.tone}` : "t-num"}>
                {s.value == null ? (
                  <>
                    <span aria-hidden="true">—</span>
                    <span className="t-sr">{t("primitives.meter.unmeasured")}</span>
                  </>
                ) : (
                  (s.display ?? number(s.value))
                )}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}
      <div className="t-appbar__centre">{compact ? null : children}</div>
      {command ? (
        compact ? (
          <IconButton
            icon="search"
            label={command.label}
            aria-keyshortcuts={command.shortcut}
            onClick={command.onOpen}
          />
        ) : (
          <button
            type="button"
            className="t-appbar__command"
            aria-keyshortcuts={command.shortcut}
            onClick={command.onOpen}
          >
            <Icon name="search" size={16} />
            <span className="t-appbar__command-label">{command.label}</span>
            {command.keys?.length ? (
              <span className="t-appbar__keys" aria-hidden="true">
                {command.keys.map((k) => (
                  <Kbd key={k}>{k}</Kbd>
                ))}
              </span>
            ) : null}
          </button>
        )
      ) : null}
      {!compact && (actions || modeSwitch || settings) ? (
        <div className="t-appbar__actions">
          {actions}
          {end}
        </div>
      ) : null}
      {compact && onMenu ? (
        <IconButton icon="menu" label={t("primitives.appbar.menu")} onClick={onMenu} />
      ) : null}
    </header>
  );
}

/** The settings button of the bar, with a dot while a settings page waits unopened. */
function SettingsButton({ onOpen, label, fresh }: AppBarSettings) {
  const { t } = useText();
  const note = useId();
  return (
    <span className="t-appbar__door">
      <IconButton
        icon="settings"
        label={label ?? t("primitives.appbar.settings")}
        aria-describedby={fresh ? note : undefined}
        onClick={onOpen}
      />
      {fresh ? (
        <>
          <Dot tone="signal" />
          <span id={note} hidden>
            {t("primitives.appbar.settingsNew")}
          </span>
        </>
      ) : null}
    </span>
  );
}

/**
 * Whether a key event is one of the shortcuts in `aria-keyshortcuts` form: alternatives apart by
 * spaces, each its modifiers and its key joined by `+`. The modifiers must match exactly, so
 * `Control+K` is not taken by `Control+Shift+K`.
 */
export function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  return shortcut
    .split(/\s+/)
    .filter(Boolean)
    .some((alternative) => {
      const parts = alternative.split("+");
      const key = parts.pop()?.toLowerCase();
      const mods = new Set(parts.map((part) => part.toLowerCase()));
      return (
        !!key &&
        event.key.toLowerCase() === key &&
        event.ctrlKey === mods.has("control") &&
        event.metaKey === mods.has("meta") &&
        event.altKey === mods.has("alt") &&
        event.shiftKey === mods.has("shift")
      );
    });
}

/** Whether typing into `target` puts text there, so a bare key belongs to it and not to a shortcut. */
function isEditable(target: Element | null): boolean {
  return !!target?.closest(
    "input, textarea, select, [contenteditable]:not([contenteditable='false'])",
  );
}

/**
 * Whether the page behind a modal is what the event would reach: the bar is then out of reach,
 * as is content made inert.
 */
function isBlocked(target: Element | null): boolean {
  if (target?.closest("[inert]")) return true;
  if (document.querySelector("[aria-modal='true']")) return true;
  try {
    return !!document.querySelector("dialog:modal");
  } catch {
    return false;
  }
}

/**
 * Calls `onPress` when the document receives the shortcut, in place of the browser's own use of
 * it. A key that composes text in an input method, a modifier-free shortcut typed into a text
 * field, and any key while a modal is open or the target is inert are left alone.
 */
function useShortcut(shortcut: string | undefined, onPress: (() => void) | undefined) {
  const press = useRef(onPress);
  useEffect(() => {
    press.current = onPress;
  }, [onPress]);
  useEffect(() => {
    if (!shortcut) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) return;
      if (!matchesShortcut(event, shortcut)) return;
      const target = event.target instanceof Element ? event.target : null;
      if (!event.ctrlKey && !event.metaKey && !event.altKey && isEditable(target)) return;
      if (isBlocked(target)) return;
      event.preventDefault();
      press.current?.();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [shortcut]);
}
