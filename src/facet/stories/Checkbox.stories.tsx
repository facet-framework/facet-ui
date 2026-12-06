import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Checkbox, Stack, Switch } from "..";

const items = ["Alpha", "Beta", "Gamma"];

/** A box over a list: ticked when all are, mixed when some are. */
function SelectAll() {
  const [ticked, setTicked] = useState<string[]>(["Alpha"]);
  const all = ticked.length === items.length;
  return (
    <Stack gap={2}>
      <Checkbox
        label="All scenarios"
        checked={all}
        indeterminate={ticked.length > 0 && !all}
        onCheckedChange={() => setTicked(all ? [] : items)}
      />
      <Stack gap={2} style={{ paddingInlineStart: 24 }}>
        {items.map((item) => (
          <Checkbox
            key={item}
            label={item}
            checked={ticked.includes(item)}
            onCheckedChange={(on) =>
              setTicked((t) => (on ? [...t, item] : t.filter((x) => x !== item)))
            }
          />
        ))}
      </Stack>
    </Stack>
  );
}

const meta: Meta<typeof Checkbox> = {
  title: "Components/Inputs/Checkbox",
  component: Checkbox,
  tags: ["new"],
  args: { label: "Source is code review" },
  argTypes: {
    label: { control: "text" },
    description: { control: "text" },
    checked: { control: "boolean" },
    indeterminate: { control: "boolean" },
    disabled: { control: "boolean" },
    invalid: { control: "boolean" },
    onCheckedChange: { action: "checkedChange" },
  },
  parameters: {
    facet: {
      use: [
        "For a mark on an item, such as a scenario whose source is a code review.",
        "For a choice in a form that applies when the form is sent.",
        "With `indeterminate` for a box over a list where some items are ticked.",
      ],
      avoid: [
        "For a setting that takes effect at once; use Switch.",
        "For one choice out of several; use Segment or Select.",
      ],
      related: ["Switch", "Field", "Select"],
      rules: [
        {
          rule: "Let the label tick the box",
          why: "The label is the larger target and says what the box means; a box apart from its text is hard to hit and to read.",
          do: {
            caption: "The label stands beside the box and ticks it.",
            render: () => <Checkbox label="Source is code review" defaultChecked />,
          },
          dont: {
            caption: "The text stands apart from a box without a label of its own.",
            render: () => (
              <Stack gap={1}>
                <span className="t-meta">Source is code review</span>
                <Checkbox aria-label="Source is code review" defaultChecked />
              </Stack>
            ),
          },
        },
        {
          rule: "Use a switch for a setting that applies at once",
          why: "A switch says that the change happens now; a box says that it waits for the form to be sent.",
          do: {
            caption: "Motion turns off the moment the switch moves.",
            render: () => <Switch label="Reduce motion" defaultChecked />,
          },
          dont: {
            caption: "A box for a setting that applies at once, with nothing to send.",
            render: () => <Checkbox label="Reduce motion" defaultChecked />,
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Checkbox>;

export const Primary: Story = {};

export const Checked: Story = { args: { defaultChecked: true } };

/** Neither ticked nor clear: some of the items below it are ticked. */
export const Mixed: Story = { args: { label: "All scenarios", indeterminate: true } };

/** A line under the label, which is the box's description. */
export const WithDescription: Story = {
  name: "With a description",
  args: {
    defaultChecked: true,
    description: "The scenario counts as tested by the review.",
  },
};

export const Disabled: Story = {
  render: (args) => (
    <Stack gap={2}>
      <Checkbox {...args} label="Disabled" disabled />
      <Checkbox {...args} label="Disabled, ticked" disabled defaultChecked />
      <Checkbox {...args} label="Disabled, mixed" disabled indeterminate />
    </Stack>
  ),
};

export const Invalid: Story = {
  args: { label: "I accept the terms", invalid: true, description: "Needed to continue." },
};

/** A box over a list: ticked when all items are, mixed when some are. */
export const SelectAllItems: Story = {
  name: "Over a list",
  render: () => <SelectAll />,
};

/** Right to left: the box stands at the start, on the right. */
export const RightToLeft: Story = {
  name: "Right to left",
  render: (args) => (
    <div dir="rtl">
      <Stack gap={2}>
        <Checkbox {...args} label="Source is code review" />
        <Checkbox {...args} label="Ticked" defaultChecked description="With a description." />
      </Stack>
    </div>
  ),
};
