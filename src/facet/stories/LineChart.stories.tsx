import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { LineChart } from "..";

const meta: Meta<typeof LineChart> = {
  title: "Components/Data display/LineChart",
  component: LineChart,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.6, fill: true },
    facet: {
      use: ["For one or more series over ordered categories, such as weeks."],
      avoid: ["For one small trend inline; use Sparkline."],
      related: ["Sparkline"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof LineChart>;

export const Primary: Story = {
  args: {
    label: "Open records",
    categories: ["Mon", "Tue", "Wed", "Thu"],
    series: [
      { key: "a", label: "Atlas", values: [4, 6, 5, 9] },
      { key: "b", label: "Core", values: [2, 3, null, 4] },
    ],
  },
};
