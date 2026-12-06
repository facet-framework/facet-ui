import { forwardRef, useState, type ReactNode, type Ref } from "react";
import { type DomProps, mergeClassNames } from "../../component-dom";
import { useText } from "../i18n/TextProvider";
import { Button } from "../primitives/controls";
import { Icon } from "../primitives/Icon";
import { Columns, Grid, Page, type ContentWidth } from "../primitives/layout";
import { AppBar, AppShell, type AppBarProps, type AppShellProps } from "./Shell";
import { MobileTabBar, MoreSheet, NavBar, type NavItem, type TabBarItem } from "./chrome";

/**
 * Page templates: the same page structure in every app. They are made of the existing
 * components and the container-driven grid, and they follow the width of the container they
 * stand in, so the same template fits a phone, a tablet and a wide window, and also a side
 * panel inside a page.
 */

export type AppFrameProps = Omit<AppShellProps, "top" | "nav" | "tabbar" | "children"> & {
  /** The product mark and name at the start of the app bar. */
  brand?: ReactNode;
  /** The current page or document. */
  title?: ReactNode;
  /**
   * The areas of the app: a bar under the app bar, or tabs at the bottom on a phone. Give each
   * an `icon`: the tab bar and the More sheet draw areas by their icon.
   */
  nav: NavItem[];
  onNav?: (key: string) => void;
  /**
   * Extra app bar settings: `command`, `stats`, `actions`, `modeSwitch`, `settings`, `lead`,
   * `onHome` and so on. On a phone the actions, the mode switch and the settings move into the
   * More sheet.
   */
  bar?: Omit<AppBarProps, "brand" | "title" | "compact">;
  /** The width role of the page; the page is centred and padded. */
  width?: ContentWidth | "wide";
  children?: ReactNode;
};

/** The phone tab bar holds this many areas, or one fewer and More. */
const TABS = 5;

/**
 * The app frame: app bar, area navigation and a padded page. On a phone (`mobile`) the bar is
 * compact and the areas become tabs at the bottom. When the areas do not fit five tabs, or the
 * bar carries actions, a mode switch or settings, the last tab is More: it opens a sheet with
 * every area and everything the compact bar leaves out, and so does the bar's menu button.
 */
export const AppFrame = forwardRef(AppFrameRender);

function AppFrameRender(
  {
    brand,
    title,
    nav,
    onNav,
    bar,
    width = "full",
    mobile,
    overlay,
    children,
    ...rest
  }: AppFrameProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { t } = useText();
  const [more, setMore] = useState(false);
  const extras = !!(bar?.actions || bar?.modeSwitch || bar?.settings);
  const overflow = nav.length > TABS || extras;
  const direct = overflow ? nav.slice(0, TABS - 1) : nav;
  const tabs: TabBarItem[] = direct.map((item) => ({
    key: item.key,
    label: item.label,
    icon: item.icon ?? "grid",
    current: item.current && !more,
  }));
  if (overflow) {
    tabs.push({
      key: MORE,
      label: t("primitives.nav.more"),
      icon: "menu",
      expanded: more,
    });
  }
  const pick = (key: string) => {
    setMore(false);
    onNav?.(key);
  };
  return (
    <AppShell
      ref={forwardedRef}
      mobile={mobile}
      top={
        <AppBar
          {...bar}
          brand={brand}
          title={title}
          compact={mobile}
          onMenu={bar?.onMenu ?? (mobile && overflow ? () => setMore(true) : undefined)}
        />
      }
      nav={<NavBar items={nav} onPick={onNav} />}
      tabbar={
        <MobileTabBar
          items={tabs}
          onPick={(key) => (key === MORE ? setMore((open) => !open) : pick(key))}
        />
      }
      overlay={
        <>
          {mobile && overflow ? (
            <MoreSheet
              open={more}
              onOpenChange={setMore}
              items={nav}
              onPick={pick}
              actions={bar?.actions}
              modeSwitch={bar?.modeSwitch}
              settings={
                bar?.settings
                  ? {
                      ...bar.settings,
                      onOpen: () => {
                        setMore(false);
                        bar.settings?.onOpen();
                      },
                    }
                  : undefined
              }
            />
          ) : null}
          {overlay}
        </>
      }
      {...rest}
    >
      <Page variant={width}>{children}</Page>
    </AppShell>
  );
}

/** The key of the More tab, apart from any area key an app is likely to use. */
const MORE = "t-app-frame-more";

