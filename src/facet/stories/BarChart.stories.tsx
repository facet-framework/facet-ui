import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { BarChart } from "..";

const meta: Meta<typeof BarChart> = {
  title: "Components/Data display/BarChart",
  component: BarChart,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For values compared across a few categories."],
      avoid: [
        "For parts of a whole; use ShareBar or Distribution.",
        "For a trend over time; use LineChart.",
      ],
      related: ["ShareBar", "Distribution", "LineChart"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof BarChart>;

export const Primary: Story = {
  args: {
    label: "Records by area",
    bars: [
      { key: "a", label: "Atlas", value: 42 },
      { key: "b", label: "Core", value: 27 },
      { key: "c", label: "UI", value: 15 },
    ],
  },
};
