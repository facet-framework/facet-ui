import { useMemo, useState } from "react";
import { DataTable, Pagination, SearchField, Stack, type Column } from "../../src/facet";
import { ModeSwatch } from "./foundations";
import { TokenName, TokenValue } from "./Specimen";
import { type MigrationEntry, type Mode, migration, type PublicToken, tokensOf } from "./tokens";

/** The value of a role in one mode: a swatch painted by the role for a colour, then the text. */
function ModeValue({ entry, mode }: { entry: PublicToken; mode: Mode }) {
  return (
    <span className="facet-mode-value">
      {entry.type === "color" ? <ModeSwatch name={entry.name} mode={mode} /> : null}
      <TokenValue>{entry.values[mode]}</TokenValue>
    </span>
  );
}

const sameInBothModes = (entry: PublicToken) => entry.values.dark === entry.values.light;

const columns: Column<PublicToken>[] = [
  { key: "name", label: "Role", render: (entry) => <TokenName>{entry.name}</TokenName> },
  {
    key: "dark",
    label: "Dark",
    render: (entry) => <ModeValue entry={entry} mode="dark" />,
  },
  {
    key: "light",
    label: "Light",
    render: (entry) =>
      sameInBothModes(entry) && entry.type !== "color" ? (
        <TokenValue>same</TokenValue>
      ) : (
        <ModeValue entry={entry} mode="light" />
      ),
  },
  { key: "meaning", label: "Meaning", hideOnMobile: true, render: (entry) => entry.description },
];

/** Every public role of the groups: its value in each mode and what it means. */
export function TokenTable({ groups, label }: { groups: string[]; label: string }) {
  return (
    <div className="facet-table-block sb-unstyled">
      <DataTable
        label={label}
        columns={columns}
        rows={tokensOf(...groups)}
        rowKey={(entry) => entry.name}
        dense
      />
    </div>
  );
}

const what = (entry: MigrationEntry) => {
  if (entry.to) return <TokenName>{entry.to}</TokenName>;
  return <span className="facet-value">No successor</span>;
};

const migrationColumns: Column<MigrationEntry>[] = [
  { key: "from", label: "Old name", render: (entry) => <TokenName>{entry.from}</TokenName> },
  { key: "to", label: "New name", render: what },
  {
    key: "change",
    label: "Value change",
    hideOnMobile: true,
    render: (entry) => {
      const notes = [
        entry.valueChange,
        entry.candidates
          ? `By property: ${Object.entries(entry.candidates)
              .filter(([, target]) => target !== entry.to)
              .map(([property, target]) => `${property} → ${target}`)
              .join(", ")}`
          : undefined,
        entry.report,
      ].filter(Boolean);
      return notes.length ? (
        <Stack gap={1}>
          {notes.map((note) => (
            <span key={note}>{note}</span>
          ))}
        </Stack>
      ) : (
        "none"
      );
    },
  },
];

const pageSize = 25;

/** Every retired name with its successor and how the value changes, searchable and paged. */
export function MigrationTable() {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle
      ? migration.filter((entry) =>
          [entry.from, entry.to ?? "", entry.valueChange ?? ""].some((text) =>
            text.toLowerCase().includes(needle),
          ),
        )
      : migration;
  }, [query]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const at = Math.min(page, pages);
  return (
    <Stack gap={3} className="facet-table-block sb-unstyled">
      <SearchField
        label="Filter names"
        value={query}
        placeholder="--t-fs-13, space, ink"
        onChange={(next) => {
          setQuery(next);
          setPage(1);
        }}
      />
      <DataTable
        label="Retired token names"
        columns={migrationColumns}
        rows={rows.slice((at - 1) * pageSize, at * pageSize)}
        rowKey={(entry) => entry.from}
        dense
      />
      {rows.length > pageSize ? (
        <Pagination page={at} pageSize={pageSize} total={rows.length} onPageChange={setPage} />
      ) : null}
    </Stack>
  );
}

export const migrationCount = migration.length;
export const migrationValueChanges = migration.filter((entry) => entry.valueChange).length;
