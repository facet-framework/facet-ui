import type { Meta, StoryObj } from "@storybook/react-vite";
import type { Guidance } from "../../../.storybook/blocks/guidance";
import { OverlayLayer, Surface } from "..";

const meta: Meta<typeof OverlayLayer> = {
  title: "Components/Layout/OverlayLayer",
  component: OverlayLayer,
  tags: ["stable"],
  parameters: {
    facet: {
      use: ["For an overlay of your own that must stand above the page."],
      avoid: ["For a dialog or sheet; they use it already."],
      related: [],
    } satisfies Guidance,
  },
};
export default meta;
type Story = StoryObj<typeof OverlayLayer>;

export const Primary: Story = {
  args: {
    portal: false,
    host: null,
    markerRef: () => undefined,
    children: <Surface variant="float">Content placed in the page flow</Surface>,
  },
};
