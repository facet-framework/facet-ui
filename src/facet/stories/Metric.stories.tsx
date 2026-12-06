import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Metric, Row } from "..";

const meta: Meta<typeof Metric> = {
  title: "Components/Data display/Metric",
  component: Metric,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For one measured figure with its label, alone or in a grid."],
      avoid: ["For a figure that needs a sentence; use Finding."],
      related: ["Finding"],
      rules: [
        {
          rule: "Not measured is not zero",
          why: "A zero claims a measurement; a missing value must say that nothing was measured.",
          do: {
            caption: "The metric says the value was not measured.",
            render: () => <Metric label="Drift" value={null} />,
          },
          dont: {
            caption: "A zero for a value nobody measured.",
            render: () => <Metric label="Drift" value={0} />,
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Metric>;

export const Primary: Story = { args: { label: "Records", value: 42 } };

export const Tones: Story = {
  render: (args) => (
    <Row gap={6}>
      <Metric {...args} label="Covered" value={30} of={42} tone="ok" />
      <Metric {...args} label="Drift" value={4} tone="warn" />
      <Metric {...args} label="Failed" value={1} tone="bad" />
    </Row>
  ),
};

export const Large: Story = {
  render: (args) => <Metric {...args} label="Records" value={1284} size="large" />,
};

export const NotMeasured: Story = {
  name: "Not measured: a dash, never zero",
  render: (args) => <Metric {...args} label="Drift" value={null} />,
};
