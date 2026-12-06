import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { DepthDeck, Surface } from "..";

const meta: Meta<typeof DepthDeck<string>> = {
  title: "Components/Data display/DepthDeck",
  component: DepthDeck,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.85 },
    facet: {
      use: ["For a stack of cards where one has focus and the others recede."],
      avoid: ["For a plain list; use ListRow."],
      related: ["ListRow"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof DepthDeck<string>>;

export const Primary: Story = {
  args: {
    label: "Steps",
    items: ["Plan", "Build", "Review"],
    focus: 1,
    render: (item) => <Surface>{item}</Surface>,
  },
};
