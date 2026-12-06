import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Field, TextArea } from "..";

const meta: Meta<typeof TextArea> = {
  title: "Components/Inputs/TextArea",
  component: TextArea,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For text of several lines: a description, a note, a message."],
      avoid: ["For one line; use TextInput."],
      related: ["TextInput"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof TextArea>;

export const Primary: Story = {
  args: { rows: 3 },
  render: (args) => <Field label="Note">{(id) => <TextArea {...args} id={id} />}</Field>,
};

export const Usage: Story = {
  render: (args) => <Field label="Note">{(id) => <TextArea {...args} id={id} rows={3} />}</Field>,
};
