import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { KeyValue } from "..";

const meta: Meta<typeof KeyValue> = {
  title: "Components/Data display/KeyValue",
  component: KeyValue,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.75, fill: true },
    facet: {
      use: ["For the fields of a record, read as term and value."],
      avoid: [
        "For an editable field; use Field.",
        "For many records with the same fields; use DataTable.",
      ],
      related: ["Field", "DataTable"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof KeyValue>;

export const Primary: Story = {
  args: { label: "Owner", value: "Checkout team" },
  render: (args) => (
    <dl>
      <KeyValue {...args} />
    </dl>
  ),
};

export const Usage: Story = {
  render: (args) => (
    <dl>
      <KeyValue {...args} label="Owner" value="Checkout team" />
      <KeyValue {...args} label="Cadence" value="Weekly" />
      <KeyValue {...args} label="Review" value="Overdue since 3 May" tone="bad" emphasis />
    </dl>
  ),
};
