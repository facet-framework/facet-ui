import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, Section } from "..";

const meta: Meta<typeof Section> = {
  title: "Components/Layout/Section",
  component: Section,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For each titled part of a page."],
      avoid: ["For a card with its own surface; use Surface."],
      related: ["Surface"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Section>;

export const Primary: Story = {
  args: { title: "Open", meta: 3, actions: <Button size="small">Add</Button>, children: "Content" },
};
