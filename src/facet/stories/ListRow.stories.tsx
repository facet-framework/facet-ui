import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { ListRow, Surface } from "..";

const meta: Meta<typeof ListRow> = {
  title: "Components/Data display/ListRow",
  component: ListRow,
  tags: ["stable"],
  parameters: {
    facet: {
      use: [
        "For a list of items that each have a title and one line of detail.",
        "For an index of pages or records.",
      ],
      avoid: ["For rows with several comparable values; use DataTable."],
      related: ["DataTable"],
      rules: [
        {
          rule: "Index lists use ListRow",
          why: "Rows give every index the same height, hover, focus and current state; a list of links invents a look of its own.",
          do: {
            caption: "Pages as rows on a flush surface.",
            render: () => (
              <Surface pad={false} style={{ inlineSize: "100%" }}>
                <ListRow href="#colour" title="Colour" sub="Roles in two modes" />
                <ListRow href="#space" title="Space" sub="Eight steps" />
              </Surface>
            ),
          },
          dont: {
            caption: "A bullet list of underlined links.",
            render: () => (
              <ul>
                <li>
                  <a href="#colour">Colour</a>
                </li>
                <li>
                  <a href="#space">Space</a>
                </li>
              </ul>
            ),
          },
        },
      ],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof ListRow>;

export const Primary: Story = { args: { title: "Overview", sub: "Where it starts", href: "#/" } };

export const Usage: Story = {
  render: (args) => (
    <Surface>
      <ListRow {...args} title="Overview" sub="Where it starts" href="#/" />
      <ListRow {...args} title="Tokens" sub="Roles of every palette" href="#/tokens" current />
    </Surface>
  ),
};
