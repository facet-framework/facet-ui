import type { Meta, StoryObj } from "@storybook/react-vite";
import { Distribution, ShareBar, Stack } from "..";

/** The reader wants to see how a whole splits into parts, at a glance, with the numbers still readable. */
const meta: Meta = {
  title: "Patterns/Show a distribution",
  tags: ["beta", "!autodocs"],
};
export default meta;
type Story = StoryObj;

export const Example: Story = {
  render: () => (
    <Stack gap={4}>
      <Distribution
        label="Records by state"
        parts={[
          { key: "open", label: "Open", value: 12 },
          { key: "closed", label: "Closed", value: 30 },
          { key: "draft", label: "Draft", value: 4 },
        ]}
      />
      <ShareBar
        label="Records by state"
        parts={[
          { key: "a", value: 12, tone: "ok", label: "Open" },
          { key: "b", value: 6, tone: "warn", label: "Drift" },
          { key: "c", value: 2, tone: "bad", label: "Failed" },
        ]}
      />
    </Stack>
  ),
};
