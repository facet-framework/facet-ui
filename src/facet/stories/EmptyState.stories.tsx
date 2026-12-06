import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, EmptyState } from "..";

const meta: Meta<typeof EmptyState> = {
  title: "Components/Feedback/EmptyState",
  component: EmptyState,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.55, fill: true },
    facet: {
      use: [
        "For a list or a view with nothing in it yet.",
        "For a filter that leaves nothing, with a reset.",
      ],
      avoid: ["For an error; use ErrorState.", "While loading; use LoadingState."],
      related: ["ErrorState", "LoadingState"],
      rules: [
        {
          rule: "Offer the next step",
          why: "An empty view is a starting point; the action tells the reader how to fill it.",
          do: {
            caption: "The empty list offers to add the first record.",
            render: () => (
              <EmptyState
                title="No records yet"
                body="Records appear here once they are written."
                action={<Button variant="primary">Add record</Button>}
              />
            ),
          },
          dont: {
            caption: "The empty list only says that nothing is there.",
            render: () => <EmptyState title="Nothing here" />,
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof EmptyState>;

export const Primary: Story = {
  args: {
    title: "No records yet",
    body: "Records appear here once a scenario has run.",
    action: <Button variant="primary">Create the first record</Button>,
  },
};
