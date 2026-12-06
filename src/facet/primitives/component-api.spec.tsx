import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { BarChart, Button, DataTable, Dialog, ListRow, Segment, Sheet, Switch } from "../../index";

describe("component API conventions", () => {
  it("keeps the caller's class and clears the old ref when a row changes DOM target", () => {
    const firstRef = createRef<HTMLAnchorElement>();
    const secondRef = createRef<HTMLButtonElement>();
    const { rerender } = render(
      <ListRow ref={firstRef} href="/one" title="One" className="custom" aria-label="First" />,
    );
    expect(firstRef.current).toBe(screen.getByRole("link", { name: "First" }));
    expect(firstRef.current).toHaveClass("t-list-row", "custom");
    rerender(
      <ListRow
        ref={secondRef}
        onClick={() => undefined}
        title="One"
        className="custom"
        data-row-id="one"
      />,
    );
    expect(firstRef.current).toBeNull();
    expect(secondRef.current).toBe(screen.getByRole("button", { name: "One" }));
    expect(secondRef.current).toHaveAttribute("data-row-id", "one");
  });

  it("resolves option props by value and keeps controlled selection until the parent updates", () => {
    const onValueChange = jest.fn();
    const options = [
      { value: "a", label: "First" },
      { value: "b", label: "Second" },
    ];
    const optionProps = (value: string) =>
      value === "b" ? { "aria-disabled": true, "aria-label": "Unavailable", tabIndex: -1 } : {};
    const ref = createRef<HTMLDivElement>();
    const { rerender } = render(
      <Segment ref={ref} label="Views" value="a" options={options} optionProps={optionProps} />,
    );
    expect(ref.current).toBe(screen.getByRole("radiogroup", { name: "Views" }));
    const unavailable = screen.getByRole("radio", { name: "Unavailable" });
    expect(unavailable).toHaveAttribute("aria-disabled", "true");
    expect(unavailable).toHaveAttribute("tabindex", "-1");
    rerender(
      <Segment
        ref={ref}
        label="Views"
        value="a"
        options={[...options].reverse()}
        optionProps={optionProps}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.click(unavailable);
    expect(onValueChange).not.toHaveBeenCalled();
    rerender(
      <Segment
        ref={ref}
        label="Views"
        value="a"
        options={options}
        optionProps={(value) => ({ "data-option-key": value })}
        onValueChange={onValueChange}
      />,
    );
    fireEvent.click(screen.getByRole("radio", { name: "Second" }));
    expect(onValueChange).toHaveBeenCalledWith("b");
    expect(screen.getByRole("radio", { name: "First" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("radio", { name: "Second" })).toHaveAttribute("data-option-key", "b");
  });

  it("updates an uncontrolled value and preserves descriptions on the interactive target", () => {
    const onCheckedChange = jest.fn();
    render(
      <Switch
        label="Enabled"
        defaultChecked={false}
        onCheckedChange={onCheckedChange}
        hint="Built-in help"
        aria-describedby="extra"
      />,
    );
    const control = screen.getByRole("switch", { name: "Enabled" });
    expect(control.getAttribute("aria-describedby")?.split(" ")).toHaveLength(2);
    expect(control).toHaveAttribute("aria-describedby", expect.stringContaining("extra "));
    fireEvent.click(control);
    expect(control).toHaveAttribute("aria-checked", "true");
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("applies grid slots by row ID and column key after reorder", () => {
    const rowKey = (row: string) => row;
    const ref = createRef<HTMLTableElement>();
    const props = {
      label: "Records",
      rowKey,
      scrollProps: { className: "scroll", "aria-label": "Scrollable records" },
      headProps: { "data-head": "records" },
      headerProps: (column: string) => ({ "data-column": column, className: "header" }),
      rowProps: (id: string) => ({ "data-custom-row": id, "aria-rowindex": id === "b" ? 5 : 4 }),
      cellProps: (id: string, column: string) => ({ "data-cell": `${id}/${column}` }),
      onRowClick: jest.fn(),
    };
    const columns = [
      { key: "name", label: "Name", render: (row: string) => row },
      { key: "rank", label: "Rank", numeric: true, render: () => 1 },
    ];
    const { rerender } = render(
      <DataTable ref={ref} {...props} rows={["a", "b"]} columns={columns} />,
    );
    const scroll = screen.getByRole("region", { name: "Scrollable records" });
    const table = within(scroll).getByRole("grid", { name: "Records" });
    expect(ref.current).toBe(table);
    expect(scroll).toHaveClass("t-table-wrap", "scroll");
    expect(table.querySelector("thead")).toHaveAttribute("data-head", "records");
    expect(within(table).getByRole("columnheader", { name: "Rank" })).toHaveClass(
      "t-num",
      "header",
    );
    rerender(<DataTable ref={ref} {...props} rows={["b", "a"]} columns={[...columns].reverse()} />);
    const firstRow = within(table).getAllByRole("row")[1];
    expect(firstRow).toHaveAttribute("data-custom-row", "b");
    expect(firstRow).toHaveAttribute("aria-rowindex", "5");
    const firstCell = firstRow.children[0];
    expect(firstCell).toHaveAttribute("data-cell", "b/rank");
    fireEvent.keyDown(firstRow, { key: "Enter" });
    expect(props.onRowClick).toHaveBeenCalledWith("b");
  });

  it("lets a modal ignore scrim presses and still close from its header", () => {
    const ref = createRef<HTMLElement>();
    const onOpenChange = jest.fn();
    const onScrimClick = jest.fn();
    render(
      <Dialog
        ref={ref}
        defaultOpen
        title="Details"
        closeOnScrimClick={false}
        onOpenChange={onOpenChange}
        scrimProps={{ "data-testid": "scrim", onClick: onScrimClick, className: "custom" }}
      >
        Body
      </Dialog>,
    );
    expect(ref.current).toBe(screen.getByRole("dialog", { name: "Details" }));
    const scrim = screen.getByTestId("scrim");
    expect(scrim).toHaveClass("t-scrim", "custom");
    fireEvent.click(scrim);
    expect(onScrimClick).toHaveBeenCalledTimes(1);
    expect(onOpenChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(ref.current).toBeNull();
  });

  it("lets a sheet hide its close button while keeping scrim dismissal", () => {
    const onOpenChange = jest.fn();
    render(
      <Sheet
        open
        title="Details"
        onOpenChange={onOpenChange}
        showCloseButton={false}
        scrimProps={{ "data-testid": "scrim" }}
      >
        Body
      </Sheet>,
    );
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    fireEvent.click(screen.getByTestId("scrim"));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.getByRole("dialog", { name: "Details" })).toBeInTheDocument();
  });

  it("renders a floating non-modal dialog without a scrim or focus takeover", () => {
    const { rerender } = render(<button type="button">Forwards</button>);
    const outside = screen.getByRole("button", { name: "Forwards" });
    outside.focus();
    rerender(
      <>
        <button type="button">Forwards</button>
        <Dialog open modal={false} title="Details" scrimProps={{ "data-testid": "scrim" }}>
          Body
        </Dialog>
      </>,
    );
    expect(screen.getByRole("dialog", { name: "Details" })).not.toHaveAttribute("aria-modal");
    expect(screen.queryByTestId("scrim")).toBeNull();
    expect(screen.getByRole("button", { name: "Forwards" })).toHaveFocus();
  });

  it("clears a chart selection when the selected item is activated again", () => {
    const bars = [
      { key: "a", label: "Accounts", value: 3 },
      { key: "b", label: "Billing", value: 1 },
    ];
    const onValueChange = jest.fn();
    const { rerender } = render(
      <BarChart label="Domains" bars={bars} value="a" onValueChange={onValueChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Billing/ }));
    expect(onValueChange).toHaveBeenLastCalledWith("b");
    fireEvent.click(screen.getByRole("button", { name: /Accounts/ }));
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(screen.getByRole("button", { name: /Accounts/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    rerender(<BarChart label="Domains" bars={bars} value={null} onValueChange={onValueChange} />);
    expect(screen.getByRole("button", { name: /Accounts/ })).toHaveAttribute(
      "aria-pressed",
      "false",
    );

    rerender(<BarChart key="local" label="Domains" bars={bars} defaultValue="b" />);
    const billing = screen.getByRole("button", { name: /Billing/ });
    expect(billing).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(billing);
    expect(billing).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(billing);
    expect(billing).toHaveAttribute("aria-pressed", "true");
  });

  it("reports every activation to a chart's legacy onPick and leaves the selection to the caller", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    const pick = jest.fn();
    try {
      render(
        <BarChart
          label="Domains"
          bars={[{ key: "a", label: "Accounts", value: 3 }]}
          value="a"
          {...{ onPick: pick }}
        />,
      );
      fireEvent.click(screen.getByRole("button", { name: /Accounts/ }));
      expect(pick).toHaveBeenCalledWith("a");
    } finally {
      warn.mockRestore();
    }
  });

  it("preserves deprecated props and lets the canonical prop win with a development warning", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    const handler = jest.fn();
    try {
      const { rerender } = render(
        <Button busy onClick={handler}>
          Save
        </Button>,
      );
      const button = screen.getByRole("button", { name: "Save" });
      expect(button).toHaveAttribute("aria-busy", "true");
      fireEvent.click(button);
      expect(handler).not.toHaveBeenCalled();
      rerender(
        <Button busy loading={false} onClick={handler}>
          Save
        </Button>,
      );
      expect(button).not.toHaveAttribute("aria-busy");
      fireEvent.click(button);
      expect(handler).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn).toHaveBeenCalledWith("[Button] busy is deprecated. Use loading instead.");
    } finally {
      warn.mockRestore();
    }
  });
});
