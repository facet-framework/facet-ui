import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { LoadingState } from "..";

const meta: Meta<typeof LoadingState> = {
  title: "Components/Feedback/LoadingState",
  component: LoadingState,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.6, fill: true },
    facet: {
      use: ["For a list, a table or a surface while its content loads."],
      avoid: ["For an action in progress; use `loading` on the control or a Spinner."],
      related: ["Spinner"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof LoadingState>;

export const Primary: Story = { args: { variant: "list", rows: 3 } };
