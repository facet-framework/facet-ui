import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { CalendarHeatmap } from "..";

const meta: Meta<typeof CalendarHeatmap> = {
  title: "Components/Data display/CalendarHeatmap",
  component: CalendarHeatmap,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.7 },
    facet: {
      use: ["For activity per day over months."],
      avoid: ["For counts over a short range; use DateHistogram."],
      related: ["DateHistogram"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof CalendarHeatmap>;

export const Primary: Story = {
  args: {
    label: "Commits",
    from: "2026-10-01",
    to: "2026-10-28",
    days: [
      { date: "2026-10-05", count: 3 },
      { date: "2026-10-12", count: 9 },
      { date: "2026-10-20", count: 5 },
    ],
  },
};
