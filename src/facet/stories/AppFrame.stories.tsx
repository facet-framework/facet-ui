import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { AppFrame, HistoryNav, MenuButton, Section, Surface, type ColorMode } from "..";

const meta: Meta<typeof AppFrame> = {
  title: "Templates/AppFrame",
  component: AppFrame,
  tags: ["stable"],
  parameters: {
    layout: "fullscreen",
    gallery: { scale: 0.4, fill: true, bleed: true },
    facet: {
      use: [
        "For a page with the app bar, the area navigation and a padded column.",
        "With `mobile` on a phone: the areas become tabs, and More holds the rest.",
      ],
      avoid: ["For custom bars; compose AppShell, AppBar and NavBar."],
      related: ["AppShell", "AppBar", "NavBar", "MobileTabBar", "MoreSheet", "MenuButton"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof AppFrame>;

export const Primary: Story = {
  args: {
    brand: "Atlas",
    title: "Overview",
    nav: [
      { key: "home", label: "Home", icon: "home", current: true },
      { key: "records", label: "Records", icon: "document" },
    ],
    children: "Page content",
  },
};

const areas = [
  { key: "overview", label: "Overview", icon: "home" },
  { key: "product", label: "Product", icon: "barChart" },
  { key: "records", label: "Records", icon: "document" },
  { key: "contents", label: "Contents", icon: "contents" },
  { key: "glossary", label: "Glossary", icon: "book" },
  { key: "decisions", label: "Decisions", icon: "diamond", secondary: true, note: "extension" },
] as const;

const roles = ["Developer", "Lead", "Product", "Support"];

/** The reader's role: a quiet menu button that shows the current role and checks it in the menu. */
function RoleMenu() {
  const [role, setRole] = useState("Developer");
  return (
    <MenuButton
      variant="quiet"
      size="small"
      icon="person"
      align="end"
      menuLabel="Role"
      aria-label={`Role: ${role}`}
      groups={[
        {
          select: "single",
          items: roles.map((label) => ({
            key: label,
            label,
            checked: label === role,
            onSelect: () => setRole(label),
          })),
        },
      ]}
    >
      {role}
    </MenuButton>
  );
}

/** The mode the Storybook toolbar shows, so the story's mode switch starts where the page is. */
const toolbarMode = (globals: Record<string, unknown>): ColorMode =>
  globals.tMode === "light" ||
  (globals.tMode === "system" && window.matchMedia?.("(prefers-color-scheme: light)").matches)
    ? "light"
    : "dark";

function FullFrame({ mobile, start }: { mobile?: boolean; start: ColorMode }) {
  const [mode, setMode] = useState<ColorMode>(start);
  const [area, setArea] = useState("overview");
  return (
    <AppFrame
      theme={{ theme: "facet", mode }}
      mobile={mobile}
      brand="Atlas"
      title="core"
      nav={areas.map((a) => ({ ...a, current: a.key === area }))}
      onNav={setArea}
      bar={{
        lead: <HistoryNav canBack canForward={false} compact={mobile} />,
        meta: "develop · e15dfc71",
        command: {
          label: "Go to a record or command",
          keys: ["Ctrl", "K"],
          shortcut: "Control+K Meta+K",
          onOpen: () => {},
        },
        actions: <RoleMenu />,
        modeSwitch: { mode, onModeChange: setMode },
        settings: { onOpen: () => setArea("settings"), fresh: true },
      }}
    >
      <Section title="Next steps" meta="5 open">
        <Surface>31 active records have no test yet.</Surface>
      </Section>
    </AppFrame>
  );
}

/** Every optional part of the bar, as Atlas puts them together. */
export const Full: Story = {
  name: "Full, like Atlas",
  render: (_args, { globals }) => <FullFrame start={toolbarMode(globals)} />,
};

/**
 * The same frame on a phone: four areas and More in the tab bar. More, and the bar's menu
 * button, open a sheet with every area, the role menu, the mode switch and the settings.
 */
export const Phone: Story = {
  globals: { viewport: { value: "mobile" } },
  render: (_args, { globals }) => <FullFrame mobile start={toolbarMode(globals)} />,
};
