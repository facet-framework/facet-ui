import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Distribution } from "..";

const meta: Meta<typeof Distribution> = {
  title: "Components/Data display/Distribution",
  component: Distribution,
  tags: ["stable"],
  parameters: {
    gallery: { fill: true },
    facet: {
      use: ["For the parts of a whole the reader can pick to filter by."],
      avoid: ["For two values; use Meter."],
      related: ["Meter"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Distribution>;

export const Primary: Story = {
  args: {
    label: "Records by state",
    parts: [
      { key: "open", label: "Open", value: 12 },
      { key: "closed", label: "Closed", value: 30 },
      { key: "draft", label: "Draft", value: 4 },
    ],
  },
};
