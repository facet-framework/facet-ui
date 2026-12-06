import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Metric, OverviewLayout, Surface } from "..";

const meta: Meta<typeof OverviewLayout> = {
  title: "Templates/OverviewLayout",
  component: OverviewLayout,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.4, fill: true },
    facet: {
      use: ["For a dashboard: heading, key figures, main content and an aside."],
      avoid: ["For a list with a detail; use MasterDetail."],
      related: ["MasterDetail"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof OverviewLayout>;

export const Primary: Story = {
  args: {
    title: "Overview",
    meta: "Updated just now",
    figures: [
      <Metric key="a" label="Open" value={12} />,
      <Metric key="b" label="Done" value={48} />,
    ],
    aside: <Surface>Aside</Surface>,
    children: (
      <>
        <Surface>Main</Surface>
      </>
    ),
  },
};
