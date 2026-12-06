import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Menu } from "..";

const meta: Meta<typeof Menu> = {
  title: "Components/Actions/Menu",
  component: Menu,
  tags: ["stable"],
  parameters: {
    facet: {
      use: [
        "For a set of actions that do not fit as buttons.",
        "For actions on one item, opened from a button or a row; MenuButton composes the button.",
        'For one choice that opens from a button, e.g. a role, with `select: "single"` on its group.',
      ],
      avoid: ["For choosing a value in a form; use Select or Segment."],
      related: ["MenuButton", "Select", "Segment"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Menu>;

export const Primary: Story = {
  args: {
    label: "Actions",
    groups: [
      {
        label: "Record",
        items: [
          { key: "open", label: "Open" },
          { key: "copy", label: "Copy link" },
        ],
      },
    ],
  },
};

/** A group of choices: with `select: "single"` the items are radios and one is checked. */
export const SingleChoice: Story = {
  name: "Single choice",
  args: {
    label: "Role",
    groups: [
      {
        label: "Role",
        select: "single",
        items: [
          { key: "developer", label: "Developer", checked: true },
          { key: "lead", label: "Lead" },
          { key: "product", label: "Product" },
          { key: "support", label: "Support" },
        ],
      },
    ],
  },
};
