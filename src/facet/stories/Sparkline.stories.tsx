import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Sparkline } from "..";

const meta: Meta<typeof Sparkline> = {
  title: "Components/Data display/Sparkline",
  component: Sparkline,
  tags: ["stable"],
  parameters: {
    gallery: { fill: true },
    facet: {
      use: ["For a small trend inside a row, a card or a sentence."],
      avoid: ["For a trend the reader needs to read exactly; use LineChart."],
      related: ["LineChart"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Sparkline>;

export const Primary: Story = {
  args: { label: "Open records", values: [4, 6, 5, 9, 7, 10], area: true },
};
