import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, IconButton, Row, TooltipLayer } from "..";

const meta: Meta<typeof TooltipLayer> = {
  title: "Components/Feedback/TooltipLayer",
  component: TooltipLayer,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["Once per app; the shell renders it, so every `title` becomes a tooltip."],
      avoid: ["More than once per app; the shell renders it."],
      related: [],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof TooltipLayer>;

export const Primary: Story = {
  args: {},
  render: (args) => (
    <>
      <Row gap={2}>
        <IconButton icon="copy" label="Copy link" />
        <Button title="Saves the record and closes the sheet">Save</Button>
      </Row>
      <TooltipLayer {...args} />
    </>
  ),
};
