import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Avatar } from "..";

const meta: Meta<typeof Avatar> = {
  title: "Components/Data display/Avatar",
  component: Avatar,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For a person or an agent in a list, a header or a comment."],
      avoid: ["For a count or a state alone; use Badge or Dot."],
      related: ["Badge", "Dot"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Avatar>;

export const Primary: Story = { args: { name: "Ada Lovelace" } };

export const Default: Story = {
  render: (args) => <Avatar {...args} name="Ada Lovelace" />,
};

export const WithStatus: Story = {
  name: "With status",
  render: (args) => <Avatar {...args} name="Grace Hopper" status="ok" />,
};

export const Loading: Story = {
  render: (args) => <Avatar {...args} name="Alan Turing" loading />,
};
