import { render, screen, within } from "@testing-library/react";
import { Field, Menu, TextInput } from "../index";

/** Defects the contract work found; each stays fixed. */
describe("Menu", () => {
  it("keeps its header and footer beside the menu role, which owns only menu items", () => {
    render(
      <Menu
        label="Places"
        header={<input aria-label="Filter" />}
        footer={<p>Footer</p>}
        groups={[{ items: [{ key: "a", label: "Alpha" }] }]}
      />,
    );
    const menu = screen.getByRole("menu", { name: "Places" });
    expect(within(menu).getByRole("menuitem", { name: "Alpha" })).toBeInTheDocument();
    expect(within(menu).queryByRole("textbox")).toBeNull();
    expect(within(menu.parentElement as HTMLElement).getByRole("textbox")).toBeInTheDocument();
    expect(within(menu.parentElement as HTMLElement).getByText("Footer")).toBeInTheDocument();
  });

  it("claims no menu role when it has no item", () => {
    render(<Menu label="Places" footer={<p role="status">No match</p>} groups={[{ items: [] }]} />);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("No match");
  });

  it("asks to close on Escape and leaves the key to a dialog around it otherwise", () => {
    const onClose = jest.fn();
    const outer = jest.fn();
    render(
      // eslint-disable-next-line jsx-a11y/no-static-element-interactions
      <div onKeyDown={(e) => outer(e.defaultPrevented)}>
        <Menu
          label="Places"
          onClose={onClose}
          groups={[{ items: [{ key: "a", label: "Alpha" }] }]}
        />
      </div>,
    );
    screen.getByRole("menuitem").focus();
    screen
      .getByRole("menuitem")
      .dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
      );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(outer).toHaveBeenCalledWith(true);
  });
});

describe("Field", () => {
  it("makes its error the description of the control and marks the control invalid", () => {
    render(
      <Field label="Email" error="Not an address">
        {(id, aria) => <TextInput id={id} {...aria} />}
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAccessibleDescription("Not an address");
    expect(input).toBeInvalid();
  });

  it("makes its hint the description of the control while there is no error", () => {
    render(
      <Field label="Email" hint="We never share it.">
        {(id, aria) => <TextInput id={id} {...aria} />}
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Email" });
    expect(input).toHaveAccessibleDescription("We never share it.");
    expect(input).toBeValid();
  });

  it("describes nothing when there is neither", () => {
    render(<Field label="Email">{(id, aria) => <TextInput id={id} {...aria} />}</Field>);
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-describedby");
  });
});
