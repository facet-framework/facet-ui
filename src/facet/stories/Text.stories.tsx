import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Stack, Text } from "..";

const meta: Meta<typeof Text> = {
  title: "Components/Data display/Text",
  component: Text,
  tags: ["stable"],
  parameters: {
    facet: {
      use: [
        "For text that needs a type role or a colour role and is not a heading of a page or section.",
      ],
      avoid: [
        "For a page or section heading; use Page or Section, which carry the heading level.",
        "For a figure with its label; use Metric.",
      ],
      related: ["Page", "Section", "Metric"],
      rules: [
        {
          rule: "Mono for identifiers, not for sentences",
          why: "Mono says: copy me exactly. A sentence in mono reads slower and looks like code.",
          do: {
            caption: "The path is mono, the sentence is not.",
            render: () => (
              <Text>
                Moved to <Text mono>docs/adr/0007.md</Text>
              </Text>
            ),
          },
          dont: {
            caption: "The whole sentence in mono.",
            render: () => <Text mono>Moved to docs/adr/0007.md</Text>,
          },
        },
        {
          rule: "Colour from a role, never a raw value",
          why: "A role follows the mode and forced colours; a raw value is right in one mode at best.",
          do: {
            caption: "Supporting text in the secondary role.",
            render: () => <Text tone="secondary">Updated two days ago</Text>,
          },
          dont: {
            caption: "Supporting text in a hand-picked grey.",
            // The don't side shows the raw colour on purpose.
            // eslint-disable-next-line facet/no-inline-color
            render: () => <Text style={{ color: "gray" }}>Updated two days ago</Text>,
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Text>;

export const Primary: Story = {
  args: { variant: "micro", tone: "muted", caps: true, children: "Owner" },
};

export const Usage: Story = {
  render: (args) => (
    <Stack gap={1}>
      <Text {...args} variant="micro" tone="muted" caps>
        Owner
      </Text>
      <Text {...args} as="p" variant="lead">
        Every record has a team and an entry point in code.
      </Text>
      <Text {...args} variant="meta" tone="muted" mono>
        docs/facets/features/checkout.yaml
      </Text>
    </Stack>
  ),
};
