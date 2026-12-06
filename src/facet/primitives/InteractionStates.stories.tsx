import type { Meta, StoryObj } from "@storybook/react-vite";
import { StateMatrix, type StateColumn, type StateRow } from "../../../.storybook/pseudo-states";
import { Button, Chip, Field, IconButton, SearchField, Segment, Switch, Tabs } from "./controls";
import { ListRow } from "./display";
import { Icon } from "./Icon";
import { Distribution } from "./display";
import { DataTable } from "./collection";
import { Checkbox, TextArea, TextInput } from "./inputs";
import { Select } from "./select";
import { Breadcrumbs } from "./overlay";
import { Pyramid, Treemap } from "./proportion";
import { ColorSwatches } from "./toolbar";

/**
 * Every interaction state of every interactive component, as a still picture. Hover, press
 * and focus are shown through `[data-pseudo-…]` copies of the real rules, so the visual
 * regression covers each state in both modes and with forced colours.
 */
const meta: Meta = {
  title: "Foundations/Interaction states",
  tags: ["!autodocs"],
  parameters: { layout: "padded" },
};
export default meta;
type Story = StoryObj;

const rest: StateColumn = { label: "rest" };
const hover: StateColumn = { label: "hover", pseudo: ["hover"] };
const pressed: StateColumn = { label: "pressed", pseudo: ["hover", "active"] };
const focus: StateColumn = { label: "focus", pseudo: ["focus", "focus-visible"] };
const selected: StateColumn = { label: "selected" };
const selectedHover: StateColumn = { label: "selected, hover", pseudo: ["hover"] };
const selectedFocus: StateColumn = { label: "selected, focus", pseudo: ["focus", "focus-visible"] };
const disabled: StateColumn = { label: "disabled", attrs: { "aria-disabled": "true" } };
const loading: StateColumn = { label: "loading", attrs: { "aria-busy": "true" } };
const isSelected = (state: string) => state.startsWith("selected");
/** A button draws its spinner from `loading`; the attribute alone only marks it busy. */
const isLoading = (state: string) => state === "loading";

const controlColumns = [rest, hover, pressed, focus, selected, selectedHover, disabled, loading];
const selectable = ["loading"];
const controlRows: StateRow[] = [
  {
    label: "Button",
    render: (state) => (
      <Button pressed={isSelected(state) || undefined} loading={isLoading(state)}>
        Save
      </Button>
    ),
  },
  {
    label: "Button, primary",
    skip: ["selected", "selected, hover"],
    render: (state) => (
      <Button variant="primary" loading={isLoading(state)}>
        Publish
      </Button>
    ),
  },
  {
    label: "Button, quiet",
    render: (state) => (
      <Button
        variant="quiet"
        icon="filter"
        pressed={isSelected(state) || undefined}
        loading={isLoading(state)}
      >
        Filter
      </Button>
    ),
  },
  {
    label: "Button, danger",
    skip: ["selected", "selected, hover"],
    render: (state) => (
      <Button variant="danger" loading={isLoading(state)}>
        Delete
      </Button>
    ),
  },
  {
    label: "IconButton",
    render: (state) => (
      <IconButton
        icon="pin"
        label="Pin"
        pressed={isSelected(state) || undefined}
        loading={isLoading(state)}
      />
    ),
  },
  {
    label: "Chip",
    skip: selectable,
    render: (state) => (
      <Chip pressed={isSelected(state)} onPressedChange={() => undefined} count={12}>
        planned
      </Chip>
    ),
  },
  {
    label: "Segment option",
    target: ".t-segment__opt:first-child",
    skip: selectable,
    render: (state) => (
      <Segment
        label="View"
        value={isSelected(state) ? "list" : "table"}
        onValueChange={() => undefined}
        options={[
          { value: "list", label: "List" },
          { value: "table", label: "Table" },
        ]}
      />
    ),
  },
  {
    label: "Page number",
    skip: selectable,
    render: (state) => (
      <button
        type="button"
        className="t-pager__num"
        aria-current={isSelected(state) ? "page" : undefined}
      >
        3
      </button>
    ),
  },
];

/** Buttons, chips, segments and page numbers: the controls that stand on their own. */
export const Controls: Story = {
  render: () => <StateMatrix rows={controlRows} columns={controlColumns} />,
};

