import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Grid, Icon, iconNames, Row, Stack, Surface, Text } from "..";

const meta: Meta<typeof Icon> = {
  title: "Components/Data display/Icon",
  component: Icon,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["Beside a label, to make a frequent item quicker to find."],
      avoid: ["As the only content of a control; use IconButton."],
      related: ["IconButton"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Icon>;

export const Primary: Story = { args: { name: "close" } };

export const Sizes: Story = {
  render: (args) => (
    <Row gap={3}>
      <Icon {...args} name="search" size={14} />
      <Icon {...args} name="search" size={18} />
      <Icon {...args} name="search" size={24} />
    </Row>
  ),
};

/** Every glyph of the set, by name. */
export const AllIcons: Story = {
  name: "All icons",
  render: (args) => (
    <Grid min={120} gap={2}>
      {iconNames.map((name) => (
        <Surface key={name}>
          <Stack gap={2} align="center">
            <Icon {...args} name={name} size={22} />
            <Text variant="meta" tone="muted" mono>
              {name}
            </Text>
          </Stack>
        </Surface>
      ))}
    </Grid>
  ),
};
