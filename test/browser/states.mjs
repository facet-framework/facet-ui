/**
 * The state of each scenario worth auditing: what a keyboard user sees after the first
 * interaction, not the page at rest.
 */
export const SCENARIO_STATES = {
  menu: [(page) => page.getByRole("button", { name: "Actions" }).click()],
  dialog: [(page) => page.getByRole("button", { name: "Open dialog" }).click()],
  sheet: [(page) => page.getByRole("button", { name: "Open sheet" }).click()],
  more: [(page) => page.getByRole("button", { name: "Open more" }).click()],
  tabs: [(page) => page.getByRole("tab", { name: "Two" }).click()],
  "area-tabs": [(page) => page.getByRole("tab", { name: "Two" }).click()],
  table: [(page) => page.getByRole("button", { name: /Size/ }).click()],
  selection: [(page) => page.getByRole("radio", { name: "Grid" }).click()],
  select: [
    (page) => page.getByRole("checkbox", { name: "Code review" }).click(),
    (page) => page.getByRole("combobox", { name: "Colour" }).focus(),
    (page) => page.keyboard.press("ArrowDown"),
  ],
  "select-form": [(page) => page.getByRole("button", { name: "Save A" }).click()],
  toolbar: [],
  breadcrumbs: [(page) => page.getByRole("button", { name: "Show siblings" }).click()],
};
