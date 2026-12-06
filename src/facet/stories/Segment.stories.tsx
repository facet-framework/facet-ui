import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, Row, Segment } from "..";

const meta: Meta<typeof Segment> = {
  title: "Components/Inputs/Segment",
  component: Segment,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For two to five options that switch a view or a mode."],
      avoid: ["For many options; use Select.", "For a setting that is on or off; use Switch."],
      related: ["Select", "Switch"],
      rules: [
        {
          rule: "Selection is raised, never ringed",
          why: "The selected option lifts on the raised surface with its shadow; a ring reads as focus and competes with the real focus ring.",
          do: {
            caption: "The selected option is raised.",
            render: () => (
              <Segment
                label="View"
                defaultValue="list"
                options={[
                  { value: "list", label: "List" },
                  { value: "table", label: "Table" },
                ]}
              />
            ),
          },
          dont: {
            caption: "A coloured ring marks the chosen option.",
            render: () => (
              <Row gap={1}>
                <Button
                  variant="quiet"
                  style={{ outline: "var(--t-size-rule) solid var(--t-intent-signal)" }}
                >
                  List
                </Button>
                <Button variant="quiet">Table</Button>
              </Row>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Segment>;

export const Primary: Story = {
  args: {
    label: "View",
    defaultValue: "list",
    options: [
      { value: "list", label: "List" },
      { value: "table", label: "Table" },
      { value: "cards", label: "Cards" },
    ],
  },
};

export const Selected: Story = {
  render: (args) => (
    <Segment
      {...args}
      label="View"
      defaultValue="list"
      options={[
        { value: "list", label: "List" },
        { value: "table", label: "Table" },
      ]}
    />
  ),
};

export const DisabledOption: Story = {
  name: "Disabled option, with a reason",
  render: (args) => (
    <Segment
      {...args}
      label="View"
      defaultValue="list"
      options={[
        { value: "list", label: "List" },
        { value: "map", label: "Map", disabled: true, reason: "No locations in these records" },
      ]}
    />
  ),
};

export const FullWidth: Story = {
  name: "Full width",
  render: (args) => (
    <Segment
      {...args}
      label="View"
      full
      defaultValue="list"
      options={[
        { value: "list", label: "List" },
        { value: "table", label: "Table" },
      ]}
    />
  ),
};
