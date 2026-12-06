import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Badge, Row } from "..";

const meta: Meta<typeof Row> = {
  title: "Components/Layout/Row",
  component: Row,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For children in a line with one gap, such as buttons."],
      avoid: ["For a column; use Stack.", "For a grid; use Grid."],
      related: ["Stack", "Grid"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Row>;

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
