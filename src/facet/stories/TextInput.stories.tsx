import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Field, TextInput } from "..";

const meta: Meta<typeof TextInput> = {
  title: "Components/Inputs/TextInput",
  component: TextInput,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For one line of text: a title, a name, a path."],
      avoid: ["For several lines; use TextArea.", "For filtering; use SearchField."],
      related: ["TextArea", "SearchField"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof TextInput>;

export const Primary: Story = {
  args: { placeholder: "Ada Lovelace" },
  render: (args) => <Field label="Name">{(id) => <TextInput {...args} id={id} />}</Field>,
};

export const Default: Story = {
  render: (args) => (
    <Field label="Name">{(id) => <TextInput {...args} id={id} placeholder="Ada Lovelace" />}</Field>
  ),
};

export const Mono: Story = {
  render: (args) => (
    <Field label="Record id">
      {(id) => <TextInput {...args} id={id} mono defaultValue="atlas.reader" />}
    </Field>
  ),
};

export const Invalid: Story = {
  render: (args) => (
    <Field label="Email" error="Enter an address with an @">
      {(id, aria) => <TextInput {...args} id={id} {...aria} defaultValue="ada" />}
    </Field>
  ),
};

export const Disabled: Story = {
  render: (args) => (
    <Field label="Owner">
      {(id) => <TextInput {...args} id={id} disabled defaultValue="Core" />}
    </Field>
  ),
};
