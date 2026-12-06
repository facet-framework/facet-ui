import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Badge, Row } from "..";

const meta: Meta<typeof Badge> = {
  title: "Components/Feedback/Badge",
  component: Badge,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For a short status or a count next to a title or in a row."],
      avoid: ["For an action; use Chip or Button.", "For a status without text; use Dot."],
      related: ["Chip", "Button", "Dot"],
      rules: [
        {
          rule: "Tone means state",
          why: "Each intent says one thing; a badge coloured for decoration makes every other badge less clear.",
          do: {
            caption: "Green for a backed record, neutral for a plain count.",
            render: () => (
              <Row gap={2}>
                <Badge tone="ok">backed</Badge>
                <Badge>12 files</Badge>
              </Row>
            ),
          },
          dont: {
            caption: "A plain count in red, to catch the eye.",
            render: () => (
              <Row gap={2}>
                <Badge tone="bad">12 files</Badge>
              </Row>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Badge>;

export const Primary: Story = { args: { children: "Draft" } };

export const Tones: Story = {
  name: "Tones: neutral, ok, warn, plan, bad, signal",
  render: (args) => (
    <Row gap={2} wrap>
      <Badge {...args}>Draft</Badge>
      <Badge {...args} tone="ok">
        Passed
      </Badge>
      <Badge {...args} tone="warn">
        Drift
      </Badge>
      <Badge {...args} tone="plan">
        Planned
      </Badge>
      <Badge {...args} tone="bad">
        Failed
      </Badge>
      <Badge {...args} tone="signal">
        New
      </Badge>
    </Row>
  ),
};

export const Plain: Story = {
  render: (args) => (
    <Badge {...args} plain>
      @facet-tools/ui
    </Badge>
  ),
};
