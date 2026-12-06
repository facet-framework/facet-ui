import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { ColorSwatches } from "..";

const meta: Meta<typeof ColorSwatches> = {
  title: "Components/Inputs/ColorSwatches",
  component: ColorSwatches,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For choosing a colour from a fixed set."],
      avoid: ["For a choice among text options; use Segment."],
      related: ["Segment"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof ColorSwatches>;

export const Primary: Story = {
  args: {
    label: "Colour",
    defaultValue: "blue",
    options: [
      { value: "blue", label: "Blue", color: "#4f7cff" },
      { value: "green", label: "Green", color: "#2fb67c" },
      { value: "amber", label: "Amber", color: "#e0a030" },
    ],
  },
};
