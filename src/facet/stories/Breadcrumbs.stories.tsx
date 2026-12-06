import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Breadcrumbs } from "..";
import { useState } from "react";

const siblings = [
  { key: "badge", label: "Badge" },
  { key: "button", label: "Button" },
  { key: "chip", label: "Chip" },
];

const meta: Meta<typeof Breadcrumbs> = {
  title: "Components/Navigation/Breadcrumbs",
  component: Breadcrumbs,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.75 },
    facet: {
      use: ["For the path to a page deep in a hierarchy, with the siblings of each step."],
      avoid: ["For moving between sibling pages; use AreaBar."],
      related: ["AreaBar"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Breadcrumbs>;

export const Primary: Story = {
  args: {
    crumbs: [
      { key: "home", label: "Home", href: "#/" },
      { key: "components", label: "Components", href: "#/components", siblings },
      { key: "here", label: "Breadcrumbs" },
    ],
  },
  render: function Render(args) {
    const [open, setOpen] = useState<string | null>(null);
    return (
      <Breadcrumbs
        {...args}
        openKey={open}
        onToggleSiblings={(key) => setOpen((now) => (now === key ? null : key))}
        onClose={() => setOpen(null)}
      />
    );
  },
};

export const Default: Story = {
  name: "Default: links, and the current page as text",
  render: (args) => (
    <Breadcrumbs
      {...args}
      crumbs={[
        { key: "home", label: "Home", href: "#/" },
        { key: "here", label: "Breadcrumbs" },
      ]}
    />
  ),
};

export const WithSiblings: Story = {
  name: "With siblings: a caret after the step, which opens the sibling menu",
  render: (args) => (
    <Breadcrumbs
      {...args}
      crumbs={[
        { key: "home", label: "Home", href: "#/" },
        { key: "components", label: "Components", href: "#/components", siblings },
        { key: "here", label: "Breadcrumbs" },
      ]}
    />
  ),
};
