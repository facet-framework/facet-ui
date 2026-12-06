import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Spinner } from "..";

const meta: Meta<typeof Spinner> = {
  title: "Components/Feedback/Spinner",
  component: Spinner,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For work in progress that has no shape yet, such as a request sent from a button."],
      avoid: ["For content that loads; use LoadingState or Skeleton."],
      related: ["LoadingState", "Skeleton"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Spinner>;

export const Primary: Story = { args: { label: "Loading" } };
