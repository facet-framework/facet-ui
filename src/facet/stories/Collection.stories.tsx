import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { useState } from "react";
import {
  Badge,
  Collection,
  CollectionToolbar,
  DataTable,
  Pagination,
  type CollectionState,
} from "..";

const sample = {
  adrs480: () =>
    Array.from({ length: 480 }, (_, i) => ({
      number: i + 1,
      title: `Item ${i + 1}`,
      status: "accepted",
      area: "Library",
      refs: 2,
      date: "2026-01-01",
    })),
};

function CollectionDemo({ state, mobile }: { state: CollectionState; mobile?: boolean }) {
  const all = sample.adrs480();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(25);
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" }>({
    key: "date",
    dir: "desc",
  });
  const rows = all.slice((page - 1) * size, page * size);
  return (
    <Collection
      state={state}
      toolbar={
        <CollectionToolbar
          query=""
          queryLabel="Search decisions"
          placeholder="Title, number, person"
          facets={[
            { key: "accepted", label: "accepted", count: 298, active: true },
            { key: "superseded", label: "superseded", count: 77 },
            { key: "proposed", label: "proposed", count: 67 },
            { key: "rejected", label: "rejected", count: 38 },
          ]}
          sortLabel={mobile ? "Date ▼" : undefined}
          groupLabel="Year"
          view="table"
          views={[
            { value: "table", label: "Table", icon: "table" },
            { value: "list", label: "List", icon: "list" },
            { value: "timeline", label: "Timeline", icon: "timeline" },
          ]}
        />
      }
      empty={{ title: "No decisions yet", body: "docs/adr is empty.", icon: "scales" }}
      filteredEmpty={{ query: "sidecar 2019" }}
      error={{
        title: "Directory not readable",
        reason: "repo.list refuses docs/adr: outside the grant.",
        onRetry: () => undefined,
      }}
      pagination={
        <Pagination
          page={page}
          pageSize={size}
          total={all.length}
          onPage={setPage}
          onPageSize={setSize}
          compact={mobile}
        />
      }
    >
      <DataTable
        label="Decisions"
        rows={rows}
        rowKey={(r) => String(r.number)}
        sort={sort}
        onSort={(key) =>
          setSort((s) => ({ key, dir: s.key === key && s.dir === "desc" ? "asc" : "desc" }))
        }
        onRowClick={() => undefined}
        columns={[
          {
            key: "number",
            label: "No.",
            numeric: true,
            sortable: true,
            width: 64,
            render: (r) => <span className="t-mono">{r.number}</span>,
          },
          { key: "title", label: "Title", sortable: true, render: (r) => r.title },
          {
            key: "status",
            label: "Status",
            render: (r) => (
              <Badge
                tone={
                  r.status === "accepted"
                    ? "ok"
                    : r.status === "proposed"
                      ? "signal"
                      : r.status === "superseded"
                        ? "plan"
                        : "bad"
                }
              >
                {r.status}
              </Badge>
            ),
          },
          { key: "area", label: "Area", hideOnMobile: true, render: (r) => r.area },
          {
            key: "refs",
            label: "Items",
            numeric: true,
            sortable: true,
            hideOnMobile: true,
            render: (r) => r.refs,
          },
          {
            key: "date",
            label: "Date",
            sortable: true,
            render: (r) => <span className="t-mono">{r.date}</span>,
          },
        ]}
      />
    </Collection>
  );
}

const meta: Meta<typeof Collection> = {
  title: "Components/Data display/Collection",
  component: Collection,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.6, fill: true },
    facet: {
      use: [
        "Around a list or a table, to show loading, empty, error and filtered states the same way everywhere.",
      ],
      avoid: ["For a static list that is always ready; use the list directly."],
      related: ["CollectionToolbar", "DataTable", "Pagination", "EmptyState", "ErrorState"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Collection>;

export const Primary: Story = {
  args: { state: "ready" },
  render: (args) => <CollectionDemo state={args.state ?? "ready"} />,
};

export const Ready: Story = {
  name: "480 entries",
  render: () => <CollectionDemo state="ready" />,
};
export const Loading: Story = {
  render: () => <CollectionDemo state="loading" />,
};
export const Empty: Story = {
  render: () => <CollectionDemo state="empty" />,
};
export const NoMatches: Story = {
  name: "No matches",
  render: () => <CollectionDemo state="filtered-empty" />,
};
export const Failed: Story = {
  name: "Error",
  render: () => <CollectionDemo state="error" />,
};
export const Mobile: Story = {
  globals: { viewport: { value: "mobile" } },
  // Known axe exception at phone width: button-name.
  parameters: { a11y: { test: "todo" } },
  render: () => <CollectionDemo state="ready" mobile />,
};
