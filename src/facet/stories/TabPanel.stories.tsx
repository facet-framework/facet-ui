import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { useState } from "react";
import { Stack, TabPanel, Tabs, tabId } from "..";

const meta: Meta<typeof TabPanel> = {
  title: "Components/Navigation/TabPanel",
  component: TabPanel,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For the content each tab of `Tabs` controls."],
      avoid: ["Without tabs."],
      related: [],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof TabPanel>;

const sections = [
  { value: "tasks", label: "Tasks" },
  { value: "code", label: "Code" },
];

export const Primary: Story = {
  args: { id: "sections-panel" },
  render: function Render(args) {
    const [tab, setTab] = useState("tasks");
    return (
      <Stack gap={4}>
        <Tabs
          label="Sections"
          value={tab}
          onChange={setTab}
          items={sections}
          idPrefix="sections"
          panelId="sections-panel"
        />
        <TabPanel {...args} tabKey={tab} labelledBy={tabId("sections", tab)}>
          {tab === "tasks" ? "Nineteen open tasks." : "Eight files changed."}
        </TabPanel>
      </Stack>
    );
  },
};
