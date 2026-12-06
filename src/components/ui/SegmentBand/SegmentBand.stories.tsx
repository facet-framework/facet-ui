import type { Meta, StoryObj } from "@storybook/react-vite";
import SegmentBandWithLogic from ".";

const meta: Meta<typeof SegmentBandWithLogic> = {
  title: "Deprecated/SegmentBand",
  tags: ["deprecated"],
  component: SegmentBandWithLogic,
  parameters: {
    docs: {
      description: {
        component: "Distribution of a set in one row — lifecycle, test types, severities.",
      },
    },
  },
  decorators: [
    (Story) => (
      <div style={{ width: 280 }}>
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

/** Status across all items. */
export const Lifecycle: Story = {
  args: {
    segments: [
      { key: "active", label: "active", value: 11, color: "var(--t-intent-ok)" },
      { key: "planned", label: "planned", value: 4, color: "var(--t-intent-plan)" },
      { key: "deprecated", label: "deprecated", value: 2, color: "var(--t-fg-muted)" },
    ],
  },
};

/** Test kinds in the corpus. */
export const TestKinds: Story = {
  args: {
    height: 6,
    segments: [
      { key: "unit", label: "Unit", value: 42, color: "var(--t-series-1)" },
      { key: "integration", label: "Integration", value: 18, color: "var(--t-series-2)" },
      { key: "e2e", label: "End-to-end", value: 7, color: "var(--t-series-3)" },
    ],
  },
};

/** Empty set — the band stays a quiet line. */
export const Empty: Story = {
  args: { segments: [{ key: "active", label: "active", value: 0, color: "var(--t-intent-ok)" }] },
};
