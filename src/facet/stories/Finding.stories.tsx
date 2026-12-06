import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Finding } from "..";

const meta: Meta<typeof Finding> = {
  title: "Components/Data display/Finding",
  component: Finding,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.55 },
    facet: {
      use: ["At the head of a page, for the one result the page is about."],
      avoid: ["For several figures; use Metric."],
      related: ["Metric"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Finding>;

export const Primary: Story = {
  args: {
    eyebrow: "Drift",
    figure: "3",
    of: "of 12",
    tone: "warn",
    sentence: "Three records no longer match their scenarios.",
  },
};
