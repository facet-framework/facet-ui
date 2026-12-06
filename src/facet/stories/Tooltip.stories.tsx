import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Tooltip } from "..";

const meta: Meta<typeof Tooltip> = {
  title: "Components/Feedback/Tooltip",
  component: Tooltip,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For the name or shortcut of a control whose label is an icon."],
      avoid: ["For text the reader needs; put it on the page."],
      related: [],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Tooltip>;

export const Primary: Story = { args: { children: "Opens the record" } };
