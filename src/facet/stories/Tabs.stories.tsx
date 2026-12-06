import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Tabs } from "..";

const meta: Meta<typeof Tabs> = {
  title: "Components/Navigation/Tabs",
  component: Tabs,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For switching between views of the same content inside a page."],
      avoid: ["For links between pages; use AreaBar.", "For a choice of value; use Segment."],
      related: ["AreaBar", "Segment"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Tabs>;

export const Primary: Story = {
  args: {
    label: "Records",
    defaultValue: "open",
    items: [
      { value: "open", label: "Open", count: 12 },
      { value: "closed", label: "Closed" },
    ],
  },
};
