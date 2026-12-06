import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Field, TextInput } from "..";

const meta: Meta<typeof Field> = {
  title: "Components/Inputs/Field",
  component: Field,
  tags: ["stable"],
  parameters: {
    facet: {
      use: [
        "Around every native input, select and text area, to give it a label, a hint and an error.",
      ],
      avoid: ["For a switch or a segment; they carry their own label."],
      related: [],
      rules: [
        {
          rule: "Every input has a visible label",
          why: "A placeholder disappears as soon as the reader types; the label stays.",
          do: {
            caption: "The label stands above the input.",
            render: () => (
              <Field label="Name">{(id) => <TextInput id={id} placeholder="Ada Lovelace" />}</Field>
            ),
          },
          dont: {
            caption: "Only a placeholder names the input.",
            render: () => <TextInput aria-label="Name" placeholder="Name" />,
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Field>;

export const Primary: Story = {
  args: {
    label: "Name",
    hint: "Shown in lists",
    children: (id) => <TextInput id={id} defaultValue="Ada" />,
  },
};
