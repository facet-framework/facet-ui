import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { RingMeter, Row } from "..";

const meta: Meta<typeof RingMeter> = {
  title: "Components/Data display/RingMeter",
  component: RingMeter,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For the share of one whole as the main figure of a card."],
      avoid: ["For a share in a list; use Meter."],
      related: ["Meter"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof RingMeter>;

export const Primary: Story = { args: { label: "Covered", value: 0.72, tone: "ok" } };

export const Usage: Story = {
  render: (args) => (
    <Row gap={3}>
      <RingMeter {...args} label="Covered" value={0.72} tone="ok" />
      <RingMeter {...args} label="Planned" value={0.3} tone="plan" />
    </Row>
  ),
};
