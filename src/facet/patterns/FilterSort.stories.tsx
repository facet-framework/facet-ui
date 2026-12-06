import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { FilterSortPattern } from "./FilterSortPattern";

const meta: Meta<typeof FilterSortPattern> = {
  title: "Patterns/Filter and sort",
  tags: ["beta", "!autodocs"],
  component: FilterSortPattern,
  parameters: { layout: "padded" },
};
export default meta;
type Story = StoryObj<typeof FilterSortPattern>;

/** Sorted by drift; a click on any header sorts by that column. */
export const Flow: Story = {};

/** A facet and a word narrow the rows; the range under the table follows. */
export const Filtered: Story = {
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await userEvent.click(view.getByRole("button", { name: /Open/ }));
    await userEvent.click(view.getByRole("button", { name: /Record/ }));
    await expect(view.getByRole("columnheader", { name: /Record/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
  },
};

/** Nothing matches: the empty state names the word and offers the reset. */
export const NoMatches: Story = {
  play: async ({ canvasElement }) => {
    const view = within(canvasElement);
    await userEvent.type(view.getByRole("searchbox", { name: "Filter records" }), "zzz");
    await expect(view.getByRole("button", { name: "Reset filters" })).toBeVisible();
  },
};
