import type { Meta, StoryObj } from "@storybook/react-vite";
import { AppBar, NavBar, Page, Section, Stack, Surface } from "..";

/** Every page of a product needs the same bars, the same width and the same rhythm, so the reader finds their way. */
const meta: Meta = {
  title: "Patterns/Page frame",
  tags: ["beta", "!autodocs"],
};
export default meta;
type Story = StoryObj;

export const Example: Story = {
  render: () => (
    <Surface>
      <Stack gap={4}>
        <AppBar brand="Acme" title="Workspace" meta="3 records" />
        <NavBar
          label="Areas"
          items={[
            { key: "overview", label: "Overview", current: true },
            { key: "records", label: "Records", badge: 3 },
            { key: "drift", label: "Drift" },
          ]}
        />
        <Page variant="narrow">
          <Section title="Open" meta={3}>
            The content of the page.
          </Section>
        </Page>
      </Stack>
    </Surface>
  ),
};
