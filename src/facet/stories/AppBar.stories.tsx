import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import {
  AppBar,
  Button,
  HistoryMenu,
  HistoryNav,
  IconButton,
  MenuButton,
  type ColorMode,
} from "..";

const places = [
  {
    key: "3",
    label: "Commit gate",
    sub: "Record",
    icon: "document" as const,
    time: "now",
    current: true,
  },
  { key: "2", label: "Records", sub: "Area", icon: "list" as const, time: "2 min" },
  { key: "1", label: "Overview", sub: "Area", icon: "home" as const, time: "5 min" },
];

/** Back, forward and the history menu, with the menu's open state held by the story. */
function History({ compact }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <HistoryNav
      canBack
      canForward={false}
      compact={compact}
      history={{
        open,
        onToggle: () => setOpen((value) => !value),
        menu: (
          <HistoryMenu
            entries={places}
            onPick={() => setOpen(false)}
            onClose={() => setOpen(false)}
          />
        ),
      }}
    />
  );
}

const command = {
  label: "Go to a record or command",
  keys: ["Ctrl", "K"],
  shortcut: "Control+K Meta+K",
  onOpen: () => {},
};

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

const meta: Meta<typeof AppBar> = {
  title: "Components/Navigation/AppBar",
  component: AppBar,
  tags: ["stable"],
  parameters: {
    layout: "fullscreen",
    gallery: { scale: 0.6, fill: true },
    facet: {
      use: [
        "Once, at the top of every app: brand, workspace, key figures, search and global controls.",
        "With `compact` on a phone: back, brand, a search button and the menu button.",
      ],
      avoid: [
        "For navigation between areas; use NavBar.",
        "For actions of one page; put them in the page heading.",
      ],
      related: ["AppShell", "NavBar", "HistoryNav", "ModeSwitch", "MenuButton"],
      rules: [
        {
          rule: "The parts stand in one order",
          why: "Readers find history, workspace, search and settings where every app of the system puts them: history first, settings last.",
          do: {
            caption: "History, brand, workspace, search, actions, mode, settings.",
            render: () => (
              <AppBar
                lead={<HistoryNav canBack canForward={false} />}
                brand="Atlas"
                title="core"
                command={{ label: "Search", onOpen: () => {} }}
                modeSwitch={{ defaultMode: "dark" }}
                settings={{ onOpen: () => {} }}
              />
            ),
          },
          dont: {
            caption: "Settings first, the search after the controls.",
            render: () => (
              <header className="t-appbar">
                <IconButton icon="settings" label="Settings" />
                <span className="t-appbar__brand">Atlas</span>
                <span className="t-spacer" />
                <IconButton icon="moon" label="Dark mode" />
                <Button size="small" icon="search">
                  Search
                </Button>
              </header>
            ),
          },
        },
        {
          rule: "A shortcut is shown and announced",
          why: "Key caps tell the pointer what the keyboard can do; `shortcut` tells a screen reader the same through `aria-keyshortcuts` and makes the keys work.",
          do: {
            caption: "Key caps and `shortcut` together.",
            render: () => <AppBar brand="Atlas" command={command} />,
          },
          dont: {
            caption: "A shortcut only in the placeholder text.",
            render: () => (
              <AppBar
                brand="Atlas"
                command={{ label: "Search (press Ctrl K)", onOpen: () => {} }}
              />
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof AppBar>;

export const Primary: Story = {
  args: {
    brand: "FACET",
    title: "Overview",
    meta: "3 records",
    stats: [{ key: "open", label: "Open", value: 12 }],
  },
};

/** The workspace after the brand, with a quiet line of metadata after it. */
export const WorkspaceMeta: Story = {
  name: "Workspace with metadata",
  args: {
    brand: "Atlas",
    title: "core",
    meta: "develop · e15dfc71",
  },
};

/** Back, forward and the menu of visited places, in the `lead` slot. */
export const History_: Story = {
  args: { brand: "Atlas", title: "core" },
  render: (args) => <AppBar {...args} lead={<History />} />,
};

/** The command field with its shortcut; Ctrl K or Command K opens it from anywhere. */
export const Search: Story = {
  args: { brand: "Atlas", title: "core", command },
};

/** The settings button at the end, with the dot of a settings page not opened yet. */
export const Settings: Story = {
  args: { brand: "Atlas", title: "core", settings: { onOpen: () => {}, fresh: true } },
};

/** The switch between dark and light; it is on in dark mode. */
export const ModeSwitch: Story = {
  name: "Mode switch",
  args: { brand: "Atlas", title: "core" },
  render: function Render(args, { globals }) {
    const [mode, setMode] = useState<ColorMode>(() => toolbarMode(globals));
    return <AppBar {...args} modeSwitch={{ mode, onModeChange: setMode }} />;
  },
};

/** Key figures after the brand; a figure that is not measured shows a dash. */
export const Stats: Story = {
  args: {
    brand: "Atlas",
    stats: [
      { key: "features", label: "Features", value: 111 },
      { key: "tested", label: "With a test", value: 77, display: "77%" },
      { key: "drift", label: "Drift", value: 0, tone: "ok" },
      { key: "tokens", label: "Tokens", value: null },
    ],
  },
};

/**
 * The app's own controls before the mode switch and the settings, e.g. the reader's role as a
 * quiet `MenuButton` that shows the current role and opens the choice.
 */
export const Actions: Story = {
  args: {
    brand: "Atlas",
    actions: <RoleMenu />,
    settings: { onOpen: () => {} },
  },
};

/** The phone form: back, brand, the search button and the menu button. */
export const Compact: Story = {
  globals: { viewport: { value: "mobile" } },
  args: { brand: "Atlas", compact: true, command, onMenu: () => {} },
  render: (args) => <AppBar {...args} lead={<HistoryNav canBack canForward={false} compact />} />,
};

/** Every part at once, as Atlas puts them together. */
export const Full: Story = {
  name: "Full, like Atlas",
  render: function Render(_args, { globals }) {
    const [mode, setMode] = useState<ColorMode>(() => toolbarMode(globals));
    return (
      <AppBar
        lead={<History />}
        brand="Atlas"
        onHome={() => {}}
        homeLabel="Atlas, to the overview"
        title="core"
        meta="develop · e15dfc71"
        stats={[
          { key: "features", label: "Features", value: 111 },
          { key: "tested", label: "With a test", value: 77, display: "77%" },
          { key: "drift", label: "Drift", value: 0, tone: "ok" },
        ]}
        command={command}
        actions={<RoleMenu />}
        modeSwitch={{ mode, onModeChange: setMode }}
        settings={{ onOpen: () => {}, fresh: true }}
      />
    );
  },
};
