import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Pagination } from "..";

const meta: Meta<typeof Pagination> = {
  title: "Components/Navigation/Pagination",
  component: Pagination,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.6, fill: true },
    facet: {
      use: ["For a collection too long for one screen."],
      avoid: ["For a short list; show it whole."],
      related: [],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Pagination>;

export const Primary: Story = { args: { total: 125, defaultPageSize: 25, pageSizes: [25, 50] } };
