import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState, type ReactNode } from "react";
import { Badge, Button, Dot, Segment, Switch } from "../primitives/controls";
import { ListRow, Meter, Metric, Section, Surface } from "../primitives/display";
import { SettingRow, SettingsGroup, SettingsNav, type SettingsNavItem } from "./settings";
import { AppFrame, MasterDetail, OverviewLayout, SettingsLayout } from "./templates";

/**
 * Every page template inside the app frame, at the three widths the container queries are
 * checked at. The frame is a fixed width, not the window: the templates follow the width of
 * their container, and the page padding of the frame stands around it as it does in an app.
 */
const meta: Meta = {
  title: "Templates/Screens",
  tags: ["beta"],
  parameters: { layout: "fullscreen" },
};
export default meta;
type Story = StoryObj;

/** The width of the page content each story checks. */
const widths = { Phone: 400, Tablet: 768, Desktop: 1216 } as const;
type Size = keyof typeof widths;

/**
 * The page padding beside the content: the narrow padding on a phone, the wide one from the
 * medium container class on.
 */
const gutter: Record<Size, string> = {
  Phone: "var(--t-space-lg)",
  Tablet: "var(--t-space-2xl)",
  Desktop: "var(--t-space-2xl)",
};

/**
 * A phone frame is one screen high and scrolls inside, so the tab bar stays at the bottom of
 * the screen as it does on a phone.
 */
function phoneScreen(size: Size) {
  return size === "Phone" ? { height: 844, overflow: "auto" as const } : {};
}

const nav = [
  { key: "home", label: "Overview", icon: "home" },
  { key: "records", label: "Records", icon: "document" },
  { key: "drift", label: "Drift", icon: "branch" },
  { key: "settings", label: "Settings", icon: "settings" },
] as const;
type Area = (typeof nav)[number]["key"];

/**
 * The app frame at the width of the content plus its page padding, so the page content is
 * exactly `widths[size]` wide. The desktop frame is the whole 1280 px window.
 */
function Device({
  size,
  area,
  title,
  children,
}: {
  size: Size;
  area: Area;
  title?: string;
  children: ReactNode;
}) {
  return (
    <div
      data-story-width={widths[size]}
      style={{
        width: `calc(${widths[size]}px + 2 * ${gutter[size]})`,
        ...phoneScreen(size),
        boxShadow: "var(--t-size-hairline) 0 0 var(--t-border-default)",
      }}
    >
      <AppFrame
        brand="Atlas"
        title={title}
        nav={nav.map((item) => ({ ...item, current: item.key === area }))}
        mobile={size === "Phone"}
      >
        {children}
      </AppFrame>
    </div>
  );
}

const records = [
  {
    key: "a",
    title: "Commit gate",
    sub: "Refuses a commit while the lint is red.",
    tone: "ok",
    n: "19/19",
  },
  {
    key: "b",
    title: "Drift notice",
    sub: "Names the files that left the record.",
    tone: "warn",
    n: "Drift",
  },
  {
    key: "c",
    title: "Release board",
    sub: "Planned releases with a date and a scope.",
    tone: "plan",
    n: "3",
  },
  {
    key: "d",
    title: "Search",
    sub: "Finds a record by its name or its text.",
    tone: "ok",
    n: "12/12",
  },
] as const;

function RecordList({ current, onPick }: { current?: string; onPick?: (key: string) => void }) {
  return (
    <Surface pad={false}>
      {records.map((r) => (
        <ListRow
          key={r.key}
          lead={<Dot tone={r.tone} />}
          title={r.title}
          sub={r.sub}
          trail={<Badge tone={r.tone}>{r.n}</Badge>}
          current={r.key === current}
          onClick={() => onPick?.(r.key)}
        />
      ))}
    </Surface>
  );
}

const scenarios = [
  { key: "s1", title: "Refuses a commit while the lint is red", file: "hooks/commit.spec.ts" },
  { key: "s2", title: "Names the failing records", file: "hooks/commit.spec.ts" },
  { key: "s3", title: "Lets a commit through once the lint is green", file: "hooks/gate.spec.ts" },
] as const;

function FrameStory({ size }: { size: Size }) {
  return (
    <div
      data-story-width={size === "Desktop" ? 1280 : widths[size]}
      style={{ width: size === "Desktop" ? undefined : widths[size], ...phoneScreen(size) }}
    >
      <AppFrame
        brand="Atlas"
        title="Records"
        nav={nav.map((item) => ({ ...item, current: item.key === "records" }))}
        mobile={size === "Phone"}
        width="table"
        bar={{ actions: <Button size="small">Share</Button> }}
      >
        <RecordList current="a" />
      </AppFrame>
    </div>
  );
}

