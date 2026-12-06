import type { Meta, StoryObj } from "@storybook/react-vite";
import { StatesPattern } from "./StatesPattern";

const meta: Meta<typeof StatesPattern> = {
  title: "Patterns/Loading, empty, error and offline",
  tags: ["beta", "!autodocs"],
  component: StatesPattern,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 640 }}>
        <Story />
      </div>
    ),
  ],
};
export default meta;
type Story = StoryObj<typeof StatesPattern>;

/** A skeleton in the shape of the list, named for a screen reader. */
export const Loading: Story = { args: { first: "loading" } };

/** The list as it is meant to be seen. */
export const Ready: Story = { args: { first: "ready" } };

/** Nothing there yet, with the way to fill it. */
export const Empty: Story = { args: { first: "empty" } };

/** It did not come: the measured cause and the retry. */
export const Failed: Story = { args: { first: "error" } };

/** Disconnected: the last known rows stay, the state says since when. */
export const Offline: Story = { args: { first: "offline" } };
