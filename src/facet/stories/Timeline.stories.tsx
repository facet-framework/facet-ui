import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Timeline } from "..";

const meta: Meta<typeof Timeline> = {
  title: "Components/Data display/Timeline",
  component: Timeline,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For events in time order, such as the history of a record."],
      avoid: ["For counts over time; use DateHistogram."],
      related: ["DateHistogram"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Timeline>;

export const Primary: Story = {
  args: {
    label: "Activity",
    items: [
      { key: "a", title: "Scenario passed", time: "10:02", tone: "ok" },
      {
        key: "b",
        title: "Drift found",
        time: "09:40",
        tone: "warn",
        body: "Three records changed.",
      },
    ],
  },
};