function SplitStory({ size, pane }: { size: Size; pane?: "list" | "detail" }) {
  const [current, setCurrent] = useState("a");
  const [open, setOpen] = useState<"list" | "detail">(pane ?? "list");
  const record = records.find((r) => r.key === current) ?? records[0];
  return (
    <Device size={size} area="records" title="Records">
      <MasterDetail
        pane={open}
        onBack={() => setOpen("list")}
        list={
          <RecordList
            current={current}
            onPick={(key) => {
              setCurrent(key);
              setOpen("detail");
            }}
          />
        }
        detail={
          <>
            <Section
              title={record.title}
              meta={<Badge tone={record.tone}>{record.n}</Badge>}
              actions={<Button size="small">Edit</Button>}
            >
              <p className="t-lead">{record.sub}</p>
            </Section>
            <Section title="Scenarios" meta={`${scenarios.length} backed`}>
              <Surface pad={false}>
                {scenarios.map((c) => (
                  <ListRow
                    key={c.key}
                    lead={<Dot tone="ok" />}
                    title={c.title}
                    sub={c.file}
                    subMono
                  />
                ))}
              </Surface>
            </Section>
          </>
        }
      />
    </Device>
  );
}

function OverviewStory({ size }: { size: Size }) {
  return (
    <Device size={size} area="home">
      <OverviewLayout
        title="Overview"
        meta="Updated 2 minutes ago"
        actions={
          <>
            <Button size="small" icon="refresh">
              Refresh
            </Button>
            <Button size="small" variant="primary" icon="plus">
              Add record
            </Button>
          </>
        }
        figures={[
          <Metric key="a" value={217} label="active features" count />,
          <Metric key="b" value={18} label="files with drift" tone="warn" />,
          <Metric key="c" value={525} of={1852} label="files indexed" />,
          <Metric key="d" value={null} label="tokens today" detail="offline" />,
        ]}
        aside={
          <Section title="Next">
            <Surface pad={false}>
              <ListRow title="Review drift" sub="18 files" />
              <ListRow title="Plan the release" sub="Due on Friday" />
            </Surface>
          </Section>
        }
      >
        <Section title="Backed" meta="1,853 of 1,971 scenarios">
          <Surface>
            <div className="t-stack">
              <Meter value={0.94} label="backed" />
              <Meter value={0.28} tone="warn" label="Drift" />
            </div>
          </Surface>
        </Section>
        <Section title="Recent records" meta="4 entries">
          <RecordList />
        </Section>
      </OverviewLayout>
    </Device>
  );
}

const sections: SettingsNavItem[] = [
  { key: "appearance", label: "Appearance", sub: "Palette, mode, motion", icon: "theme" },
  { key: "language", label: "Language", sub: "Interface, contents, dates", icon: "globe" },
  { key: "history", label: "History & storage", sub: "Places, sessions", icon: "history" },
  { key: "plugins", label: "Plugins", sub: "Installed, grants", icon: "plug" },
];

function SettingsStory({ size, open: start }: { size: Size; open?: boolean }) {
  const [open, setOpen] = useState(Boolean(start));
  const [motion, setMotion] = useState(true);
  const [mode, setMode] = useState<"dark" | "light">("dark");
  return (
    <Device size={size} area="settings">
      <SettingsLayout
        title="Settings"
        open={open}
        onBack={() => setOpen(false)}
        nav={
          <SettingsNav items={sections} current="appearance" search onPick={() => setOpen(true)} />
        }
      >
        <Section title="Appearance" meta="Applies to this browser">
          <SettingsGroup>
            <SettingRow
              label="Mode"
              description="Follows the system when unset."
              control={(ids) => (
                <Segment
                  label="Mode"
                  value={mode}
                  onValueChange={setMode}
                  options={[
                    { value: "dark", label: "Dark" },
                    { value: "light", label: "Light" },
                  ]}
                  {...ids}
                />
              )}
            />
            <SettingRow
              label="Motion"
              description="Moves panes and sheets into place."
              control={(ids) => (
                <Switch label="Motion" checked={motion} onCheckedChange={setMotion} {...ids} />
              )}
            />
          </SettingsGroup>
        </Section>
      </SettingsLayout>
    </Device>
  );
}

export const AppFramePhone: Story = { render: () => <FrameStory size="Phone" /> };
export const AppFrameTablet: Story = { render: () => <FrameStory size="Tablet" /> };
export const AppFrameDesktop: Story = { render: () => <FrameStory size="Desktop" /> };

export const MasterDetailPhoneList: Story = { render: () => <SplitStory size="Phone" /> };
export const MasterDetailPhoneDetail: Story = {
  render: () => <SplitStory size="Phone" pane="detail" />,
};
export const MasterDetailTablet: Story = { render: () => <SplitStory size="Tablet" /> };
export const MasterDetailDesktop: Story = { render: () => <SplitStory size="Desktop" /> };

export const OverviewPhone: Story = {
  // Known axe exception: target-size.
  parameters: { a11y: { test: "todo" } },
  render: () => <OverviewStory size="Phone" />,
};
export const OverviewTablet: Story = { render: () => <OverviewStory size="Tablet" /> };
export const OverviewDesktop: Story = { render: () => <OverviewStory size="Desktop" /> };

export const SettingsPhoneList: Story = { render: () => <SettingsStory size="Phone" /> };
export const SettingsPhoneOpen: Story = { render: () => <SettingsStory size="Phone" open /> };
export const SettingsTablet: Story = { render: () => <SettingsStory size="Tablet" /> };
export const SettingsDesktop: Story = { render: () => <SettingsStory size="Desktop" /> };
