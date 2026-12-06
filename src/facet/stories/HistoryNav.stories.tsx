import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { HistoryMenu, HistoryNav } from "..";

const meta: Meta<typeof HistoryNav> = {
  title: "Components/Navigation/HistoryNav",
  component: HistoryNav,
  tags: ["stable"],
  parameters: {
    facet: {
      use: [
        "For back and forward inside an app that keeps its own history, in the `lead` slot of AppBar.",
      ],
      avoid: [
        "For links between pages; use NavBar.",
        "For the way up a hierarchy; use Breadcrumbs.",
      ],
      related: ["AppBar", "HistoryMenu", "NavBar"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof HistoryNav>;

export const Primary: Story = { args: { canBack: true, canForward: false } };

/**
 * Nothing to go back or forward to: both buttons are disabled and their names say why, so the
 * reason is read, not only greyed out.
 */
export const NoHistory: Story = {
  name: "Nothing to go back to",
  args: { canBack: false, canForward: false },
};

/** The history button opens the visited places; a right click on Back opens them too. */
export const WithMenu: Story = {
  name: "With the history menu",
  args: { canBack: true, canForward: true },
  render: function Render(args) {
    const [open, setOpen] = useState(false);
    return (
      <HistoryNav
        {...args}
        history={{
          open,
          onToggle: () => setOpen((value) => !value),
          menu: (
            <HistoryMenu
              entries={[
                { key: "2", label: "Commit gate", sub: "Record", icon: "document", current: true },
                { key: "1", label: "Overview", sub: "Area", icon: "home", time: "5 min" },
              ]}
              onPick={() => setOpen(false)}
              onClose={() => setOpen(false)}
            />
          ),
        }}
      />
    );
  },
};

/** The phone form: only Back, without a frame. */
export const Compact: Story = { args: { canBack: true, canForward: false, compact: true } };
