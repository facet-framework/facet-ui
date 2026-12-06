import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { ErrorSummary, Field, TextInput } from "..";

const meta: Meta<typeof ErrorSummary> = {
  title: "Components/Inputs/ErrorSummary",
  component: ErrorSummary,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["At the top of a form that could not be sent because of more than one error."],
      avoid: [
        "For a single field; the error of `Field` is enough.",
        "For a failed request that is not about input; use ErrorState or a Toast.",
      ],
      related: ["Field", "ErrorState", "Toast"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof ErrorSummary>;

export const Primary: Story = {
  args: {
    focusOnShow: false,
    items: [
      { id: "summary-name", message: "Name is empty. Enter a name." },
      { id: "summary-email", message: "Email is not valid. Use name@example.org." },
    ],
  },
};

export const Usage: Story = {
  render: (args) => (
    <>
      <ErrorSummary
        {...args}
        focusOnShow={false}
        items={[
          { id: "summary-name", message: "Name is empty. Enter a name." },
          { id: "summary-email", message: "Email is not valid. Use name@example.org." },
        ]}
      />
      <Field label="Name" id="summary-name" error="Name is empty. Enter a name.">
        {(id, aria) => <TextInput id={id} {...aria} />}
      </Field>
      <Field label="Email" id="summary-email" error="Email is not valid. Use name@example.org.">
        {(id, aria) => <TextInput id={id} {...aria} />}
      </Field>
    </>
  ),
};
