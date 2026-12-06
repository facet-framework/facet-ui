import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, IconButton, Toolbar, ToolbarSeparator } from "..";

/** Several related actions sit together, and the keyboard must not need a stop for each of them. */
const meta: Meta = {
  title: "Patterns/Toolbar of actions",
  tags: ["beta", "!autodocs"],
};
export default meta;
type Story = StoryObj;

export const Example: Story = {
  render: () => (
    <Toolbar label="Record actions">
      <IconButton icon="search" label="Find" />
      <IconButton icon="close" label="Close" />
      <ToolbarSeparator />
      <Button size="small">Share</Button>
    </Toolbar>
  ),
};
