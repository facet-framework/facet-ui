import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { HistoryMenu } from "..";

const meta: Meta<typeof HistoryMenu> = {
  title: "Components/Navigation/HistoryMenu",
  component: HistoryMenu,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For returning to a page visited earlier."],
      avoid: ["For the path of the current page; use Breadcrumbs."],
      related: ["Breadcrumbs"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof HistoryMenu>;

export const Primary: Story = {
  args: {
    entries: [
      { key: "a", label: "Overview", time: "now", current: true },
      { key: "b", label: "Records", sub: "Atlas", time: "5 min" },
    ],
  },
};
