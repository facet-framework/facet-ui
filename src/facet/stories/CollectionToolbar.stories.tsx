import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { CollectionToolbar } from "..";

const meta: Meta<typeof CollectionToolbar> = {
  title: "Components/Data display/CollectionToolbar",
  component: CollectionToolbar,
  tags: ["stable"],
  parameters: {
    gallery: { fill: true },
    facet: {
      use: ["Above a `Collection`, for search, facets and the view switch."],
      avoid: ["For a single search field; use SearchField."],
      related: ["SearchField"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof CollectionToolbar>;

export const Primary: Story = {
  args: {
    queryLabel: "Search records",
    facets: [
      { key: "open", label: "Open", count: 12 },
      { key: "closed", label: "Closed", active: true },
    ],
  },
};
