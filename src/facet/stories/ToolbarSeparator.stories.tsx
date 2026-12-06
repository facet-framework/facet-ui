import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, Toolbar, ToolbarSeparator } from "..";

const meta: Meta<typeof ToolbarSeparator> = {
  title: "Components/Actions/ToolbarSeparator",
  component: ToolbarSeparator,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["Between groups of controls inside one `Toolbar`."],
      avoid: ["Outside a Toolbar."],
      related: ["Toolbar"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof ToolbarSeparator>;

export const Primary: Story = {
  args: {},
  render: (args) => (
    <Toolbar label="Format">
      <Button size="small">One</Button>
      <ToolbarSeparator {...args} />
      <Button size="small">Two</Button>
    </Toolbar>
  ),
};
