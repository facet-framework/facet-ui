import { forwardRef, useId, useRef, type ReactNode, type Ref } from "react";
import { useControllableValue } from "../../component-state";
import { type DomProps, mergeClassNames } from "../../component-dom";
import { useText } from "../i18n/TextProvider";
import { Badge, Button, Dot, SearchField, type Tone } from "../primitives/controls";
import { EmptyState, ListRow } from "../primitives/display";
import { Icon, type IconName } from "../primitives/Icon";

/**
 * The parts of a settings page inside `SettingsLayout`: the list of sections with its search,
 * the groups of a section and the row of one setting. Every change applies at once; a settings
 * page has no save button.
 */

/* Section list ---------------------------------------------------------------- */

export type SettingsNavItem = {
  key: string;
  label: string;
  /** What the section holds, in one quiet line. */
  sub?: string;
  icon?: IconName;
  /** The heading of the group the item is listed under, e.g. "Plugins"; the first group has none. */
  group?: string;
  /** Further words the search finds the section by, e.g. the names of the settings inside. */
  keywords?: string[];
  /** A short state after the label, e.g. "Signed out". */
  badge?: { label: string; tone?: Tone };
  /** A page the reader has not opened yet: a dot, named for screen readers. */
  fresh?: boolean;
};

export type SettingsNavProps = DomProps & {
  items: SettingsNavItem[];
  /** The key of the open section. */
  current?: string;
  onPick?: (key: string) => void;
  /** The accessible name of the navigation landmark; "Settings" by default. */
  label?: string;
  /**
   * A search field above the list that filters the sections by label, line and keywords.
   * `true` draws it with the catalogue's label; an object sets the label and holds the query.
   */
  search?:
    | boolean
    | {
        label?: string;
        query?: string;
        defaultQuery?: string;
        onQueryChange?: (query: string) => void;
      };
};

/**
 * The sections of a settings page, for the `nav` slot of `SettingsLayout`: each with an icon, a
 * label and a quiet line, in groups under a heading, optionally with a search above them. The
 * open section is the selected row. Where the layout shows one pane, each row carries a chevron:
 * it opens the section.
 */
export const SettingsNav = forwardRef(SettingsNavRender);

function SettingsNavRender(
  { items, current, onPick, label, search, className, ...rest }: SettingsNavProps,
  forwardedRef: Ref<HTMLElement>,
) {
  const { t } = useText();
  const options = typeof search === "object" ? search : {};
  const [query, setQuery] = useControllableValue(
    options.query,
    options.defaultQuery ?? "",
    options.onQueryChange,
  );
  const q = search ? query.trim().toLowerCase() : "";
  const shown = q
    ? items.filter((item) =>
        [item.label, item.sub ?? "", ...(item.keywords ?? [])].some((text) =>
          text.toLowerCase().includes(q),
        ),
      )
    : items;
  const groups: { title?: string; items: SettingsNavItem[] }[] = [];
  for (const item of shown) {
    const last = groups[groups.length - 1];
    if (last && last.title === item.group) last.items.push(item);
    else groups.push({ title: item.group, items: [item] });
  }
  const name = label ?? t("primitives.settings.label");
  const field = useRef<HTMLInputElement>(null);
  const empty = !!q && !shown.length;
  const clear = () => {
    setQuery("");
    field.current?.focus();
  };
  return (
    <nav
      ref={forwardedRef}
      className={mergeClassNames("t-settings-nav t-stack", className)}
      aria-label={name}
      {...rest}
    >
      {search ? (
        <SearchField
          ref={field}
          label={options.label ?? t("primitives.settings.search")}
          placeholder={options.label ?? t("primitives.settings.search")}
          value={query}
          onValueChange={setQuery}
        />
      ) : null}
      {search ? (
        <span role="status" className="t-sr">
          {empty ? t("primitives.settings.noMatch", { query: query.trim() }) : ""}
        </span>
      ) : null}
      {empty ? (
        <EmptyState
          role={undefined}
          plain
          icon="search"
          title={t("primitives.settings.noMatch", { query: query.trim() })}
          body={t("primitives.settings.noMatchHint")}
          action={
            <Button size="small" icon="close" onClick={clear}>
              {t("primitives.settings.clear")}
            </Button>
          }
        />
      ) : null}
      {groups.map((group, index) => (
        <SettingsNavGroup
          key={`${group.title ?? ""}-${index}`}
          title={group.title}
          items={group.items}
          current={current}
          onPick={onPick}
        />
      ))}
    </nav>
  );
}

