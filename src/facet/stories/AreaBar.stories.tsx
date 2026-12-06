import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { AreaBar } from "..";

const meta: Meta<typeof AreaBar> = {
  title: "Components/Navigation/AreaBar",
  component: AreaBar,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For the title of an area and the links or tabs between its pages."],
      avoid: [
        "For choosing among few values; use Segment.",
        "For tabs inside a page without a title; use Tabs.",
      ],
      related: ["Segment", "Tabs"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof AreaBar>;

export const Primary: Story = {
  args: {
    title: "Records",
    meta: "12 open",
    variant: "tabs",
    defaultValue: "open",
    tabs: [
      { value: "open", label: "Open" },
      { value: "closed", label: "Closed" },
    ],
  },
};
