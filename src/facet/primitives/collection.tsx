import { deprecatedProp, useControllableValue } from "../../component-state";
import {
  forwardRef,
  type Ref,
  type ReactElement,
  type RefAttributes,
  useId,
  useState,
  type ComponentPropsWithRef,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { type DataAttributes, type DomProps, mergeClassNames } from "../../component-dom";
import { useText } from "../i18n/TextProvider";
import { Icon, type IconName } from "./Icon";
import { Button, Chip, SearchField, Segment } from "./controls";
import { EmptyState, LoadingState } from "./display";
import { Select } from "./select";

/* Data table ------------------------------------------------------------ */

export type SortDir = "asc" | "desc";

export type TableSort = { key: string; dir: SortDir };

export type Column<R> = {
  key: string;
  label: string;
  /** Right-aligned, tabular figures. */
  numeric?: boolean;
  sortable?: boolean;
  width?: number | string;
  render: (row: R) => ReactNode;
  /** Hidden below 768 px; the mobile card shows only the remaining columns. */
  hideOnMobile?: boolean;
};

type TableSlot<T extends "div" | "thead" | "th" | "tr" | "td"> = DataAttributes &
  Omit<ComponentPropsWithRef<T>, "children" | "dangerouslySetInnerHTML">;

export type DataTableProps<R> = DomProps & {
  label: string;
  columns: Column<R>[];
  rows: R[];
  rowKey: (row: R) => string;
  /** The current sort. The caller supplies rows in that order. */
  sort?: TableSort | null;
  onSortChange?: (sort: TableSort) => void;
  /** @deprecated Use onSortChange. This alias receives only the column key. */
  onSort?: (key: string) => void;
  onRowClick?: (row: R) => void;
  /** Key of the selected row (`aria-selected`); only with `onRowClick`. */
  selectedKey?: string;
  dense?: boolean;
  scrollProps?: TableSlot<"div">;
  headProps?: TableSlot<"thead">;
  headerProps?: (columnKey: string) => TableSlot<"th"> | undefined;
  rowProps?: (rowId: string) => TableSlot<"tr"> | undefined;
  cellProps?: (rowId: string, columnKey: string) => TableSlot<"td"> | undefined;
};

/**
 * A sortable table. Sorting is a click on the column header that toggles
 * ascending and descending; the state is announced through `aria-sort`, and a
 * sortable column that is not sorted says `none`. Below 768 px the table
 * becomes a list of cards (`.t-table-cards`).
 *
 * With `onRowClick` the rows form a grid with one tab stop: the arrows move
 * between rows, Home and End jump, Enter or Space activate, as a click does.
 * The scroll box is a named region that the keyboard can reach and scroll.
 */
export const DataTable = forwardRef(DataTableRender) as <R>(
  props: DataTableProps<R> & RefAttributes<HTMLTableElement>,
) => ReactElement | null;

function DataTableRender<R>(
  {
    label,
    columns,
    rows,
    rowKey,
    sort,
    onSort,
    onSortChange,
    onRowClick,
    selectedKey,
    dense,
    scrollProps,
    headProps,
    headerProps,
    rowProps,
    cellProps,
    className,
    ...rest
  }: DataTableProps<R>,
  forwardedRef: Ref<HTMLTableElement>,
) {
  const notifySort = deprecatedProp(
    "DataTable",
    "onSort",
    "onSortChange",
    onSortChange,
    onSort && ((next: TableSort) => onSort(next.key)),
  );
  const [focusKey, setFocusKey] = useState<string>();
  const keys = rows.map(rowKey);
  const stop = focusKey != null && keys.includes(focusKey) ? focusKey : keys[0];
  const interactive = !!onRowClick;
  const onRowKeyDown = (row: R, e: KeyboardEvent<HTMLTableRowElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onRowClick?.(row);
      return;
    }
    const at = keys.indexOf(rowKey(row));
    let to = -1;
    if (e.key === "ArrowDown") to = Math.min(keys.length - 1, at + 1);
    else if (e.key === "ArrowUp") to = Math.max(0, at - 1);
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = keys.length - 1;
    if (to < 0) return;
    e.preventDefault();
    setFocusKey(keys[to]);
    const body = e.currentTarget.parentElement;
    Array.from(body?.querySelectorAll<HTMLElement>("tr[data-row]") ?? [])
      .find((el) => el.dataset.row === keys[to])
      ?.focus();
  };
  // A table wider than the screen scrolls; the keyboard must reach that scroll too.
  const regionProps = { role: "region", "aria-label": label, tabIndex: 0, ...scrollProps };
  return (
    <div {...regionProps} className={mergeClassNames("t-table-wrap", scrollProps?.className)}>
      <table
        ref={forwardedRef}
        className={mergeClassNames(dense ? "t-table t-table--dense" : "t-table", className)}
        aria-label={label}
        role={interactive ? "grid" : undefined}
        {...rest}
      >
        <thead {...headProps}>
          <tr>
            {columns.map((c) => {
              const attrs = headerProps?.(c.key);
              const active = sort?.key === c.key;
              const ariaSort = active
                ? sort.dir === "asc"
                  ? "ascending"
                  : "descending"
                : c.sortable
                  ? "none"
                  : undefined;
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={ariaSort}
                  {...attrs}
                  className={columnClassName(c, attrs?.className)}
                  style={attrs?.style ? { width: c.width, ...attrs.style } : { width: c.width }}
                >
                  {c.sortable ? (
                    <button
                      type="button"
                      onClick={() =>
                        notifySort?.({
                          key: c.key,
                          dir: active && sort.dir === "asc" ? "desc" : "asc",
                        })
                      }
                    >
                      {c.label}
                      <span aria-hidden="true" className={active ? "t-ink2" : "t-muted"}>
                        {active ? (sort.dir === "asc" ? "▲" : "▼") : "↕"}
                      </span>
                    </button>
                  ) : (
                    <span>{c.label}</span>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const key = rowKey(r);
            const attrs = rowProps?.(key);
            return (
              <tr
                key={key}
                aria-selected={interactive ? key === selectedKey : undefined}
                tabIndex={interactive ? (key === stop ? 0 : -1) : undefined}
                {...attrs}
                data-row={key}
                data-clickable={interactive ? "true" : undefined}
                onClick={
                  interactive
                    ? (e) => {
                        attrs?.onClick?.(e);
                        if (e.defaultPrevented) return;
                        setFocusKey(key);
                        onRowClick(r);
                      }
                    : attrs?.onClick
                }
                onFocus={
                  interactive
                    ? (e) => {
                        attrs?.onFocus?.(e);
                        if (!e.defaultPrevented) setFocusKey(key);
                      }
                    : attrs?.onFocus
                }
                onKeyDown={
                  interactive
                    ? (e) => {
                        attrs?.onKeyDown?.(e);
                        if (!e.defaultPrevented) onRowKeyDown(r, e);
                      }
                    : attrs?.onKeyDown
                }
              >
                {columns.map((c) => {
                  const attrs = cellProps?.(key, c.key);
                  return (
                    <td
                      key={c.key}
                      {...attrs}
                      data-label={c.label}
                      className={columnClassName(c, attrs?.className)}
                    >
                      {c.render(r)}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function columnClassName(
  column: Pick<Column<unknown>, "numeric" | "hideOnMobile">,
  className?: string,
) {
  return (
    [column.numeric && "t-num", column.hideOnMobile && "t-hide-mobile", className]
      .filter(Boolean)
      .join(" ") || undefined
  );
}

/** A sortable value; `null` or `undefined` means the value was not measured. */
export type SortValue = string | number | null | undefined;

/**
 * Sorts rows by one value without touching the input. Unmeasured values sort last in both
 * directions: a missing value is not the smallest or the largest one, and flipping the
 * direction must not move it to the top. Equal values keep their given order (stable sort).
 */
export function sortRows<R>(rows: readonly R[], value: (row: R) => SortValue, dir: SortDir): R[] {
  return [...rows].sort((a, b) => {
    const x = value(a);
    const y = value(b);
    const xMissing = x == null;
    const yMissing = y == null;
    if (xMissing || yMissing) return xMissing === yMissing ? 0 : xMissing ? 1 : -1;
    const r = x < y ? -1 : x > y ? 1 : 0;
    return dir === "asc" ? r : -r;
  });
}

/* Pagination ------------------------------------------------------------ */

/** Page numbers with gaps: 1 … 4 5 [6] 7 8 … 48. */
export function pageWindow(page: number, pages: number): (number | "gap")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | "gap")[] = [1];
  const from = Math.max(2, page - 2);
  const to = Math.min(pages - 1, page + 2);
  if (from > 2) out.push("gap");
  for (let p = from; p <= to; p++) out.push(p);
  if (to < pages - 1) out.push("gap");
  out.push(pages);
  return out;
}

export type PaginationProps = DomProps & {
  page?: number;
  defaultPage?: number;
  pageSize?: number;
  defaultPageSize?: number;
  total: number;
  pageSizes?: number[];
  onPageChange?: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  /** @deprecated Use onPageChange. */
  onPage?: (page: number) => void;
  /** @deprecated Use onPageSizeChange. */
  onPageSize?: (size: number) => void;
  /** Mobile form: a "load more" button with the range instead of numbers. */
  compact?: boolean;
};

export const Pagination = forwardRef(PaginationRender);

function PaginationRender(
  {
    page: givenPage,
    defaultPage = 1,
    pageSize: givenPageSize,
    defaultPageSize,
    total,
    pageSizes = [25, 50, 100],
    onPage,
    onPageChange,
    onPageSize,
    onPageSizeChange,
    compact,
    className,
    ...rest
  }: PaginationProps,
  forwardedRef: Ref<HTMLElement>,
) {
  const { t } = useText();
  const sizeId = useId();
  const notifyPage = deprecatedProp("Pagination", "onPage", "onPageChange", onPageChange, onPage);
  const notifyPageSize = deprecatedProp(
    "Pagination",
    "onPageSize",
    "onPageSizeChange",
    onPageSizeChange,
    onPageSize,
  );
  const [page, setPage] = useControllableValue(givenPage, defaultPage, notifyPage);
  const [pageSize, setPageSize] = useControllableValue(
    givenPageSize,
    defaultPageSize ?? pageSizes[0] ?? 25,
    notifyPageSize,
  );
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const range = (
    <span className="t-meta" aria-live="polite">
      {t("primitives.pager.range", { from, to, total })}
    </span>
  );
  if (compact) {
    return (
      <nav
        ref={forwardedRef}
        className={mergeClassNames("t-pager t-pager--compact", className)}
        aria-label={t("primitives.pager.label")}
        {...rest}
      >
        {range}
        {to < total ? (
          <Button onClick={() => setPage(page + 1)}>
            {t("primitives.pager.loadMore", { count: Math.min(pageSize, total - to) })}
          </Button>
        ) : null}
      </nav>
    );
  }
  return (
    <nav
      ref={forwardedRef}
      className={mergeClassNames("t-pager", className)}
      aria-label={t("primitives.pager.label")}
      {...rest}
    >
      {range}
      <span className="t-spacer" />
      <Button
        size="small"
        variant="quiet"
        icon="back"
        aria-label={t("primitives.pager.previous")}
        disabled={page <= 1}
        onClick={() => setPage(page - 1)}
      />
      {pageWindow(page, pages).map((p, i) =>
        p === "gap" ? (
          <span key={`g${i}`} className="t-muted" aria-hidden="true">
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            className="t-pager__num"
            aria-current={p === page ? "page" : undefined}
            aria-label={t("primitives.pager.page", { page: p })}
            onClick={() => setPage(p)}
          >
            {p}
          </button>
        ),
      )}
      <Button
        size="small"
        variant="quiet"
        icon="forward"
        aria-label={t("primitives.pager.next")}
        disabled={page >= pages}
        onClick={() => setPage(page + 1)}
      />
      <span className="t-pager__size">
        <label className="t-meta" htmlFor={sizeId}>
          {t("primitives.pager.perPage")}
        </label>
        <Select
          id={sizeId}
          size="small"
          value={String(pageSize)}
          onValueChange={(v) => setPageSize(Number(v))}
          options={pageSizes.map((s) => ({ value: String(s), label: String(s) }))}
        />
      </span>
    </nav>
  );
}

/* Toolbar --------------------------------------------------------------- */

export type ViewOption<V extends string> = { value: V; label: string; icon: IconName };

export type Facet = {
  key: string;
  label: string;
  count?: number;
  active?: boolean;
};

export type CollectionToolbarProps<V extends string> = DomProps & {
  query?: string;
  defaultQuery?: string;
  queryLabel: string;
  placeholder?: string;
  facets?: Facet[];
  views?: ViewOption<V>[];
  view?: V;
  defaultView?: V;
  /**
   * A button that opens a sort choice, for a collection without column headers, such as the
   * cards a table becomes on a narrow screen. Where a `DataTable` header is visible, sorting is
   * the click on that header and this button is left out.
   */
  sortLabel?: string;
  groupLabel?: string;
  onQueryChange?: (q: string) => void;
  /** @deprecated Use onQueryChange. */
  onQuery?: (q: string) => void;
  onFacet?: (key: string) => void;
  onViewChange?: (v: V) => void;
  /** @deprecated Use onViewChange. */
  onView?: (v: V) => void;
  onSortOpen?: () => void;
  onGroupOpen?: () => void;
  onReset?: () => void;
};

export const CollectionToolbar = forwardRef(CollectionToolbarRender) as <V extends string>(
  props: CollectionToolbarProps<V> & RefAttributes<HTMLDivElement>,
) => ReactElement | null;

function CollectionToolbarRender<V extends string>(
  {
    query: givenQuery,
    defaultQuery = "",
    queryLabel,
    placeholder,
    facets = [],
    views,
    view: givenView,
    defaultView,
    sortLabel,
    groupLabel,
    onQuery,
    onQueryChange,
    onFacet,
    onView,
    onViewChange,
    onSortOpen,
    onGroupOpen,
    onReset,
    className,
    ...rest
  }: CollectionToolbarProps<V>,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { t } = useText();
  const notifyQuery = deprecatedProp(
    "CollectionToolbar",
    "onQuery",
    "onQueryChange",
    onQueryChange,
    onQuery,
  );
  const notifyView = deprecatedProp(
    "CollectionToolbar",
    "onView",
    "onViewChange",
    onViewChange,
    onView,
  );
  const [query, setQuery] = useControllableValue(givenQuery, defaultQuery, notifyQuery);
  const view = givenView ?? defaultView;
  const anyActive = facets.some((f) => f.active) || query.length > 0;
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-toolbar", className)}
      role="toolbar"
      aria-label={t("primitives.toolbar.label")}
      {...rest}
    >
      <div className="t-toolbar__search">
        <SearchField
          label={queryLabel}
          value={query}
          placeholder={placeholder}
          onValueChange={setQuery}
        />
      </div>
      {facets.length ? (
        <div className="t-toolbar__facets">
          {facets.map((f) => (
            <Chip key={f.key} pressed={!!f.active} count={f.count} onClick={() => onFacet?.(f.key)}>
              {f.label}
            </Chip>
          ))}
          {anyActive ? (
            <Button size="small" variant="quiet" icon="close" onClick={onReset}>
              {t("primitives.toolbar.reset")}
            </Button>
          ) : null}
        </div>
      ) : null}
      <div className="t-toolbar__end">
        {sortLabel ? (
          <Button size="small" variant="quiet" icon="sort" onClick={onSortOpen}>
            {sortLabel}
          </Button>
        ) : null}
        {groupLabel ? (
          <Button size="small" variant="quiet" icon="layers" onClick={onGroupOpen}>
            {groupLabel}
          </Button>
        ) : null}
        {views && view ? (
          <Segment
            label={t("primitives.toolbar.view")}
            value={givenView}
            defaultValue={defaultView}
            options={views.map((v) => ({
              value: v.value,
              label: <span className="t-hide-mobile">{v.label}</span>,
              icon: v.icon,
            }))}
            onValueChange={notifyView}
          />
        ) : null}
      </div>
    </div>
  );
}

/* Collection frame ------------------------------------------------------- */

export type CollectionState = "ready" | "loading" | "empty" | "filtered-empty" | "error";

export type CollectionProps = DomProps & {
  state: CollectionState;
  toolbar?: ReactNode;
  distribution?: ReactNode;
  children?: ReactNode;
  pagination?: ReactNode;
  empty?: { title: ReactNode; body?: ReactNode; icon?: IconName; action?: ReactNode };
  filteredEmpty?: { query?: string; onReset?: () => void; suggestions?: ReactNode };
  error?: { title: ReactNode; reason?: ReactNode; onRetry?: () => void };
  /** Number of skeleton rows while loading. */
  skeletonRows?: number;
};

/**
 * The frame every list in Atlas stands in: toolbar, optional distribution
 * band, body, pagination — and one defined form for each state.
 */
export const Collection = forwardRef(CollectionRender);

function CollectionRender(
  {
    state,
    toolbar,
    distribution,
    children,
    pagination,
    empty,
    filteredEmpty,
    error,
    skeletonRows = 8,
    className,
    ...rest
  }: CollectionProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { t } = useText();
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-collection", className)}
      data-state={state}
      aria-busy={state === "loading" || undefined}
      {...rest}
    >
      {toolbar}
      {distribution}
      {state === "loading" ? <LoadingState rows={skeletonRows} /> : null}
      {state === "empty" && empty ? (
        <EmptyState title={empty.title} body={empty.body} icon={empty.icon} action={empty.action} />
      ) : null}
      {state === "filtered-empty" ? (
        <EmptyState
          icon="search"
          title={
            filteredEmpty?.query
              ? t("primitives.collection.noMatchesFor", { query: filteredEmpty.query })
              : t("primitives.collection.noMatches")
          }
          body={t("primitives.collection.noMatchesHint")}
          action={
            <>
              <Button icon="close" onClick={filteredEmpty?.onReset}>
                {t("primitives.collection.resetFilters")}
              </Button>
              {filteredEmpty?.suggestions}
            </>
          }
        />
      ) : null}
      {state === "error" && error ? (
        <EmptyState
          tone="error"
          title={error.title}
          body={error.reason}
          action={
            error.onRetry ? (
              <Button icon="refresh" onClick={error.onRetry}>
                {t("primitives.state.retry")}
              </Button>
            ) : undefined
          }
        />
      ) : null}
      {state === "ready" ? children : null}
      {state === "ready" ? pagination : null}
    </div>
  );
}

export const SortHint = forwardRef(SortHintRender);

function SortHintRender(
  { label, dir, className, ...rest }: DomProps & { label: string; dir: SortDir },
  forwardedRef: Ref<HTMLSpanElement>,
) {
  return (
    <span
      ref={forwardedRef}
      className={mergeClassNames("t-row t-meta", className)}
      style={{ gap: 4 }}
      {...rest}
    >
      <Icon name="sort" size={12} />
      {label} {dir === "asc" ? "▲" : "▼"}
    </span>
  );
}
