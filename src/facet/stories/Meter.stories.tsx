import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Meter, Stack } from "..";

const meta: Meta<typeof Meter> = {
  title: "Components/Data display/Meter",
  component: Meter,
  tags: ["stable"],
  parameters: {
    gallery: { fill: true },
    facet: {
      use: ["For the share of one whole as a bar, such as coverage."],
      avoid: ["For several parts; use Distribution."],
      related: ["Distribution"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Meter>;

export const Primary: Story = { args: { label: "Covered", value: 0.7, tone: "ok" } };

export const Usage: Story = {
  render: (args) => (
    <Stack gap={2}>
      <Meter {...args} label="Covered" value={0.7} tone="ok" />
      <Meter {...args} label="Planned" value={0.3} tone="plan" thin />
    </Stack>
  ),
};
