import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Chip, Row } from "..";

const meta: Meta<typeof Chip> = {
  title: "Components/Inputs/Chip",
  component: Chip,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For a filter the reader turns on and off.", "For a tag the reader can remove."],
      avoid: ["For an action; use Button.", "For a read-only status; use Badge."],
      related: ["Button", "Badge"],
      rules: [
        {
          rule: "A pressed chip is raised, not outlined",
          why: "Every selected control in the system lifts; a border of its own makes one chip speak a different language.",
          do: {
            caption: "The active filter is raised.",
            render: () => (
              <Row gap={2}>
                <Chip pressed>accepted</Chip>
                <Chip>proposed</Chip>
              </Row>
            ),
          },
          dont: {
            caption: "The active filter gets a coloured border.",
            render: () => (
              <Row gap={2}>
                <span
                  style={{
                    display: "inline-flex",
                    borderRadius: "var(--t-radius-control)",
                    boxShadow: "0 0 0 var(--t-size-rule) var(--t-intent-signal)",
                  }}
                >
                  <Chip>accepted</Chip>
                </span>
                <Chip>proposed</Chip>
              </Row>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Chip>;

export const Primary: Story = { args: { children: "All" } };

export const Default: Story = {
  render: (args) => <Chip {...args}>All</Chip>,
};

export const Pressed: Story = {
  name: "Pressed, with a count",
  render: (args) => (
    <Chip {...args} defaultPressed count={4}>
      Open
    </Chip>
  ),
};

export const Removable: Story = {
  render: (args) => (
    <Chip {...args} onRemove={() => undefined}>
      Atlas
    </Chip>
  ),
};
