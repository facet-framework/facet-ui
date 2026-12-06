import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Row, Stack, Surface, Text } from "..";

const meta: Meta<typeof Surface> = {
  title: "Components/Layout/Surface",
  component: Surface,
  tags: ["stable"],
  parameters: {
    facet: {
      use: [
        "For a panel that groups content on the page.",
        "With `pad={false}` for a list of rows.",
      ],
      avoid: ["For a titled part of a page; use Section."],
      related: ["Section"],
      rules: [
        {
          rule: "One surface level per group",
          why: "A card inside a card adds an edge without adding meaning; group inside a surface with space and headings.",
          do: {
            caption: "One surface, the parts separated by space.",
            render: () => (
              <Surface>
                <Stack gap={3}>
                  <Text variant="heading">Coverage</Text>
                  <Text tone="secondary">30 of 42 records are backed.</Text>
                </Stack>
              </Surface>
            ),
          },
          dont: {
            caption: "A surface nested in a surface.",
            render: () => (
              <Surface>
                <Stack gap={3}>
                  <Text variant="heading">Coverage</Text>
                  <Surface variant="raised">30 of 42 records are backed.</Surface>
                </Stack>
              </Surface>
            ),
          },
        },
        {
          rule: "No decorative borders",
          why: "A line separates two things; a border around content that needs no separation is noise.",
          do: {
            caption: "The surface carries its own quiet edge.",
            render: () => <Surface>Three records need a decision.</Surface>,
          },
          dont: {
            caption: "A strong border drawn around the surface.",
            render: () => (
              <Surface style={{ border: "var(--t-size-rule) solid var(--t-border-strong)" }}>
                Three records need a decision.
              </Surface>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Surface>;

export const Primary: Story = { args: { children: "Surface" } };

export const Usage: Story = {
  render: (args) => (
    <Row gap={3}>
      <Surface {...args}>Surface</Surface>
      <Surface {...args} variant="raised">
        Raised
      </Surface>
      <Surface {...args} variant="sunken">
        Sunken
      </Surface>
    </Row>
  ),
};