export type MasterDetailProps = DomProps & {
  /** The list: rows, a collection, a navigation. */
  list: ReactNode;
  /** What the selected row opens. */
  detail: ReactNode;
  /**
   * The pane a narrow container shows: the `list` or the `detail`. A container at least as wide
   * as the medium class shows both side by side and ignores this.
   */
  pane?: "list" | "detail";
  /** The way back from the detail to the list in a narrow container. */
  onBack?: () => void;
  backLabel?: string;
  listLabel?: string;
  detailLabel?: string;
};

/**
 * A list beside its detail. In a container narrower than the medium class only one pane shows
 * at a time and the detail brings a back button.
 */
export const MasterDetail = forwardRef(MasterDetailRender);

function MasterDetailRender(
  {
    list,
    detail,
    pane = "list",
    onBack,
    backLabel,
    listLabel,
    detailLabel,
    className,
    ...rest
  }: MasterDetailProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { t } = useText();
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-split", className)}
      data-pane={pane}
      {...rest}
    >
      <div className="t-split__panes">
        <section className="t-split__list" aria-label={listLabel ?? t("primitives.split.list")}>
          {list}
        </section>
        <section
          className="t-split__detail"
          aria-label={detailLabel ?? t("primitives.split.detail")}
        >
          {onBack ? (
            <Button className="t-split__back" size="small" onClick={onBack}>
              <Icon name="back" size={14} /> {backLabel ?? t("primitives.split.back")}
            </Button>
          ) : null}
          {detail}
        </section>
      </div>
    </div>
  );
}

export type OverviewLayoutProps = DomProps & {
  /** The page heading. */
  title: ReactNode;
  /** A quiet line under the heading: a state, a count, a timestamp. */
  meta?: ReactNode;
  /** Actions beside the heading. */
  actions?: ReactNode;
  /** Key figures (`Metric`, `Finding`) in a grid of cards that follows its width. */
  figures?: ReactNode;
  /** The narrow column beside the main content; below it in a narrow container. */
  aside?: ReactNode;
  children?: ReactNode;
};

/** An overview: a heading with actions, a row of key figures, then the main content and an aside. */
export const OverviewLayout = forwardRef(OverviewLayoutRender);

function OverviewLayoutRender(
  { title, meta, actions, figures, aside, children, className, ...rest }: OverviewLayoutProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  return (
    <div ref={forwardedRef} className={mergeClassNames("t-overview", className)} {...rest}>
      <header className="t-overview__head">
        <div className="t-overview__title">
          <h1 className="t-h1">{title}</h1>
          {meta ? <span className="t-meta">{meta}</span> : null}
        </div>
        {actions ? <div className="t-overview__actions">{actions}</div> : null}
      </header>
      {figures ? (
        <Grid min={140} gap={4} fit>
          {figures}
        </Grid>
      ) : null}
      {aside ? (
        <Columns layout="main-side">
          <div className="t-overview__main">{children}</div>
          <div className="t-overview__aside">{aside}</div>
        </Columns>
      ) : (
        <div className="t-overview__main">{children}</div>
      )}
    </div>
  );
}

export type SettingsLayoutProps = DomProps & {
  /** The page heading. */
  title: ReactNode;
  /** The list of settings sections; it is the navigation of the page. */
  nav: ReactNode;
  /** The open section, in a column of form width. */
  children?: ReactNode;
  /**
   * A narrow container shows the open section instead of the list, with a way back named after
   * the page heading in place of the heading itself.
   */
  open?: boolean;
  onBack?: () => void;
  backLabel?: string;
  navLabel?: string;
};

/** Settings: a list of sections beside the open section, which is a form-width column. */
export const SettingsLayout = forwardRef(SettingsLayoutRender);

function SettingsLayoutRender(
  {
    title,
    nav,
    children,
    open,
    onBack,
    backLabel,
    navLabel,
    className,
    ...rest
  }: SettingsLayoutProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-settings", className)}
      data-open={open ? "" : undefined}
      {...rest}
    >
      <h1 className="t-h1">{title}</h1>
      <MasterDetail
        list={nav}
        detail={<div className="t-width-form">{children}</div>}
        pane={open ? "detail" : "list"}
        onBack={onBack}
        backLabel={backLabel ?? (typeof title === "string" ? title : undefined)}
        listLabel={navLabel}
      />
    </div>
  );
}
