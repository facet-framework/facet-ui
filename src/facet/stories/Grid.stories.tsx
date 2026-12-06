import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Grid, Surface } from "..";

const meta: Meta<typeof Grid> = {
  title: "Components/Layout/Grid",
  component: Grid,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.6, fill: true },
    facet: {
      use: ["For cards or metrics in as many equal columns as fit."],
      avoid: ["For one line of items; use Row.", "For a column; use Stack."],
      related: ["Row", "Stack"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Grid>;

export const Primary: Story = {
  args: {
    min: 120,
    gap: 2,
    children: (
      <>
        <Surface>One</Surface>
        <Surface>Two</Surface>
        <Surface>Three</Surface>
      </>
    ),
  },
};
