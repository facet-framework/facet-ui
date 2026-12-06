import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Row, SortHint } from "..";

const meta: Meta<typeof SortHint> = {
  title: "Components/Data display/SortHint",
  component: SortHint,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["Beside a value that shows the order of a list, outside a table header."],
      avoid: ["For a sortable header; use DataTable."],
      related: ["DataTable"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof SortHint>;

export const Primary: Story = { args: { label: "Name", dir: "asc" } };

export const Usage: Story = {
  render: (args) => (
    <Row gap={3}>
      <SortHint {...args} label="Name" dir="asc" />
      <SortHint {...args} label="Date" dir="desc" />
    </Row>
  ),
};
