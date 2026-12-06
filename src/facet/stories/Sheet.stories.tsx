import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, Sheet } from "..";

const meta: Meta<typeof Sheet> = {
  title: "Components/Feedback/Sheet",
  component: Sheet,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.35, fill: true },
    facet: {
      use: [
        "For a task beside the page that the reader can leave open, such as the detail of an item.",
      ],
      avoid: ["For a question that blocks; use Dialog."],
      related: ["Dialog"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Sheet>;

export const Primary: Story = {
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    title: "commit-gate",
    meta: "authoring/guardrails/commit-gate",
    children: "The commit gate refuses a commit while the lint is red.",
    footer: <Button variant="primary">Open</Button>,
    onOpenChange: () => undefined,
  },
};

export const Bottom: Story = {
  name: "From the bottom",
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    side: "bottom",
    title: "Filters",
    children: "Choose what the list shows.",
    onOpenChange: () => undefined,
  },
};
