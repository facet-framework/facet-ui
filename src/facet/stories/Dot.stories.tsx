import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Dot, Row, Text } from "..";

const meta: Meta<typeof Dot> = {
  title: "Components/Feedback/Dot",
  component: Dot,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For a status beside a word that already names it, such as a row title."],
      avoid: ["When the status needs a word; use Badge."],
      related: ["Badge"],
      rules: [
        {
          rule: "A dot never speaks alone",
          why: "Colour is not enough to tell states apart; the word beside the dot says what it means.",
          do: {
            caption: "The dot stands beside the state's name.",
            render: () => (
              <Row gap={2}>
                <Dot tone="ok" />
                <Text>Backed</Text>
              </Row>
            ),
          },
          dont: {
            caption: "Three dots in a row, told apart only by colour.",
            render: () => (
              <Row gap={2}>
                <Dot tone="ok" />
                <Dot tone="warn" />
                <Dot tone="bad" />
              </Row>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof Dot>;

export const Primary: Story = { args: { tone: "ok" } };

export const Tones: Story = {
  render: (args) => (
    <Row gap={2}>
      <Dot {...args} tone="ok" />
      <Dot {...args} tone="warn" />
      <Dot {...args} tone="plan" />
      <Dot {...args} tone="bad" />
    </Row>
  ),
};

export const Open: Story = {
  render: (args) => <Dot {...args} tone="plan" open />,
};
