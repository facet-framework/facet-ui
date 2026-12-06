import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import {
  ConfirmButton,
  ListRow,
  Section,
  Segment,
  SettingRow,
  SettingsGroup,
  SettingsLayout,
  SettingsNav,
  Surface,
  Switch,
  type SettingsNavItem,
} from "..";

const meta: Meta<typeof SettingsLayout> = {
  title: "Templates/SettingsLayout",
  component: SettingsLayout,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.45, fill: true },
    facet: {
      use: [
        "For settings: SettingsNav beside the open section, whose SettingsGroups hold SettingRows.",
      ],
      avoid: ["For records with a detail; use MasterDetail."],
      related: ["SettingsNav", "SettingsGroup", "SettingRow", "MasterDetail"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof SettingsLayout>;

export const Primary: Story = {
  args: {
    title: "Settings",
    nav: (
      <Surface pad={false}>
        <ListRow title="Appearance" current />
        <ListRow title="Language" />
      </Surface>
    ),
    children: (
      <>
        <Surface>The open section</Surface>
      </>
    ),
  },
};

const sections: SettingsNavItem[] = [
  {
    key: "appearance",
    label: "Appearance",
    sub: "Palette, mode, motion",
    icon: "theme",
    keywords: ["dark", "light", "motion"],
  },
  { key: "language", label: "Language", sub: "Interface, contents, dates", icon: "globe" },
  {
    key: "history",
    label: "History & storage",
    sub: "Places, sessions, browser state",
    icon: "history",
    keywords: ["clear", "data"],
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
];

/** The open section: groups of rows, and for history the destructive settings at the end. */
function Open({ section }: { section: string }) {
  if (section === "history") {
    return (
      <Section title="History & storage" meta="Kept in this browser">
        <SettingsGroup title="History">
          <SettingRow
            label="Restore the last opened place"
            control={(ids) => (
              <Switch label="Restore the last opened place" defaultChecked {...ids} />
            )}
          />
          <SettingRow
            label="Keep chat sessions"
            description="Off: sessions end with the tab."
            control={(ids) => <Switch label="Keep chat sessions" defaultChecked {...ids} />}
          />
        </SettingsGroup>
        <SettingsGroup title="Destructive settings" tone="bad">
          <SettingRow
            label="Clear all saved data"
            description="History, sessions and settings of this browser."
            control={
              <ConfirmButton
                variant="danger"
                icon="trash"
                label="Clear all"
                onConfirm={() => true}
              />
            }
          />
        </SettingsGroup>
      </Section>
    );
  }
  return (
    <Section title="Appearance" meta="Applies to this browser">
      <SettingsGroup>
        <SettingRow
          label="Mode"
          control={(ids) => (
            <Segment
              label="Mode"
              defaultValue="dark"
              options={[
                { value: "dark", label: "Dark" },
                { value: "light", label: "Light" },
              ]}
              {...ids}
            />
          )}
        />
        <SettingRow
          label="Follow the system"
          description="Light and dark switch with the operating system."
          control={(ids) => <Switch label="Follow the system" {...ids} />}
        />
        <SettingRow
          label="Motion"
          description="Reduced: nothing animates."
          control={(ids) => (
            <Segment
              label="Motion"
              defaultValue="system"
              options={[
                { value: "system", label: "System" },
                { value: "reduced", label: "Reduced" },
              ]}
              {...ids}
            />
          )}
        />
      </SettingsGroup>
    </Section>
  );
}

/**
 * Every part together, as Atlas builds its settings: the section list with its search, groups
 * and badges beside the open section; on a narrow container the list, then the section with
 * the way back.
 */
export const Full: Story = {
  name: "Full, like Atlas",
  render: function Render() {
    const [section, setSection] = useState("appearance");
    const [open, setOpen] = useState(false);
    return (
      <SettingsLayout
        title="Settings"
        open={open}
        onBack={() => setOpen(false)}
        nav={
          <SettingsNav
            items={sections}
            current={section}
            search
            onPick={(key) => {
              setSection(key);
              setOpen(true);
            }}
          />
        }
      >
        <Open section={section} />
      </SettingsLayout>
    );
  },
};

/** The group of destructive settings at the end of a section. */
export const Destructive: Story = {
  name: "With destructive settings",
  render: () => (
    <SettingsLayout title="Settings" nav={<SettingsNav items={sections} current="history" />}>
      <Open section="history" />
    </SettingsLayout>
  ),
};

const many: SettingsNavItem[] = [
  ...sections.filter((item) => !item.group),
  ...[
    ["account", "Account", "person"],
    ["workspaces", "Workspaces", "grid"],
    ["records", "Records", "contents"],
    ["anchors", "Anchors", "anchor"],
    ["lint", "Lint", "check"],
    ["search", "Search", "search"],
    ["notifications", "Notifications", "info"],
    ["keyboard", "Keyboard", "keyboard"],
    ["privacy", "Privacy", "lock"],
  ].map(([key, label, icon]) => ({ key, label, icon }) as SettingsNavItem),
  ...["Decisions", "Releases", "Tickets", "Wiki"].map((label): SettingsNavItem => ({
    key: label.toLowerCase(),
    label,
    sub: "Plugin",
    icon: "plug",
    group: "Plugins",
  })),
];

/**
 * A long list beside the open section: the list stays in view and, taller than the window
 * below the bars, scrolls on its own so its last sections stay reachable.
 */
export const ManySections: Story = {
  name: "Many sections",
  render: function Render() {
    const [section, setSection] = useState("appearance");
    return (
      <SettingsLayout
        title="Settings"
        nav={<SettingsNav items={many} current={section} search onPick={setSection} />}
      >
        <Open section={section} />
      </SettingsLayout>
    );
  },
};
