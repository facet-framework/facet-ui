import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { FormPattern } from "./FormPattern";

const meta: Meta<typeof FormPattern> = {
  title: "Patterns/Form",
  tags: ["beta", "!autodocs"],
  component: FormPattern,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 480 }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof FormPattern>;

/** A form at rest: nothing is judged before the first submit. */
export const Flow: Story = {};

/** The first submit failed: the summary at the top, the error at each field, focus on the summary. */
export const Invalid: Story = {
  play: async ({ canvasElement }) => {
    const form = within(canvasElement);
    await userEvent.type(form.getByLabelText("Email"), "mara@");
    await userEvent.click(form.getByRole("button", { name: "Save contact" }));
    await expect(form.getByRole("alert")).toHaveFocus();
  },
};

/** The errors are fixed one by one while the summary follows. */
export const Corrected: Story = {
  play: async ({ canvasElement }) => {
    const form = within(canvasElement);
    await userEvent.click(form.getByRole("button", { name: "Save contact" }));
    await userEvent.type(form.getByLabelText("Name"), "Mara Voss");
    await expect(form.getByRole("alert")).toHaveTextContent("1 entry needs a change");
  },
};
