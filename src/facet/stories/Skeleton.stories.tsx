import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Skeleton, Stack } from "..";

const meta: Meta<typeof Skeleton> = {
  title: "Components/Feedback/Skeleton",
  component: Skeleton,
  tags: ["stable"],
  parameters: {
    gallery: { fill: true },
    facet: {
      use: ["For one block of content while it loads, in the shape it will have."],
      avoid: ["For a whole list; use LoadingState."],
      related: ["LoadingState"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Skeleton>;

export const Primary: Story = { args: { width: 240, height: 16 } };

export const Usage: Story = {
  render: (args) => (
    <Stack gap={2}>
      <Skeleton {...args} width={240} height={16} />
      <Skeleton {...args} width={160} height={16} />
    </Stack>
  ),
};
