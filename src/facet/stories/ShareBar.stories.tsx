import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { ShareBar } from "..";

const meta: Meta<typeof ShareBar> = {
  title: "Components/Data display/ShareBar",
  component: ShareBar,
  tags: ["stable"],
  parameters: {
    gallery: { fill: true },
    facet: {
      use: ["For the parts of a whole in one bar, read at a glance."],
      avoid: ["When parts need a legend the reader can pick from; use Distribution."],
      related: ["Distribution"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof ShareBar>;

export const Primary: Story = {
  args: {
    label: "Records by state",
    parts: [
      { key: "a", value: 12, tone: "ok", label: "Open" },
      { key: "b", value: 6, tone: "warn", label: "Drift" },
      { key: "c", value: 2, tone: "bad", label: "Failed" },
    ],
  },
};
