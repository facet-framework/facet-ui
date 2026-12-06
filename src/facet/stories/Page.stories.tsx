import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Page, Surface } from "..";

const meta: Meta<typeof Page> = {
  title: "Components/Layout/Page",
  component: Page,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.7, fill: true },
    facet: {
      use: ["For the column of every page inside the shell."],
      avoid: ["Outside the shell."],
      related: [],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Page>;

export const Primary: Story = {
  args: {
    variant: "narrow",
    children: (
      <>
        <Surface>Content</Surface>
      </>
    ),
  },
};
