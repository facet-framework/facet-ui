import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { DataTable } from "..";

/** One row of the example: a component and how many states it has. */
type CountRow = { name: string; count: number };

const meta: Meta<typeof DataTable<CountRow>> = {
  title: "Components/Data display/DataTable",
  component: DataTable,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For rows with several values the reader compares, sorts or picks."],
      avoid: ["For a list of a few rows without columns; use ListRow."],
      related: ["ListRow"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof DataTable<CountRow>>;

export const Primary: Story = {
  args: {
    label: "Components",
    dense: true,
    rowKey: (row: CountRow) => row.name,
    rows: [
      { name: "Button", count: 4 },
      { name: "Badge", count: 6 },
    ],
    columns: [
      { key: "name", label: "Name", render: (row: CountRow) => row.name },
      {
        key: "count",
        label: "States",
        numeric: true,
        render: (row: CountRow) => row.count,
      },
    ],
  },
};
