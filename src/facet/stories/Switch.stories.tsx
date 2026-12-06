import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Switch } from "..";

const meta: Meta<typeof Switch> = {
  title: "Components/Inputs/Switch",
  component: Switch,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For a setting that takes effect at once, such as motion or sync."],
      avoid: [
        "For a choice that needs a save; use a checkbox in a form.",
        "For more than two values; use Segment.",
      ],
      related: ["Segment"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Switch>;

export const Primary: Story = {
  args: { label: "Notifications", hint: "Sent when a record drifts", defaultChecked: true },
};

export const On: Story = {
  render: (args) => <Switch {...args} label="Notifications" defaultChecked />,
};

export const Off: Story = {
  render: (args) => <Switch {...args} label="Notifications" />,
};

export const Disabled: Story = {
  name: "Disabled, with a reason",
  render: (args) => (
    <Switch {...args} label="Notifications" disabledReason="Set by your workspace" />
  ),
};
