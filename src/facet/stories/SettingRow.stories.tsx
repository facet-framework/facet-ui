import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, Segment, Select, SettingRow, SettingsGroup, Switch, TextInput } from "..";

const meta: Meta<typeof SettingRow> = {
  title: "Templates/SettingRow",
  component: SettingRow,
  tags: ["new"],
  parameters: {
    facet: {
      use: [
        "For one setting in a SettingsGroup: its label and what it does, the control at the end.",
      ],
      avoid: [
        "For a form that is sent at once; use Field.",
        "For a value that is only shown; use KeyValue.",
      ],
      related: ["SettingsGroup", "Switch", "Field"],
      rules: [
        {
          rule: "A change applies at once",
          why: "Each control saves when it changes, so the page needs no save button; a change that cannot be saved says so in its row.",
          do: {
            caption: "The switch applies when it moves.",
            render: () => (
              <SettingsGroup>
                <SettingRow
                  label="Keep chat sessions"
                  description="Off: sessions end with the tab."
                  control={(ids) => <Switch label="Keep chat sessions" defaultChecked {...ids} />}
                />
              </SettingsGroup>
            ),
          },
          dont: {
            caption: "A save button under one switch.",
            render: () => (
              <div className="t-stack">
                <SettingsGroup>
                  <SettingRow
                    label="Keep chat sessions"
                    control={<Switch label="Keep chat sessions" defaultChecked />}
                  />
                </SettingsGroup>
                <div>
                  <Button variant="primary">Save</Button>
                </div>
              </div>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
  decorators: [(Story) => <SettingsGroup>{Story()}</SettingsGroup>],
};
export default meta;
type Story = StoryObj<typeof SettingRow>;

export const Primary: Story = {
  args: {
    label: "Follow the system",
    description: "Light and dark switch with the operating system.",
    control: (ids) => <Switch label="Follow the system" {...ids} />,
  },
};

/** A choice among few options at the end of the row. */
export const WithSegment: Story = {
  name: "With a segment",
  args: {
    label: "Motion",
    description: "Reduced: nothing animates.",
    control: (ids) => (
      <Segment
        label="Motion"
        defaultValue="system"
        options={[
          { value: "system", label: "System" },
          { value: "reduced", label: "Reduced" },
        ]}
        {...ids}
      />
    ),
  },
};

/** A select at the end of the row. */
export const WithSelect: Story = {
  name: "With a select",
  args: {
    label: "City name style",
    control: (ids) => (
      <Select
        defaultValue="tag"
        options={[
          { value: "tag", label: "Tag at the foundation" },
          { value: "roof", label: "On the roof" },
        ]}
        {...ids}
      />
    ),
  },
};

/** The control under the label at full width, for a wide control such as a text field. */
export const Stacked: Story = {
  args: {
    label: "Language file",
    description: "A JSON file with the texts of one language.",
    stacked: true,
    control: (ids) => <TextInput placeholder="de-CH.json" {...ids} />,
  },
};

/** A change that could not be saved: the row says why, and the message is announced. */
export const Error: Story = {
  name: "Not saved",
  render: function Render() {
    const [on, setOn] = useState(false);
    return (
      <SettingRow
        label="Restore the last place"
        description="Opens the place you left when Atlas starts."
        error={on ? "Not saved: this browser keeps no storage for the page." : undefined}
        control={(ids) => (
          <Switch label="Restore the last place" checked={on} onCheckedChange={setOn} {...ids} />
        )}
      />
    );
  },
};
