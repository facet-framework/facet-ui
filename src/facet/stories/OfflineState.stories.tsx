import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { OfflineState } from "..";

const meta: Meta<typeof OfflineState> = {
  title: "Components/Feedback/OfflineState",
  component: OfflineState,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For a view that needs a connection the app has lost."],
      avoid: ["For a failed request; use ErrorState."],
      related: ["ErrorState"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof OfflineState>;

export const Primary: Story = { args: { since: "12:04", onReconnect: () => undefined } };
