import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import {
  AppBar,
  AppShell,
  HistoryMenu,
  HistoryNav,
  MenuButton,
  NavBar,
  Page,
  Section,
  Surface,
  type ColorMode,
} from "..";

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

const meta: Meta<typeof AppShell> = {
  title: "Components/Layout/AppShell",
  component: AppShell,
  tags: ["stable"],
  parameters: {
    // Without its theme the shell takes the mode of the page around the tile.
    gallery: { scale: 0.4, fill: true, bleed: true, args: { theme: undefined } },
    facet: {
      use: ["Once, as the root of every app: it holds the palette, the bars and the page."],
      avoid: [
        "Inside a page; there is one shell per app.",
        "For a standard app page; AppFrame composes the shell, the bars and the tab bar.",
      ],
      related: ["AppBar", "NavBar", "AppFrame"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof AppShell>;

export const Primary: Story = {
  parameters: { layout: "fullscreen" },
  args: {
    theme: { theme: "facet", mode: "dark" },
    top: <AppBar brand="Acme" title="Workspace" />,
    nav: (
      <NavBar
        label="Areas"
        items={[
          { key: "overview", label: "Overview", icon: "home", current: true },
          { key: "records", label: "Records", icon: "document", badge: 3 },
        ]}
      />
    ),
    children: (
      <Page>
        <Section title="Open" meta={3}>
          <Surface>Three records need a decision.</Surface>
        </Section>
      </Page>
    ),
  },
};

const areas = [
  { key: "overview", label: "Overview", icon: "home" },
  { key: "product", label: "Product", icon: "barChart" },
  { key: "records", label: "Records", icon: "document" },
  { key: "contents", label: "Contents", icon: "contents" },
  { key: "glossary", label: "Glossary", icon: "book" },
  { key: "decisions", label: "Decisions", icon: "diamond", secondary: true, note: "extension" },
  { key: "wiki", label: "Wiki", icon: "diamond", secondary: true, note: "extension" },
] as const;

/**
 * Every optional part of the bars at once, as Atlas puts them together: history, brand,
 * workspace with its metadata, key figures, the command field with its shortcut, the app's own
 * role menu, the mode switch and the settings, over the areas with their icons. The mode switch
 * switches the shell's palette.
 */
/** The mode the Storybook toolbar shows, so the story's mode switch starts where the page is. */
const toolbarMode = (globals: Record<string, unknown>): ColorMode =>
  globals.tMode === "light" ||
  (globals.tMode === "system" && window.matchMedia?.("(prefers-color-scheme: light)").matches)
    ? "light"
    : "dark";

export const Full: Story = {
  name: "Full, like Atlas",
  parameters: { layout: "fullscreen" },
  render: function Render(_args, { globals }) {
    const [mode, setMode] = useState<ColorMode>(() => toolbarMode(globals));
    const [area, setArea] = useState("overview");
    const [history, setHistory] = useState(false);
    return (
      <AppShell
        theme={{ theme: "facet", mode }}
        top={
          <AppBar
            lead={
              <HistoryNav
                canBack
                canForward={false}
                history={{
                  open: history,
                  onToggle: () => setHistory((open) => !open),
                  menu: (
                    <HistoryMenu
                      entries={[
                        {
                          key: "2",
                          label: "Records",
                          sub: "Area",
                          icon: "document",
                          current: true,
                        },
                        { key: "1", label: "Overview", sub: "Area", icon: "home", time: "2 min" },
                      ]}
                      onPick={() => setHistory(false)}
                      onClose={() => setHistory(false)}
                    />
                  ),
                }}
              />
            }
            brand="Atlas"
            onHome={() => setArea("overview")}
            homeLabel="Atlas, to the overview"
            title="core"
            meta="develop · e15dfc71"
            stats={[
              { key: "features", label: "Features", value: 111 },
              { key: "tested", label: "With a test", value: 77, display: "77%" },
              { key: "drift", label: "Drift", value: 0, tone: "ok" },
            ]}
            command={{
              label: "Go to a record or command",
              keys: ["Ctrl", "K"],
              shortcut: "Control+K Meta+K",
              onOpen: () => {},
            }}
            actions={<RoleMenu />}
            modeSwitch={{ mode, onModeChange: setMode }}
            settings={{ onOpen: () => {}, fresh: true }}
          />
        }
        nav={
          <NavBar
            label="Areas"
            items={areas.map((a) => ({ ...a, current: a.key === area }))}
            onPick={setArea}
          />
        }
      >
        <Page>
          <Section title="Next steps" meta="5 open">
            <Surface>31 active records have no test yet.</Surface>
          </Section>
        </Page>
      </AppShell>
    );
  },
};
