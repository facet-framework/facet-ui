import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { IconButton, ModeSwitch, Row } from "..";

const meta: Meta<typeof ModeSwitch> = {
  title: "Components/Inputs/ModeSwitch",
  component: ModeSwitch,
  tags: ["new"],
  parameters: {
    facet: {
      use: [
        "In the app bar (`AppBar modeSwitch`) and in the foot of `MoreSheet`, to switch between dark and light.",
      ],
      avoid: [
        "For a palette or more than two modes; use Segment in the settings.",
        "For any other setting that is on or off; use Switch.",
      ],
      related: ["AppBar", "Switch", "Segment"],
      rules: [
        {
          rule: "A switch with one name, not a button whose name flips",
          why: "A screen reader announces “Dark mode, switch, on” and, after a press, “off”. A button that renames itself to the other mode is announced as a new control and never says which mode is on.",
          do: {
            caption: "One name; the state is on or off.",
            render: () => (
              <Row gap={2}>
                <ModeSwitch defaultMode="dark" />
                <ModeSwitch defaultMode="light" />
              </Row>
            ),
          },
          dont: {
            caption: "A button named after the mode it would switch to.",
            render: () => <IconButton icon="sun" label="Light" />,
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof ModeSwitch>;

export const Primary: Story = { args: { defaultMode: "dark" } };

/** Light mode: the switch is off and shows the sun. */
export const Light: Story = { args: { defaultMode: "light" } };

/** With its name beside the icon, as in the foot of the More sheet. */
export const WithLabel: Story = {
  name: "With label",
  args: { defaultMode: "dark", showLabel: true },
};
