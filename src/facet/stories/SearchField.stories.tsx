import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { SearchField } from "..";

const meta: Meta<typeof SearchField> = {
  title: "Components/Inputs/SearchField",
  component: SearchField,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For filtering what is on the page as the reader types."],
      avoid: [
        "For free text; use TextInput.",
        "For a command palette; use the AppBar command field.",
      ],
      related: ["TextInput", "AppBar"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof SearchField>;

export const Primary: Story = { args: { label: "Search records", placeholder: "Search" } };

export const Default: Story = {
  render: (args) => <SearchField {...args} label="Search records" placeholder="Search" />,
};

export const Hero: Story = {
  render: (args) => (
    <SearchField {...args} label="Search records" placeholder="Search" variant="hero" />
  ),
};

export const Disabled: Story = {
  render: (args) => <SearchField {...args} label="Search records" placeholder="Search" disabled />,
};
