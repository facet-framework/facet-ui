import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { MenuButton, Row } from "..";

const roles = [
  { key: "developer", label: "Developer" },
  { key: "lead", label: "Lead" },
  { key: "product", label: "Product" },
  { key: "support", label: "Support" },
];

/** A role picker: the button shows the current role, the menu checks it. */
function RoleMenu({ defaultOpen }: { defaultOpen?: boolean }) {
  const [role, setRole] = useState("developer");
  const current = roles.find((r) => r.key === role)?.label ?? "";
  return (
    <MenuButton
      variant="quiet"
      size="small"
      icon="person"
      menuLabel="Role"
      aria-label={`Role: ${current}`}
      defaultOpen={defaultOpen}
      groups={[
        {
          select: "single",
          items: roles.map((r) => ({
            ...r,
            checked: r.key === role,
            onSelect: () => setRole(r.key),
          })),
        },
      ]}
    >
      {current}
    </MenuButton>
  );
}

const meta: Meta<typeof MenuButton> = {
  title: "Components/Actions/MenuButton",
  component: MenuButton,
  tags: ["new"],
  decorators: [
    (Story) => (
      <div style={{ minBlockSize: 240 }}>
        <Story />
      </div>
    ),
  ],
  argTypes: {
    variant: { control: "inline-radio", options: ["default", "primary", "quiet", "danger"] },
    size: { control: "inline-radio", options: ["default", "small"] },
    align: { control: "inline-radio", options: ["start", "end"] },
  },
  parameters: {
    facet: {
      use: [
        "For a set of actions or one choice that opens from a button, e.g. the reader's role in the app bar.",
        'With `select: "single"` on a group when the items are choices; the current one is checked.',
        'With `align="end"` for a button at the end of a bar, so the menu stays on the page.',
      ],
      avoid: [
        "For two or three choices that fit on the page; use Segment.",
        "For a value in a form; use Select.",
        "For one action; use Button.",
      ],
      related: ["Menu", "Button", "Segment", "Select"],
      rules: [
        {
          rule: "Show the current choice on the button",
          why: "The label says what is chosen now, so the reader need not open the menu to know.",
          do: {
            caption: "The button reads Developer, the role that is chosen.",
            render: () => <RoleMenu />,
          },
          dont: {
            caption: "The button reads Role and hides which one is chosen.",
            render: () => (
              <MenuButton
                variant="quiet"
                size="small"
                icon="person"
                groups={[{ select: "single", items: roles }]}
              >
                Role
              </MenuButton>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof MenuButton>;

export const Primary: Story = {
  args: {
    children: "Actions",
    groups: [
      {
        items: [
          { key: "open", label: "Open" },
          { key: "copy", label: "Copy link" },
          { key: "rename", label: "Rename" },
        ],
      },
    ],
  },
};

/** One choice from a list: the items are radios, the current one is checked. */
export const SingleChoice: Story = {
  name: "Single choice, open",
  args: { align: "start" },
  render: () => (
    <Row gap={2}>
      <RoleMenu defaultOpen />
    </Row>
  ),
};
