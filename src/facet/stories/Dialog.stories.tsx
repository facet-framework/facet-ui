import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, Dialog } from "..";

const meta: Meta<typeof Dialog> = {
  title: "Components/Feedback/Dialog",
  component: Dialog,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.4 },
    facet: {
      use: [
        "For a question that must be answered before the reader goes on.",
        "For a short form that belongs to one action.",
      ],
      avoid: ["For a side task the reader can leave open; use Sheet.", "For a message; use Toast."],
      related: ["Sheet", "Toast"],
      rules: [
        {
          rule: 'Say what happens, not "Are you sure?"',
          why: "The title names the consequence and the button repeats the verb, so the reader can answer without reading twice.",
          do: {
            caption: "Remove 3 records, with the consequence in one sentence.",
            render: () => (
              <Dialog
                open
                inline
                modal={false}
                title="Remove 3 records"
                footer={<Button variant="danger">Remove</Button>}
              >
                They are removed from every view.
              </Dialog>
            ),
          },
          dont: {
            caption: "A question that names nothing, answered with OK.",
            render: () => (
              <Dialog
                open
                inline
                modal={false}
                title="Are you sure?"
                footer={<Button variant="primary">OK</Button>}
              >
                This cannot be undone.
              </Dialog>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Dialog>;

export const Primary: Story = {
  args: {
    open: true,
    inline: true,
    modal: false,
    title: "Remove record",
    footer: <Button variant="danger">Remove</Button>,
    children: "The record is removed from every view.",
  },
};

/** A modal dialog over the page: the scrim covers it and the focus stays inside. */
export const Modal: Story = {
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    title: "Clear history?",
    onOpenChange: () => undefined,
    footer: (
      <>
        <Button variant="quiet">Cancel</Button>
        <Button variant="danger">Clear</Button>
      </>
    ),
    children: "The 86 visited places of this browser are removed.",
  },
};
