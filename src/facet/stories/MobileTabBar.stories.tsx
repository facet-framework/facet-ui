import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { MobileTabBar } from "..";

const meta: Meta<typeof MobileTabBar> = {
  title: "Components/Navigation/MobileTabBar",
  component: MobileTabBar,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For the areas of an app at the bottom of a phone."],
      avoid: ["On a wide screen; use NavBar."],
      related: ["NavBar"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof MobileTabBar>;

export const Primary: Story = {
  args: {
    items: [
      { key: "home", label: "Overview", icon: "close", current: true },
      { key: "search", label: "Search", icon: "search" },
    ],
  },
};
