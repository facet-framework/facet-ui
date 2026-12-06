import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { BandChart } from "..";

const meta: Meta<typeof BandChart> = {
  title: "Components/Data display/BandChart",
  component: BandChart,
  tags: ["stable"],
  parameters: {
    gallery: { fill: true },
    facet: {
      use: ["For a range of values with its median, such as durations."],
      avoid: ["For a single value; use Meter."],
      related: ["Meter"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof BandChart>;

export const Primary: Story = {
  args: { label: "Cycle time", min: 2, max: 14, median: 6, band: { low: 4, high: 9 } },
};
