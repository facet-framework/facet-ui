import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Treemap } from "..";

const meta: Meta<typeof Treemap> = {
  title: "Components/Data display/Treemap",
  component: Treemap,
  tags: ["stable"],
  parameters: {
    gallery: { fill: true },
    facet: {
      use: ["For many parts of a whole, sized by value."],
      avoid: ["For few parts; use ShareBar."],
      related: ["ShareBar"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Treemap>;

export const Primary: Story = {
  args: {
    label: "Records by area",
    items: [
      { key: "a", label: "Atlas", value: 40 },
      { key: "b", label: "Core", value: 25 },
      { key: "c", label: "UI", value: 15 },
    ],
  },
};
