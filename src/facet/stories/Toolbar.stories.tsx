import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { IconButton, Toolbar, ToolbarSeparator } from "..";

const meta: Meta<typeof Toolbar> = {
  title: "Components/Actions/Toolbar",
  component: Toolbar,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For a group of related controls above content, such as formatting or view actions."],
      avoid: ["For a few separate buttons; use Row."],
      related: ["Row"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Toolbar>;

export const Primary: Story = {
  args: {
    label: "Format",
    children: (
      <>
        <IconButton icon="close" label="Close" />
        <ToolbarSeparator />
        <IconButton icon="search" label="Search" />
      </>
    ),
  },
};
