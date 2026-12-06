import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, Row } from "..";

const meta: Meta<typeof Button> = {
  title: "Components/Actions/Button",
  component: Button,
  tags: ["stable"],
  parameters: {
    facet: {
      use: [
        "For an action on the page: save, add, remove, open.",
        'With `variant="primary"` for the one main action of a group.',
        "With `loading` while its action runs: the spinner stands before the label, presses are ignored and the button keeps its focus.",
      ],
      avoid: [
        "To go to another page; give it `href` or use a link.",
        "For an irreversible action; use ConfirmButton.",
        "With an icon only; use IconButton.",
      ],
      related: ["ConfirmButton", "IconButton"],
      rules: [
        {
          rule: "One primary action per group",
          why: "The primary fill says where the reader goes next; two fills make the reader choose between equals.",
          do: {
            caption: "Save is primary, Cancel stays default.",
            render: () => (
              <Row gap={2}>
                <Button variant="primary">Save</Button>
                <Button>Cancel</Button>
              </Row>
            ),
          },
          dont: {
            caption: "Save and Publish both primary in one group.",
            render: () => (
              <Row gap={2}>
                <Button variant="primary">Save</Button>
                <Button variant="primary">Publish</Button>
              </Row>
            ),
          },
        },
        {
          rule: "Mark a button by fill, not by a bright outline",
          why: "The raised fill and the label say that it can be pressed; a strong outline adds a bright ring that pulls the eye away from the content around it.",
          do: {
            caption: "Cancel on its raised fill with a hairline edge.",
            render: () => (
              <Row gap={2}>
                <Button variant="primary">Save</Button>
                <Button>Cancel</Button>
              </Row>
            ),
          },
          dont: {
            caption: "Cancel drawn with the strong outline of an input.",
            render: () => (
              <Row gap={2}>
                <Button variant="primary">Save</Button>
                <Button
                  style={{
                    boxShadow: "inset 0 0 0 var(--t-size-hairline) var(--t-border-strong)",
                  }}
                >
                  Cancel
                </Button>
              </Row>
            ),
          },
        },
        {
          rule: "Name the action with a verb",
          why: "A label that says what happens needs no sentence around it.",
          do: {
            caption: "Remove 3 records.",
            render: () => <Button variant="danger">Remove 3 records</Button>,
          },
          dont: {
            caption: "OK, which says nothing about what happens.",
            render: () => <Button variant="danger">OK</Button>,
          },
        },
        {
          rule: "Keep the label while loading",
          why: "The label says which action is running; the spinner beside it says that it runs. A spinner alone leaves the reader guessing what was pressed.",
          do: {
            caption: "Save keeps its label; the spinner stands before it.",
            render: () => (
              <Button variant="primary" loading>
                Save
              </Button>
            ),
          },
          dont: {
            caption: "The label swapped for dots while the action runs.",
            render: () => (
              <Button variant="primary" loading>
                …
              </Button>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Button>;

export const Primary: Story = { args: { variant: "primary", children: "Save" } };

export const Variants: Story = {
  name: "Variants: default, primary, quiet, danger",
  render: (args) => (
    <Row gap={2}>
      <Button {...args}>Cancel</Button>
      <Button {...args} variant="primary">
        Save
      </Button>
      <Button {...args} variant="quiet">
        Reset
      </Button>
      <Button {...args} variant="danger">
        Remove
      </Button>
    </Row>
  ),
};

export const Sizes: Story = {
  name: "Sizes: default and small",
  render: (args) => (
    <Row gap={2}>
      <Button {...args}>Default</Button>
      <Button {...args} size="small">
        Small
      </Button>
    </Row>
  ),
};

export const Pressed: Story = {
  render: (args) => (
    <Button {...args} pressed>
      Pinned
    </Button>
  ),
};

export const Disabled: Story = {
  name: "Disabled, with a reason",
  render: (args) => (
    <Button {...args} disabledReason="Nothing has changed yet">
      Save
    </Button>
  ),
};

export const Loading: Story = {
  name: "Loading: the spinner before the label",
  args: { loading: true },
  render: (args) => (
    <Row gap={2}>
      <Button {...args} variant="primary">
        Save
      </Button>
      <Button {...args} icon="upload">
        Publish
      </Button>
      <Button {...args} size="small">
        Save
      </Button>
    </Row>
  ),
};
