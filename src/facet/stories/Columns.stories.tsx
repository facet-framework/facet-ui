import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Columns, Surface } from "..";

const meta: Meta<typeof Columns> = {
  title: "Components/Layout/Columns",
  component: Columns,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.6, fill: true },
    facet: {
      use: ["For a main column beside a side column, or two or three equal columns."],
      avoid: [
        "For as many equal cards as fit; use Grid.",
        "For a list beside a detail with a narrow fallback; use MasterDetail.",
      ],
      related: ["Grid", "MasterDetail"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Columns>;

export const Primary: Story = {
  args: {
    layout: "main-side",
    children: (
      <>
        <Surface>Main</Surface>
        <Surface>Side</Surface>
      </>
    ),
  },
};
