import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { IconButton, Row } from "..";

const meta: Meta<typeof IconButton> = {
  title: "Components/Actions/IconButton",
  component: IconButton,
  tags: ["stable"],
  parameters: {
    facet: {
      use: [
        "For a frequent action whose icon is known, such as close, copy or settings.",
        "Where room is short, as in a toolbar or a row.",
      ],
      avoid: ["When the action needs a visible label; use Button."],
      related: ["Button"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof IconButton>;

export const Primary: Story = { args: { icon: "close", label: "Close" } };

export const DefaultAndQuiet: Story = {
  name: "Default and quiet",
  render: (args) => (
    <Row gap={2}>
      <IconButton {...args} icon="close" label="Close" />
      <IconButton {...args} icon="search" label="Search" variant="quiet" />
    </Row>
  ),
};

export const Pressed: Story = {
  render: (args) => <IconButton {...args} icon="pin" label="Pin" pressed />,
};

export const Disabled: Story = {
  name: "Disabled, with a reason",
  render: (args) => (
    <IconButton {...args} icon="trash" label="Remove" disabledReason="The record is locked" />
  ),
};

export const Loading: Story = {
  name: "Loading: the spinner in place of the icon",
  args: { icon: "refresh", label: "Refresh", loading: true },
};