function SettingsNavGroup({
  title,
  items,
  current,
  onPick,
}: {
  title?: string;
  items: SettingsNavItem[];
  current?: string;
  onPick?: (key: string) => void;
}) {
  const { t } = useText();
  const heading = useId();
  return (
    <div className="t-settings-nav__group t-stack">
      {title ? (
        <span id={heading} className="t-label">
          {title}
        </span>
      ) : null}
      <ul className="t-list t-settings-nav__list" aria-labelledby={title ? heading : undefined}>
        {items.map((item) => (
          <li key={item.key}>
            <ListRow
              title={item.label}
              sub={item.sub}
              lead={item.icon ? <Icon name={item.icon} size={16} /> : undefined}
              trail={
                <>
                  {item.badge ? <Badge tone={item.badge.tone}>{item.badge.label}</Badge> : null}
                  {item.fresh ? (
                    <>
                      <Dot tone="signal" />
                      <span className="t-sr">{t("primitives.settings.new")}</span>
                    </>
                  ) : null}
                  <span className="t-settings-nav__open">
                    <Icon name="chevronRight" size={14} />
                  </span>
                </>
              }
              aria-current={item.key === current ? "page" : undefined}
              onClick={() => onPick?.(item.key)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* Group ---------------------------------------------------------------------- */

export type SettingsGroupProps = DomProps & {
  /** A short heading over the card, e.g. "Saved in this browser". */
  title?: ReactNode;
  /**
   * `bad`: the group holds what cannot be undone, e.g. clearing all data. Its heading takes the
   * bad tone; it stands last in its section.
   */
  tone?: "bad";
  /** `SettingRow`s; they are divided by hairlines inside one card. */
  children: ReactNode;
};

/** A card of settings that belong together, under an optional heading. */
export const SettingsGroup = forwardRef(SettingsGroupRender);

function SettingsGroupRender(
  { title, tone, children, className, ...rest }: SettingsGroupProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const heading = useId();
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-settings-group t-stack", className)}
      role="group"
      aria-labelledby={title ? heading : undefined}
      data-tone={tone}
      {...rest}
    >
      {title ? (
        <span id={heading} className={tone === "bad" ? "t-label t-bad" : "t-label"}>
          {title}
        </span>
      ) : null}
      <div className="t-surface t-settings-group__card">{children}</div>
    </div>
  );
}

/* Row ------------------------------------------------------------------------ */

/** The ids a control takes from its row, so the row's label names it and its line describes it. */
export type SettingRowIds = { "aria-labelledby": string; "aria-describedby"?: string };

export type SettingRowProps = DomProps & {
  label: ReactNode;
  /** What the setting does, under the label. */
  description?: ReactNode;
  /**
   * The control at the end of the row. As a function it receives the ids of the label and the
   * description, so the control is named by the visible label rather than by a second one.
   */
  control: ReactNode | ((ids: SettingRowIds) => ReactNode);
  /** The control goes under the label at full width, e.g. a wide segment or a text field. */
  stacked?: boolean;
  /** Why the last change was not saved; announced at once and shown under the description. */
  error?: ReactNode;
};

/**
 * One setting: the label and its description at the start, the control at the end. In a narrow
 * container the control moves under the label.
 */
export const SettingRow = forwardRef(SettingRowRender);

function SettingRowRender(
  { label, description, control, stacked, error, className, ...rest }: SettingRowProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = `${id}-description`;
  const errorId = `${id}-error`;
  const describedBy =
    [description != null && descriptionId, error != null && errorId].filter(Boolean).join(" ") ||
    undefined;
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames(
        stacked
          ? "t-list-row t-list-row--static t-setting-row t-setting-row--stacked"
          : "t-list-row t-list-row--static t-setting-row",
        className,
      )}
      {...rest}
    >
      <span />
      <span className="t-list-row__main">
        <span id={labelId} className="t-list-row__title">
          {label}
        </span>
        {description != null ? (
          <span id={descriptionId} className="t-list-row__sub">
            {description}
          </span>
        ) : null}
        <span id={errorId} role="alert" className="t-setting-row__error t-meta t-bad">
          {error}
        </span>
      </span>
      <span className="t-row t-setting-row__control">
        {typeof control === "function"
          ? control({ "aria-labelledby": labelId, "aria-describedby": describedBy })
          : control}
      </span>
    </div>
  );
}
