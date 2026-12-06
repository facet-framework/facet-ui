import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Pyramid } from "..";

const meta: Meta<typeof Pyramid> = {
  title: "Components/Data display/Pyramid",
  component: Pyramid,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.55, fill: true },
    facet: {
      use: ["For layers of a hierarchy that narrow towards the top."],
      avoid: ["For parts of a whole; use Distribution."],
      related: ["Distribution"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Pyramid>;

export const Primary: Story = {
  args: {
    label: "Test levels",
    layers: [
      { key: "e2e", label: "End to end", value: 4 },
      { key: "int", label: "Integration", value: 12 },
      { key: "unit", label: "Unit", value: 40 },
    ],
  },
};
