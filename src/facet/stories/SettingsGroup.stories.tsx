import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, ConfirmButton, SettingRow, SettingsGroup, Switch } from "..";

const meta: Meta<typeof SettingsGroup> = {
  title: "Templates/SettingsGroup",
  component: SettingsGroup,
  tags: ["new"],
  parameters: {
    facet: {
      use: ["For settings that belong together in a section, as one card of SettingRows."],
      avoid: ["For one setting alone; a group of one is a row in the group beside it."],
      related: ["SettingRow", "SettingsLayout", "ConfirmButton"],
      rules: [
        {
          rule: "What cannot be undone stands last, apart",
          why: "Clearing all data is one press away from a reader who scrolls; a group of its own at the end, headed in the bad tone and confirmed by a second press, keeps it from being hit by accident.",
          do: {
            caption: "A last group with a heading in the bad tone and a ConfirmButton.",
            render: () => (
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
            ),
          },
          dont: {
            caption: "A danger button between ordinary settings.",
            render: () => (
              <SettingsGroup>
                <SettingRow
                  label="Keep chat sessions"
                  control={<Switch label="Keep chat sessions" />}
                />
                <SettingRow
                  label="Clear all saved data"
                  control={
                    <Button variant="danger" icon="trash">
                      Clear all
                    </Button>
                  }
                />
                <SettingRow
                  label="Restore the last place"
                  control={<Switch label="Restore the last place" />}
                />
              </SettingsGroup>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof SettingsGroup>;

const rows = (
  <>
    <SettingRow
      label="Restore the last opened place"
      control={(ids) => <Switch label="Restore the last opened place" defaultChecked {...ids} />}
    />
    <SettingRow
      label="Keep chat sessions"
      description="Off: sessions end with the tab."
      control={(ids) => <Switch label="Keep chat sessions" {...ids} />}
    />
  </>
);

export const Primary: Story = { args: { children: rows } };

/** A short heading over the card. */
export const WithTitle: Story = {
  name: "With a heading",
  args: { title: "History", children: rows },
};

/** The group of destructive settings: the last group of a section, for what cannot be undone. */
export const Destructive: Story = {
  name: "Destructive settings",
  args: {
    title: "Destructive settings",
    tone: "bad",
    children: (
      <SettingRow
        label="Clear all saved data"
        description="History, sessions and settings of this browser."
        control={
          <ConfirmButton variant="danger" icon="trash" label="Clear all" onConfirm={() => true} />
        }
      />
    ),
  },
};
