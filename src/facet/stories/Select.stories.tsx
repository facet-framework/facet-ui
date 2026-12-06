import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Field, Segment, Select, type SelectProps } from "..";

const colours: SelectProps["options"] = [
  { value: "tests", label: "Test coverage" },
  { value: "drift", label: "Drift" },
  { value: "age", label: "Age of the last change" },
  { value: "owner", label: "Owner", disabled: true },
];

const grouped: SelectProps["options"] = [
  {
    label: "Coverage",
    options: [
      { value: "tests", label: "Test coverage", description: "Share of scenarios with a test" },
      { value: "anchors", label: "Anchors", description: "Code that a record points at" },
    ],
  },
  {
    label: "Change",
    options: [
      { value: "drift", label: "Drift", description: "Records out of step with the code" },
      { value: "age", label: "Age of the last change" },
      { value: "owner", label: "Owner", disabled: true, description: "Needs a map of the teams" },
    ],
  },
];

/** Room under the select, so its open list stays inside the story. */
function room(blockSize: number) {
  return function Room(Story: () => ReactNode) {
    return (
      <div style={{ minBlockSize: blockSize }}>
        <Story />
      </div>
    );
  };
}

const meta: Meta<typeof Select> = {
  title: "Components/Inputs/Select",
  component: Select,
  tags: ["stable"],
  args: { "aria-label": "Colour shows", options: colours, defaultValue: "tests" },
  argTypes: {
    size: { control: "inline-radio", options: ["default", "small"] },
    disabled: { control: "boolean" },
    invalid: { control: "boolean" },
    native: { control: "boolean" },
    placeholder: { control: "text" },
    options: { control: "object" },
    onValueChange: { action: "valueChange" },
    onOpenChange: { action: "openChange" },
  },
  parameters: {
    facet: {
      use: [
        "For one value out of a list of four or more, in a form or a settings row.",
        "For a value whose options need a group heading or a line of description.",
        'With `size="small"` beside small buttons, as the page size of a pager.',
        "With `native` for a long list on a phone, where the platform's picker serves best.",
      ],
      avoid: [
        "For two or three options that fit on the page; use Segment.",
        "For an action or a set of actions; use MenuButton.",
        "For sorting a list; sort by the column header of a DataTable.",
        "For a value that is on or off; use Switch or Checkbox.",
      ],
      related: ["Field", "Segment", "MenuButton", "Checkbox"],
      rules: [
        {
          rule: "Name the select with a label, not with its first option",
          why: "A label stays when a value is chosen; a first option that reads like a label is gone the moment the reader picks something.",
          do: {
            caption: "The field's label says what is chosen; the select shows the choice.",
            render: () => (
              <Field label="Colour shows">
                {(id) => <Select id={id} options={colours} defaultValue="tests" />}
              </Field>
            ),
          },
          dont: {
            caption: "The first option stands in for the label and disappears once a value is set.",
            render: () => (
              <Select
                aria-label="Colour shows"
                defaultValue="label"
                options={[{ value: "label", label: "Colour shows …" }, ...colours]}
              />
            ),
          },
        },
        {
          rule: "Use a segment for two or three options",
          why: "Options on the page are seen at once and chosen with one press; a list hides them behind a second one.",
          do: {
            caption: "Three motion settings side by side in a segment.",
            render: () => (
              <Segment
                label="Motion"
                defaultValue="system"
                options={[
                  { value: "system", label: "System" },
                  { value: "reduced", label: "Reduced" },
                  { value: "off", label: "Off" },
                ]}
              />
            ),
          },
          dont: {
            caption: "The same three settings hidden in a select.",
            render: () => (
              <Select
                aria-label="Motion"
                options={[
                  { value: "system", label: "System" },
                  { value: "reduced", label: "Reduced" },
                  { value: "off", label: "Off" },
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
type Story = StoryObj<typeof Select>;

export const Primary: Story = {};

/** In a `Field`: its label names the select and its list. */
export const InField: Story = {
  name: "In a field",
  render: (args) => (
    <Field label="Colour shows" hint="What the city's colour stands for.">
      {(id, describe) => <Select {...args} aria-label={undefined} id={id} {...describe} />}
    </Field>
  ),
};

/** The open list: the chosen option is tinted and checked, a disabled option is dimmed. */
export const Open: Story = {
  decorators: [room(260)],
  args: { defaultOpen: true, defaultValue: "drift" },
};

/** Options under group headings, with a line of description each. */
export const Groups: Story = {
  decorators: [room(420)],
  args: { options: grouped, defaultValue: "anchors", defaultOpen: true },
};

/** Without a value, the placeholder says what to choose. */
export const Placeholder: Story = {
  args: { "aria-label": "Owner", placeholder: "Choose an owner", defaultValue: undefined },
};

/** At the height of a small button, e.g. the page size of a pager. */
export const Small: Story = {
  args: {
    "aria-label": "Per page",
    size: "small",
    defaultValue: "25",
    options: ["25", "50", "100"].map((value) => ({ value, label: value })),
  },
};

export const Disabled: Story = { args: { disabled: true } };

export const Invalid: Story = {
  render: (args) => (
    <Field label="Owner" error="Choose who owns the record.">
      {(id, describe) => (
        <Select
          {...args}
          aria-label={undefined}
          id={id}
          {...describe}
          placeholder="Choose an owner"
          defaultValue={undefined}
        />
      )}
    </Field>
  ),
};

/** Right to left: the text starts on the right, the chevron and the check stand on the left. */
export const RightToLeft: Story = {
  name: "Right to left",
  decorators: [room(260)],
  args: { defaultOpen: true, defaultValue: "drift" },
  render: (args) => (
    <div dir="rtl">
      <Select {...args} />
    </div>
  ),
};

/** The platform's own select, for a long list on a phone. */
export const Native: Story = { args: { native: true } };
