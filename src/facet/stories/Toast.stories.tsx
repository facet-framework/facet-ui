import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Toast, ToastRegion } from "..";

const meta: Meta<typeof Toast> = {
  title: "Components/Feedback/Toast",
  component: Toast,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For a short confirmation after an action, with undo where the action can be undone."],
      avoid: ["For a message that must stay; use EmptyState or an inline notice."],
      related: ["EmptyState"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Toast>;

export const Primary: Story = {
  args: { tone: "ok", duration: null, children: "Note removed", onUndo: () => undefined },
  render: (args) => (
    <ToastRegion inline>
      <Toast {...args} />
    </ToastRegion>
  ),
};

export const Irreversible: Story = {
  name: "Irreversible: no undo",
  args: { tone: "bad", duration: null, irreversible: true, children: "Branch deleted" },
  render: (args) => (
    <ToastRegion inline>
      <Toast {...args} />
    </ToastRegion>
  ),
};
