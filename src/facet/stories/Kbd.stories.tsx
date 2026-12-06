import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Kbd, Row } from "..";

const meta: Meta<typeof Kbd> = {
  title: "Components/Data display/Kbd",
  component: Kbd,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For a key or a shortcut in running text or a menu."],
      avoid: ["For code; use a code element."],
      related: [],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Kbd>;

export const Primary: Story = { args: { children: "Ctrl" } };

export const Usage: Story = {
  render: (args) => (
    <Row gap={1}>
      <Kbd {...args}>Ctrl</Kbd>
      <Kbd {...args}>K</Kbd>
    </Row>
  ),
};
