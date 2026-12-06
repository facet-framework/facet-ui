import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { ListRow, SettingsNav, Surface, type SettingsNavItem } from "..";

const sections: SettingsNavItem[] = [
  { key: "appearance", label: "Appearance", sub: "Palette, mode, motion", icon: "theme" },
  { key: "language", label: "Language", sub: "Interface, contents, dates", icon: "globe" },
  {
    key: "history",
    label: "History & storage",
    sub: "Places, sessions, browser state",
    icon: "history",
  },
  {
    key: "ai",
    label: "Assistant",
    sub: "Sign-in, model, tools",
    icon: "spark",
    badge: { label: "Signed out", tone: "warn" },
  },
  {
    key: "decisions",
    label: "Decisions",
    sub: "Architecture decisions",
    icon: "plug",
    group: "Plugins",
    fresh: true,
  },
  { key: "wiki", label: "Wiki", sub: "Pages beside the registry", icon: "plug", group: "Plugins" },
];

const meta: Meta<typeof SettingsNav> = {
  title: "Templates/SettingsNav",
  component: SettingsNav,
  tags: ["new"],
  parameters: {
    facet: {
      use: [
        "In the `nav` slot of SettingsLayout: the sections of the settings, with an icon and a line on what each holds.",
      ],
      avoid: [
        "For the areas of an app; use NavBar.",
        "For a list of records; use ListRow in a Surface.",
      ],
      related: ["SettingsLayout", "SettingsGroup", "SettingRow"],
      rules: [
        {
          rule: "Say what a section holds",
          why: "A reader looks for a setting, not for a section name; the quiet line under the label lists what is inside, and the search finds those words too.",
          do: {
            caption: "Label, a line on what is inside, an icon.",
            render: () => <SettingsNav items={sections.slice(0, 2)} current="appearance" />,
          },
          dont: {
            caption: "Bare labels without icon or line.",
            render: () => (
              <Surface pad={false}>
                <ListRow title="Appearance" current onClick={() => {}} />
                <ListRow title="Language" onClick={() => {}} />
              </Surface>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
  render: function Render(args) {
    const [current, setCurrent] = useState(args.current);
    return <SettingsNav {...args} current={current} onPick={setCurrent} />;
  },
};
export default meta;
type Story = StoryObj<typeof SettingsNav>;

export const Primary: Story = {
  args: { items: sections.slice(0, 4), current: "appearance" },
};

/** A search above the list filters the sections by label, line and keywords. */
export const Search: Story = {
  args: {
    items: sections.map((s) =>
      s.key === "appearance" ? { ...s, keywords: ["dark", "light", "theme"] } : s,
    ),
    current: "appearance",
    search: true,
  },
};

/** A search that finds nothing says so and offers to clear it. */
export const NoMatch: Story = {
  name: "Search without a match",
  args: { items: sections, current: "appearance", search: { defaultQuery: "fonts" } },
};

/** Sections an extension adds, in their own group, with the dot of a page not opened yet. */
export const Groups: Story = {
  args: { items: sections, current: "history" },
};

/** A state beside a section, e.g. an account that is signed out. */
export const Badge: Story = {
  args: { items: sections.slice(2, 4), current: "history" },
};