const fieldColumns: StateColumn[] = [
  rest,
  hover,
  focus,
  { label: "invalid", attrs: { "aria-invalid": "true" } },
  { label: "read-only", attrs: { readonly: "" } },
  { label: "disabled", attrs: { disabled: "" } },
];
const fieldRows: StateRow[] = [
  {
    label: "TextInput",
    render: () => <TextInput aria-label="Title" defaultValue="First steps" />,
  },
  {
    label: "Select",
    target: ".t-select",
    skip: ["read-only"],
    render: () => (
      <Select
        aria-label="Capability"
        defaultValue="guides"
        options={[
          { value: "start", label: "Getting started" },
          { value: "guides", label: "Guides" },
        ]}
      />
    ),
  },
  {
    label: "TextArea",
    render: () => <TextArea aria-label="Summary" defaultValue="Two lines of text." rows={2} />,
  },
  {
    label: "SearchField",
    target: ".t-search",
    skip: ["invalid", "read-only"],
    render: (state) => (
      <SearchField
        label="Search"
        defaultValue="atlas"
        disabled={state === "disabled" || undefined}
      />
    ),
  },
  {
    label: "Field",
    target: "input",
    skip: ["hover", "read-only", "disabled"],
    render: (state) => (
      <Field
        label="Path"
        hint={state === "invalid" ? undefined : "Where the page lives."}
        error={state === "invalid" ? "This path is already taken." : undefined}
      >
        {(id, describe) => (
          <input id={id} className="t-input" defaultValue="guides/start" {...describe} />
        )}
      </Field>
    ),
  },
];

/** Text fields, selects and the search field, with an error and read-only. */
export const Fields: Story = {
  render: () => <StateMatrix rows={fieldRows} columns={fieldColumns} wide />,
};

const choiceColumns = [rest, hover, pressed, focus, selected, selectedHover, disabled];
const choiceRows: StateRow[] = [
  {
    label: "Switch",
    target: ".t-switch",
    render: (state) => <Switch label="Motion" checked={isSelected(state)} />,
  },
  {
    label: "Checkbox",
    target: ".t-checkbox__input",
    render: (state) => (
      <Checkbox
        label="Code review"
        checked={isSelected(state)}
        onCheckedChange={() => undefined}
        disabled={state === "disabled" || undefined}
      />
    ),
  },
  {
    label: "Tab",
    target: ".t-tab:first-child",
    render: (state) => (
      <Tabs
        label="Sections"
        value={isSelected(state) ? "tasks" : "code"}
        onValueChange={() => undefined}
        items={[
          { value: "tasks", label: "Tasks" },
          { value: "code", label: "Code" },
        ]}
      />
    ),
  },
  {
    label: "Colour swatch",
    target: ".t-swatch:first-child",
    skip: ["pressed", "disabled"],
    render: (state) => (
      <ColorSwatches
        label="Colour"
        value={isSelected(state) ? "a" : "b"}
        onValueChange={() => undefined}
        options={[
          { value: "a", label: "Blue", color: "var(--t-series-1)" },
          { value: "b", label: "Green", color: "var(--t-series-3)" },
        ]}
      />
    ),
  },
];

/** Switches, tabs and swatches: choices with an on, chosen or current value. */
export const Choices: Story = {
  render: () => <StateMatrix rows={choiceRows} columns={choiceColumns} />,
};

const itemColumns = [rest, hover, pressed, focus, selected, selectedHover, selectedFocus];
const tableRows = [
  { key: "a", title: "Gate", refs: 19 },
  { key: "b", title: "Drift", refs: 4 },
];
const itemRows: StateRow[] = [
  {
    label: "Menu item",
    target: ".t-menu-item",
    render: (state) => (
      <div className="t-float" style={{ padding: 4 }}>
        <button
          type="button"
          className="t-menu-item"
          role="menuitemcheckbox"
          aria-checked={isSelected(state)}
        >
          Copy id
        </button>
      </div>
    ),
  },
  {
    label: "Select option",
    target: ".t-select__option",
    skip: ["pressed"],
    render: (state) => (
      <div className="t-float" style={{ padding: 4 }}>
        <div
          role="option"
          className="t-select__option"
          aria-selected={isSelected(state)}
          data-active={state.endsWith("hover") || state.endsWith("focus") || undefined}
          data-keyboard={state.endsWith("focus") || undefined}
        >
          <span className="t-select__option-text">Test coverage</span>
          <Icon name="check" size={16} className="t-select__check" />
        </div>
      </div>
    ),
  },
  {
    label: "ListRow",
    target: ".t-list-row",
    render: (state) => (
      <div className="t-surface">
        <ListRow
          title="Commit gate"
          sub="guardrails"
          onClick={() => undefined}
          current={isSelected(state) || undefined}
        />
      </div>
    ),
  },
  {
    label: "Table row",
    target: "tbody tr:first-child",
    render: (state) => (
      <DataTable
        label="Records"
        rows={tableRows}
        rowKey={(r) => r.key}
        onRowClick={() => undefined}
        selectedKey={isSelected(state) ? "a" : undefined}
        columns={[
          { key: "title", label: "Title", render: (r) => r.title },
          { key: "refs", label: "Refs", numeric: true, render: (r) => r.refs },
        ]}
      />
    ),
  },
];

