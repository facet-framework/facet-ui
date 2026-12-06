import { useState } from "react";
import {
  Badge,
  Collection,
  CollectionToolbar,
  DataTable,
  Pagination,
  sortRows,
  type Column,
  type TableSort,
} from "../primitives";

type Row = { id: string; title: string; state: "open" | "closed"; owner: string; drift: number };

const rows: Row[] = [
  { id: "1", title: "Payment limits", state: "open", owner: "Mara", drift: 3 },
  { id: "2", title: "Release checklist", state: "closed", owner: "Jonas", drift: 0 },
  { id: "3", title: "Access review", state: "open", owner: "Mara", drift: 7 },
  { id: "4", title: "Audit trail", state: "open", owner: "Ida", drift: 1 },
  { id: "5", title: "Data retention", state: "closed", owner: "Ida", drift: 0 },
];

const columns: Column<Row>[] = [
  { key: "title", label: "Record", sortable: true, render: (r) => r.title },
  {
    key: "state",
    label: "State",
    sortable: true,
    render: (r) => <Badge tone={r.state === "open" ? "signal" : "neutral"}>{r.state}</Badge>,
  },
  { key: "owner", label: "Owner", sortable: true, hideOnMobile: true, render: (r) => r.owner },
  { key: "drift", label: "Drift", numeric: true, sortable: true, render: (r) => r.drift },
];

/** Search and facets narrow the rows; a click on a column header sorts them. */
export function FilterSortPattern() {
  // example:start
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [sort, setSort] = useState<TableSort | null>({ key: "drift", dir: "desc" });

  const reset = () => {
    setQuery("");
    setOpen(false);
  };
  const filtered = rows.filter(
    (r) =>
      r.title.toLowerCase().includes(query.trim().toLowerCase()) && (!open || r.state === "open"),
  );
  const shown = sort ? sortRows(filtered, (r) => r[sort.key as keyof Row], sort.dir) : filtered;

  return (
    <Collection
      state={filtered.length === 0 ? "filtered-empty" : "ready"}
      filteredEmpty={{ query: query.trim(), onReset: reset }}
      toolbar={
        <CollectionToolbar
          queryLabel="Filter records"
          query={query}
          onQueryChange={setQuery}
          facets={[{ key: "open", label: "Open", active: open }]}
          onFacet={() => setOpen((on) => !on)}
          onReset={reset}
        />
      }
      pagination={<Pagination total={filtered.length} pageSizes={[25]} />}
    >
      <DataTable
        label="Records"
        columns={columns}
        rows={shown}
        rowKey={(r) => r.id}
        sort={sort}
        onSortChange={setSort}
      />
    </Collection>
  );
  // example:end
}
