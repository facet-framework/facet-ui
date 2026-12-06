import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Badge, Stack } from "..";

const meta: Meta<typeof Stack> = {
  title: "Components/Layout/Stack",
  component: Stack,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For children in a column with one gap."],
      avoid: ["For a line; use Row."],
      related: ["Row"],
      rules: [
        {
          rule: "Space from the scale",
          why: "Eight steps keep every distance in proportion; a value between them is a step nobody chose.",
          do: {
            caption: "A gap of the md step.",
            render: () => (
              <Stack gap={3}>
                <Badge>first</Badge>
                <Badge>second</Badge>
              </Stack>
            ),
          },
          dont: {
            caption: "A gap of 10 px, off the scale.",
            render: () => (
              <Stack style={{ gap: "10px" }}>
                <Badge>first</Badge>
                <Badge>second</Badge>
              </Stack>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Stack>;

export const Primary: Story = {
  args: {
    gap: 2,
    children: (
      <>
        <Badge>One</Badge>
        <Badge>Two</Badge>
        <Badge>Three</Badge>
      </>
    ),
  },
};