/** Menu items, list rows and table rows: items that sit flush in a container. */
export const Items: Story = {
  // Known axe exceptions: aria-required-parent on the isolated rows, landmark-unique.
  parameters: { a11y: { test: "todo" } },
  render: () => <StateMatrix rows={itemRows} columns={itemColumns} wide />,
};

const markColumns = [rest, hover, pressed, focus, selected, selectedHover, selectedFocus];
const markRows: StateRow[] = [
  {
    label: "Treemap cell",
    target: ".t-treemap__cell",
    render: (state) => (
      <div style={{ width: 120 }}>
        <Treemap
          label="Size"
          height={72}
          value={isSelected(state) ? "a" : null}
          onValueChange={() => undefined}
          items={[
            { key: "a", label: "Core", value: 5 },
            { key: "b", label: "Atlas", value: 3 },
          ]}
        />
      </div>
    ),
  },
  {
    label: "Distribution part",
    target: ".t-dist__seg",
    render: (state) => (
      <div style={{ width: 120 }}>
        <Distribution
          label="States"
          onPick={() => undefined}
          parts={[
            { key: "a", label: "Open", value: 6, active: isSelected(state) },
            { key: "b", label: "Closed", value: 4 },
          ]}
        />
      </div>
    ),
  },
  {
    label: "Pyramid layer",
    target: ".t-pyramid__layer",
    render: (state) => (
      <div style={{ width: 140 }}>
        <Pyramid
          label="Funnel"
          value={isSelected(state) ? "a" : null}
          onValueChange={() => undefined}
          layers={[{ key: "a", label: "Top", value: 8 }]}
        />
      </div>
    ),
  },
];

const navigationColumns = [rest, hover, pressed, focus];
const navigationRows: StateRow[] = [
  {
    label: "Sortable header",
    target: "th:last-child > button",
    render: () => (
      <DataTable
        label="Records"
        rows={tableRows}
        rowKey={(r) => r.key}
        sort={{ key: "title", dir: "asc" }}
        onSortChange={() => undefined}
        columns={[
          { key: "title", label: "Title", sortable: true, render: (r) => r.title },
          { key: "refs", label: "Refs", numeric: true, sortable: true, render: (r) => r.refs },
        ]}
      />
    ),
  },
  {
    label: "Breadcrumb caret",
    target: ".t-crumbs__caret",
    render: () => (
      <Breadcrumbs
        onToggleSiblings={() => undefined}
        crumbs={[
          { key: "root", label: "Product", onClick: () => undefined },
          {
            key: "domain",
            label: "navigation",
            onClick: () => undefined,
            siblings: [{ key: "x", label: "catalog", onSelect: () => undefined }],
          },
          { key: "rec", label: "atlas" },
        ]}
      />
    ),
  },
  {
    label: "Breadcrumb",
    target: ".t-crumbs li:first-child > button",
    render: () => (
      <Breadcrumbs
        crumbs={[
          { key: "root", label: "Product", onClick: () => undefined },
          { key: "rec", label: "atlas" },
        ]}
      />
    ),
  },
];

/** Sortable headers and breadcrumbs: the ways to move through and order a collection. */
export const Navigation: Story = {
  // Known axe exception: landmark-unique for the repeated navigation landmarks.
  parameters: { a11y: { test: "todo" } },
  render: () => <StateMatrix rows={navigationRows} columns={navigationColumns} wide />,
};

/** Chart marks that act as filters: their fill is data, so their states draw over it. */
export const Marks: Story = {
  render: () => <StateMatrix rows={markRows} columns={markColumns} wide />,
};
