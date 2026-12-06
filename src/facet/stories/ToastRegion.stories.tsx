import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Toast, ToastRegion } from "..";

const meta: Meta<typeof ToastRegion> = {
  title: "Components/Feedback/ToastRegion",
  component: ToastRegion,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["Once per app, to hold and announce the toasts."],
      avoid: ["More than once per app."],
      related: [],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof ToastRegion>;

export const Primary: Story = {
  args: { inline: true },
  render: (args) => (
    <ToastRegion {...args}>
      <Toast tone="ok" duration={null} onUndo={() => undefined}>
        Note removed
      </Toast>
      <Toast duration={null}>Link copied</Toast>
    </ToastRegion>
  ),
};
