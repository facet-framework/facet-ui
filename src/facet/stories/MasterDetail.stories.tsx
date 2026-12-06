import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { ListRow, MasterDetail, Surface } from "..";

const meta: Meta<typeof MasterDetail> = {
  title: "Templates/MasterDetail",
  component: MasterDetail,
  tags: ["stable"],
  parameters: {
    gallery: { scale: 0.5, fill: true },
    facet: {
      use: ["For a list of records beside the open record."],
      avoid: ["For settings sections; use SettingsLayout.", "For equal columns; use Columns."],
      related: ["SettingsLayout", "Columns"],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof MasterDetail>;

export const Primary: Story = {
  args: {
    pane: "list",
    list: (
      <Surface pad={false}>
        <ListRow title="First record" sub="Opens the detail" />
        <ListRow title="Second record" />
      </Surface>
    ),
    detail: <Surface>The selected record</Surface>,
  },
};
