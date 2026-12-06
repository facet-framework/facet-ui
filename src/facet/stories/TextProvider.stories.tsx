import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { Button, TextProvider } from "..";

const meta: Meta<typeof TextProvider> = {
  title: "Components/Layout/TextProvider",
  component: TextProvider,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["Once, around the app, to set the language of every component."],
      avoid: ["For one-off strings; pass the text as a prop."],
      related: [],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof TextProvider>;

export const Primary: Story = {
  args: {
    locale: "en",
    children: (
      <>
        <Button variant="primary">Save</Button>
      </>
    ),
  },
};
