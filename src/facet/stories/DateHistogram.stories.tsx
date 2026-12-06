import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { DateHistogram } from "..";

const meta: Meta<typeof DateHistogram> = {
  title: "Components/Data display/DateHistogram",
  component: DateHistogram,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.6, fill: true },
    facet: {
      use: ["For events counted per day, week or month."],
      avoid: ["For categories without time; use BarChart."],
      related: ["BarChart"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof DateHistogram>;

export const Primary: Story = {
  args: {
    label: "Commits per day",
    events: [
      { date: "2026-10-01" },
      { date: "2026-10-01" },
      { date: "2026-10-02" },
      { date: "2026-10-04" },
    ],
  },
};
