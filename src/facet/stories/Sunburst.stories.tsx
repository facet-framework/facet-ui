import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Sunburst } from "..";

const meta: Meta<typeof Sunburst> = {
  title: "Components/Data display/Sunburst",
  component: Sunburst,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.45 },
    facet: {
      use: ["For a hierarchy of parts, each sized by value."],
      avoid: ["For one level; use Distribution."],
      related: ["Distribution"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Sunburst>;

export const Primary: Story = {
  args: {
    label: "Records",
    nodes: [
      {
        key: "a",
        label: "Atlas",
        value: 20,
        children: [
          { key: "a1", label: "Views", value: 12 },
          { key: "a2", label: "Reader", value: 8 },
        ],
      },
      { key: "b", label: "Core", value: 14 },
    ],
  },
};
