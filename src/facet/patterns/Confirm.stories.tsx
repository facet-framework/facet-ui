import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { ConfirmPattern } from "./ConfirmPattern";

const meta: Meta<typeof ConfirmPattern> = {
  title: "Patterns/Confirm and undo",
  tags: ["beta", "!autodocs"],
  component: ConfirmPattern,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 560 }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof ConfirmPattern>;

/** Both ways at rest: a row with a plain Remove, and a button that asks twice. */
export const Flow: Story = {};

/** A reversible removal is done at once and the toast offers Undo. */
export const Undo: Story = {
  play: async ({ canvasElement }) => {
    const list = within(canvasElement);
    await userEvent.click(list.getAllByRole("button", { name: "Remove" })[0]);
    await expect(list.getByRole("button", { name: "Undo" })).toBeVisible();
  },
};

/** An irreversible action arms first and names itself again. */
export const Armed: Story = {
  play: async ({ canvasElement }) => {
    const list = within(canvasElement);
    await userEvent.click(list.getByRole("button", { name: "Delete board" }));
    await expect(list.getByRole("button", { name: "Confirm: Delete board" })).toHaveFocus();
  },
};
