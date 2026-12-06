import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { ConfirmButton } from "..";

const meta: Meta<typeof ConfirmButton> = {
  title: "Components/Actions/ConfirmButton",
  component: ConfirmButton,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For an action that cannot be undone, such as deleting a branch."],
      avoid: ["For a reversible action; use Button and offer undo with Toast."],
      related: ["Button", "Toast"],
      rules: [
        {
          rule: "Confirm only what cannot be undone",
          why: "A second press is friction; spend it where a mistake costs data, and offer undo everywhere else.",
          do: {
            caption: "Deleting a branch asks for a second press.",
            render: () => <ConfirmButton label="Delete branch" onConfirm={() => true} />,
          },
          dont: {
            caption: "Archiving, which can be undone, asks as well.",
            render: () => <ConfirmButton label="Archive" onConfirm={() => true} />,
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof ConfirmButton>;

export const Primary: Story = {
  args: {
    label: "Remove record",
    armedLabel: "Press again to remove",
    doneLabel: "Removed",
    variant: "danger",
    onConfirm: () => true,
  },
};
