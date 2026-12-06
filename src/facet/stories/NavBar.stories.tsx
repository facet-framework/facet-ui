import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { NavBar } from "..";

const areas = [
  { key: "overview", label: "Overview", icon: "home", current: true },
  { key: "product", label: "Product", icon: "barChart" },
  { key: "records", label: "Records", icon: "document", badge: 3 },
  { key: "contents", label: "Contents", icon: "contents" },
  { key: "glossary", label: "Glossary", icon: "book" },
] as const;

const meta: Meta<typeof NavBar> = {
  title: "Components/Navigation/NavBar",
  component: NavBar,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For the areas of an app, below the app bar on a wide screen."],
      avoid: [
        "For pages inside an area; use AreaBar.",
        "On a phone; the areas become MobileTabBar and MoreSheet.",
      ],
      related: ["AreaBar", "MobileTabBar", "MoreSheet"],
      rules: [
        {
          rule: "Every area has an icon",
          why: "The phone tab bar and the More sheet show an area by its icon; the same icon in the bar makes the two forms one navigation.",
          do: {
            caption: "Each entry with an icon from the system's set.",
            render: () => <NavBar label="Areas" items={areas.slice(0, 3).map((a) => ({ ...a }))} />,
          },
          dont: {
            caption: "Some entries with an icon, some without.",
            render: () => (
              <NavBar
                label="Areas"
                items={[
                  { key: "overview", label: "Overview", icon: "home", current: true },
                  { key: "product", label: "Product" },
                  { key: "records", label: "Records" },
                ]}
              />
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof NavBar>;

export const Primary: Story = {
  args: { label: "Areas", items: areas.map((a) => ({ ...a })) },
};

/**
 * Areas an extension adds stand after a divider, each with a mark in place of the icon and a
 * note that screen readers read after the label.
 */
export const Secondary: Story = {
  name: "With added areas",
  args: {
    label: "Areas",
    items: [
      ...areas.map((a) => ({ ...a })),
      { key: "decisions", label: "Decisions", icon: "diamond", secondary: true, note: "extension" },
      { key: "wiki", label: "Wiki", icon: "diamond", secondary: true, note: "extension" },
    ],
  },
};
