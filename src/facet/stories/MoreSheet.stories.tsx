import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { MoreSheet } from "..";

const meta: Meta<typeof MoreSheet> = {
  title: "Components/Navigation/MoreSheet",
  component: MoreSheet,
  tags: ["stable"],
  parameters: {
    gallery: { story: "Gallery", scale: 0.5, fill: true },
    facet: {
      use: ["For the areas that do not fit the phone tab bar."],
      avoid: ["On a wide screen; use NavBar."],
      related: ["NavBar"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof MoreSheet>;

export const Primary: Story = {
  args: {
    title: "More",
    items: [
      { key: "drift", label: "Drift", icon: "pulse" },
      { key: "history", label: "History", icon: "history" },
      { key: "settings", label: "Settings", icon: "settings" },
    ],
    choice: {
      label: "Mode",
      options: [
        { key: "dark", label: "Dark" },
        { key: "light", label: "Light" },
      ],
      current: "dark",
    },
  },
};

/**
 * Everything the compact app bar leaves out: the app's actions, the mode switch with its name
 * and the settings, which carry the dot of a page not opened yet.
 */
export const WithBarControls: Story = {
  name: "With the bar's controls",
  globals: { viewport: { value: "mobile" } },
  parameters: { layout: "fullscreen" },
  args: {
    open: true,
    onOpenChange: () => undefined,
    title: "More",
    items: [
      { key: "glossary", label: "Glossary", icon: "book" },
      { key: "decisions", label: "Decisions", icon: "diamond", note: "extension" },
    ],
    modeSwitch: { defaultMode: "dark" },
    settings: { onOpen: () => {}, fresh: true },
  },
};

/** The sheet open, for the tile on the component overview. */
export const Gallery: Story = {
  tags: ["!dev", "!autodocs"],
  parameters: { layout: "fullscreen" },
  args: { ...Primary.args, open: true, onClose: () => undefined },
};
