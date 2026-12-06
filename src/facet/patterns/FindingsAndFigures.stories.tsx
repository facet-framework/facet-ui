import type { Meta, StoryObj } from "@storybook/react-vite";
import { Finding, Grid, Metric, Stack } from "..";

/** A page starts with the answer: one result in a sentence, and the figures that back it up. */
const meta: Meta = {
  title: "Patterns/Findings and figures",
  tags: ["beta", "!autodocs"],
};
export default meta;
type Story = StoryObj;

export const Example: Story = {
  render: () => (
    <Stack gap={4}>
      <Finding
        eyebrow="Drift"
        figure="3"
        of="of 12"
        tone="warn"
        sentence="Three records no longer match their scenarios."
      />
      <Grid min={160} gap={3}>
        <Metric label="Records" value={42} />
        <Metric label="Covered" value={30} of={42} tone="ok" />
        <Metric label="Drift" value={null} />
      </Grid>
    </Stack>
  ),
};
