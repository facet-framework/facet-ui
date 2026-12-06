import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { ErrorState } from "..";

const meta: Meta<typeof ErrorState> = {
  title: "Components/Feedback/ErrorState",
  component: ErrorState,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.55, fill: true },
    facet: {
      use: ["For a view whose content could not be loaded, or that the reader may not see."],
      avoid: ["For a field error; use Field's `error`.", "For an empty list; use EmptyState."],
      related: ["Field", "EmptyState"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof ErrorState>;

export const Primary: Story = {
  args: {
    title: "Atlas could not read the records",
    reason: "The file is not readable.",
    onRetry: () => undefined,
  },
};
