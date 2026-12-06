import type { Meta, StoryObj } from "@storybook/react-vite";
import { Breadcrumbs, HistoryNav, Row, Stack } from "..";

/** The reader moves deep into a product and needs to know where they are and how to get back. */
const meta: Meta = {
  title: "Patterns/Navigate and go back",
  tags: ["beta", "!autodocs"],
};
export default meta;
type Story = StoryObj;

export const Example: Story = {
  render: () => (
    <Stack gap={3}>
      <Row gap={3}>
        <HistoryNav canBack canForward={false} />
        <Breadcrumbs
          crumbs={[
            { key: "home", label: "Home", href: "#/" },
            { key: "records", label: "Records", href: "#/records" },
            { key: "here", label: "Checkout" },
          ]}
        />
      </Row>
    </Stack>
  ),
};
