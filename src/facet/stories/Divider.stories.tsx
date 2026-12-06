import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Divider, Row, Stack, Text } from "..";

const meta: Meta<typeof Divider> = {
  title: "Components/Layout/Divider",
  component: Divider,
  tags: ["stable"],
  parameters: {
    gallery: { fill: true },
    facet: {
      use: ["Between groups of items that are not rows of a list."],
      avoid: [
        "Between the items of a list; ListRow and DataTable draw their own lines.",
        "Between the actions of a toolbar; use ToolbarSeparator.",
      ],
      related: ["ListRow", "DataTable", "ToolbarSeparator"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Divider>;

export const Primary: Story = { args: {} };

export const Usage: Story = {
  render: (args) => (
    <Stack gap={3}>
      <Text>Scenarios</Text>
      <Divider {...args} />
      <Row gap={3}>
        <Text>Active</Text>
        <Divider {...args} orientation="vertical" strength="strong" />
        <Text>Planned</Text>
      </Row>
    </Stack>
  ),
};
