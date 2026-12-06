import { useEffect, useRef, useState } from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { Field } from "./controls";
import { Checkbox } from "./inputs";
import { Select, type SelectProps } from "./select";

const options = [
  { value: "tests", label: "Tests" },
  { value: "drift", label: "Drift", description: "Out of step with the code" },
  { value: "owner", label: "Owner", disabled: true },
];

const audit = async (context: Element) => {
  const result = await axe.run(context, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
    rules: { "color-contrast": { enabled: false } },
  });
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" | ")}`);
};

function renderSelect(props: Partial<SelectProps> = {}) {
  const user = userEvent.setup();
  render(
    <>
      <Field label="Colour">{(id) => <Select id={id} options={options} {...props} />}</Field>
      <button type="button">Elsewhere</button>
    </>,
  );
  const trigger = screen.getByRole("combobox", { name: "Colour" });
  return { user, trigger };
}

describe("Select", () => {
  it("shows the chosen option's label and the first enabled option without a value", () => {
    const { trigger } = renderSelect();
    expect(trigger).toHaveTextContent(/^Tests/);
    expect(trigger).toHaveClass("t-select");
    expect(trigger.closest(".t-selectbox")).not.toBeNull();
  });

  it("names the open list by the field's label and marks the chosen option", async () => {
    const { user, trigger } = renderSelect({ defaultValue: "drift" });
    await user.click(trigger);
    const list = screen.getByRole("listbox", { name: "Colour" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const drift = within(list).getByRole("option", { name: /Drift/ });
    expect(drift).toHaveAttribute("aria-selected", "true");
    expect(within(list).getByRole("option", { name: "Tests" })).toHaveAttribute(
      "aria-selected",
      "false",
    );
    expect(within(list).getByRole("option", { name: "Owner" })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(drift).toHaveTextContent("Out of step with the code");
    // A pointer opens it on the chosen option without the keyboard's ring.
    expect(trigger).toHaveAttribute("aria-activedescendant", drift.id);
    expect(drift).toHaveAttribute("data-active", "true");
    expect(drift).not.toHaveAttribute("data-keyboard");
    expect(await audit(document.body)).toEqual([]);
  });

  it("picks an option with the pointer, closes and keeps the focus on the trigger", async () => {
    const onValueChange = jest.fn();
    const { user, trigger } = renderSelect({ onValueChange });
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: /Drift/ }));
    expect(onValueChange).toHaveBeenCalledWith("drift");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveTextContent(/^Drift/);
  });

  it("ignores a press on a disabled option and on a chosen one", async () => {
    const onValueChange = jest.fn();
    const { user, trigger } = renderSelect({ onValueChange });
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Owner" }));
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    await user.click(screen.getByRole("option", { name: "Tests" }));
    expect(onValueChange).not.toHaveBeenCalled();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("follows the pointer with the active option", async () => {
    const { user, trigger } = renderSelect();
    await user.click(trigger);
    const drift = screen.getByRole("option", { name: /Drift/ });
    fireEvent.pointerMove(drift);
    expect(trigger).toHaveAttribute("aria-activedescendant", drift.id);
    fireEvent.pointerMove(screen.getByRole("option", { name: "Owner" }));
    expect(trigger).toHaveAttribute("aria-activedescendant", drift.id);
  });

  it("closes on a press outside and when the focus leaves, without a change", async () => {
    const onValueChange = jest.fn();
    const onOpenChange = jest.fn();
    const { user, trigger } = renderSelect({ onValueChange, onOpenChange });
    await user.click(trigger);
    await user.keyboard("{ArrowDown}");
    await user.click(screen.getByRole("button", { name: "Elsewhere" }));
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
    await user.click(trigger);
    act(() => trigger.blur());
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("reports a close by Tab once", async () => {
    const onOpenChange = jest.fn();
    const { user, trigger } = renderSelect({ onOpenChange });
    act(() => trigger.focus());
    await user.keyboard("{ArrowDown}");
    await user.tab();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("reports every request to close while the caller keeps the list open", async () => {
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    render(
      <>
        <Select aria-label="Colour" options={options} open onOpenChange={onOpenChange} />
        <p>Outside</p>
      </>,
    );
    act(() => screen.getByRole("combobox").focus());
    await user.keyboard("{Escape}");
    await user.keyboard("{Escape}");
    await user.click(screen.getByText("Outside"));
    expect(onOpenChange.mock.calls).toEqual([[false], [false], [false]]);
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-expanded", "true");
  });

  it("reports one press outside once, also to a caller that renders again and refuses", async () => {
    const onOpenChange = jest.fn();
    function Refuser() {
      const [, setCount] = useState(0);
      return (
        <>
          <Select
            aria-label="Colour"
            options={options}
            open
            onOpenChange={(next) => {
              onOpenChange(next);
              setCount((n) => n + 1);
            }}
          />
          <p>Outside</p>
        </>
      );
    }
    const user = userEvent.setup();
    render(<Refuser />);
    act(() => screen.getByRole("combobox").focus());
    await user.click(screen.getByText("Outside"));
    expect(onOpenChange.mock.calls).toEqual([[false]]);
    // The next gesture is reported again.
    act(() => screen.getByRole("combobox").focus());
    await user.keyboard("{Escape}");
    expect(onOpenChange.mock.calls).toEqual([[false], [false]]);
  });

  it("reports the focus leaving after a press outside that kept the focus", async () => {
    const onOpenChange = jest.fn();
    const user = userEvent.setup();
    render(
      <>
        <Select aria-label="Colour" options={options} onOpenChange={onOpenChange} />
        {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions */}
        <div onMouseDown={(e) => e.preventDefault()}>Keeps the focus</div>
        <button type="button">Other</button>
      </>,
    );
    const trigger = screen.getByRole("combobox");
    await user.click(trigger);
    await user.click(screen.getByText("Keeps the focus"));
    expect(trigger).toHaveFocus();
    await user.click(trigger);
    act(() => screen.getByRole("button", { name: "Other" }).focus());
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]]);
  });

  it("chooses on Tab only an option the keys moved to", async () => {
    const onValueChange = jest.fn();
    const { user, trigger } = renderSelect({ onValueChange });
    await user.click(trigger);
    await user.hover(screen.getByRole("option", { name: "Drift" }));
    await user.tab();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(onValueChange).not.toHaveBeenCalled();
    act(() => trigger.focus());
    await user.keyboard("{ArrowDown}{ArrowDown}");
    await user.tab();
    expect(onValueChange).toHaveBeenCalledWith("drift");
  });

  it("names an option by its label and describes it by its description", async () => {
    const { user, trigger } = renderSelect();
    await user.click(trigger);
    const drift = screen.getByRole("option", { name: "Drift" });
    expect(drift).toHaveAccessibleDescription("Out of step with the code");
  });

  it("closes from Escape without letting a surrounding handler see it", async () => {
    const outer = jest.fn();
    const user = userEvent.setup();
    render(
      // eslint-disable-next-line jsx-a11y/no-static-element-interactions
      <div onKeyDown={(e) => e.key === "Escape" && outer()}>
        <Select aria-label="Colour" options={options} />
      </div>,
    );
    const trigger = screen.getByRole("combobox", { name: "Colour" });
    act(() => trigger.focus());
    await user.keyboard("{ArrowDown}{Escape}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(outer).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(outer).toHaveBeenCalledTimes(1);
  });

  it("works controlled: the value changes only when the caller passes it", async () => {
    const onValueChange = jest.fn();
    const { user, trigger } = renderSelect({ value: "tests", onValueChange });
    act(() => trigger.focus());
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");
    expect(onValueChange).toHaveBeenCalledWith("drift");
    expect(trigger).toHaveTextContent(/^Tests/);
  });

  it("takes its open state from the caller", async () => {
    function Controlled() {
      const [open, setOpen] = useState(true);
      return (
        <>
          <Select aria-label="Colour" options={options} open={open} onOpenChange={setOpen} />
          <output data-testid="open">{String(open)}</output>
        </>
      );
    }
    const user = userEvent.setup();
    render(<Controlled />);
    expect(screen.getByRole("listbox", { name: "Colour" })).toBeVisible();
    act(() => screen.getByRole("combobox").focus());
    await user.keyboard("{Escape}");
    expect(screen.getByTestId("open")).toHaveTextContent("false");
  });

  it("shows a placeholder while no option is chosen", () => {
    render(<Select aria-label="Owner" placeholder="Choose an owner" options={options} />);
    const trigger = screen.getByRole("combobox", { name: "Owner" });
    expect(trigger).toHaveTextContent(/^Choose an owner/);
    expect(trigger.querySelector(".t-select__placeholder")).not.toBeNull();
  });

  it("submits its value with a form through an unseen field", async () => {
    const user = userEvent.setup();
    render(
      <form aria-label="Settings">
        <Select aria-label="Colour" name="colour" options={options} />
      </form>,
    );
    const form = screen.getByRole("form", { name: "Settings" }) as HTMLFormElement;
    expect(new FormData(form).get("colour")).toBe("tests");
    await user.click(screen.getByRole("combobox"));
    await user.click(screen.getByRole("option", { name: /Drift/ }));
    expect(new FormData(form).get("colour")).toBe("drift");
  });

  it("returns to its default value when its form is reset", async () => {
    const onValueChange = jest.fn();
    const user = userEvent.setup();
    render(
      <form aria-label="Settings">
        <Select
          aria-label="Colour"
          name="colour"
          options={options}
          defaultValue="tests"
          onValueChange={onValueChange}
        />
        <button type="reset">Reset</button>
      </form>,
    );
    const form = screen.getByRole("form", { name: "Settings" }) as HTMLFormElement;
    const trigger = screen.getByRole("combobox");
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Drift" }));
    expect(new FormData(form).get("colour")).toBe("drift");
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(trigger).toHaveTextContent(/^Tests/);
    expect(new FormData(form).get("colour")).toBe("tests");
    expect(onValueChange.mock.calls).toEqual([["drift"], ["tests"]]);
  });

  it("keeps its value when a handler cancels the form's reset", async () => {
    const user = userEvent.setup();
    render(
      <form onReset={(e) => e.preventDefault()}>
        <Select aria-label="Colour" options={options} defaultValue="tests" />
        <button type="reset">Reset</button>
      </form>,
    );
    const trigger = screen.getByRole("combobox");
    await user.click(trigger);
    await user.click(screen.getByRole("option", { name: "Drift" }));
    await user.click(screen.getByRole("button", { name: "Reset" }));
    await act(async () => {});
    expect(trigger).toHaveTextContent(/^Drift/);
  });

  it("blocks a submit without a value when required and marks the trigger invalid", async () => {
    const onSubmit = jest.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const user = userEvent.setup();
    render(
      <form aria-label="Record" onSubmit={onSubmit}>
        <Select aria-label="Owner" name="owner" required placeholder="Choose" options={options} />
        <button type="submit">Save</button>
      </form>,
    );
    const trigger = screen.getByRole("combobox", { name: "Owner" });
    expect(trigger).not.toHaveAttribute("aria-invalid");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).not.toHaveBeenCalled();
    // The browser focuses the first invalid field, here the unseen one; jsdom does not, so the
    // test does. The focus moves on to the trigger at once.
    const proxy = document.querySelector("input.t-select__proxy") as HTMLInputElement;
    act(() => proxy.focus());
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    await user.keyboard("{ArrowDown}{Enter}");
    expect(trigger).not.toHaveAttribute("aria-invalid");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("changes nothing on a silent validity check", async () => {
    function Form() {
      const ref = useRef<HTMLFormElement>(null);
      const [title, setTitle] = useState("");
      const [valid, setValid] = useState(false);
      useEffect(() => {
        setValid(Boolean(ref.current?.checkValidity()));
      }, [title]);
      return (
        <form ref={ref}>
          <input aria-label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Select aria-label="Owner" name="owner" required placeholder="Choose" options={options} />
          <button type="submit" disabled={!valid}>
            Save
          </button>
        </form>
      );
    }
    const user = userEvent.setup();
    render(<Form />);
    const title = screen.getByRole("textbox", { name: "Title" });
    await user.click(title);
    await user.keyboard("ab");
    expect(title).toHaveValue("ab");
    expect(title).toHaveFocus();
    expect(screen.getByRole("combobox")).not.toHaveAttribute("aria-invalid");
  });

  it("keeps the unseen form field out of the Tab order and the accessibility tree", () => {
    render(<Select aria-label="Owner" name="owner" required options={options} />);
    const proxy = document.querySelector("input.t-select__proxy") as HTMLInputElement;
    expect(proxy).toHaveAttribute("tabindex", "-1");
    expect(proxy).toHaveAttribute("aria-hidden", "true");
    expect(proxy.required).toBe(true);
  });

  it("announces invalid and required, and a disabled select does not open", async () => {
    const user = userEvent.setup();
    render(
      <>
        <Select aria-label="Invalid" invalid required options={options} />
        <Select aria-label="Off" disabled options={options} />
      </>,
    );
    const invalid = screen.getByRole("combobox", { name: "Invalid" });
    expect(invalid).toHaveAttribute("aria-invalid", "true");
    expect(invalid).toHaveAttribute("aria-required", "true");
    const off = screen.getByRole("combobox", { name: "Off" });
    expect(off).toBeDisabled();
    await user.click(off);
    expect(off).toHaveAttribute("aria-expanded", "false");
  });

  it("groups options under a named group", async () => {
    const user = userEvent.setup();
    render(
      <Select
        aria-label="Colour"
        options={[
          { label: "Coverage", options: [{ value: "tests", label: "Tests" }] },
          { label: "Change", options: [{ value: "drift", label: "Drift" }] },
        ]}
      />,
    );
    await user.click(screen.getByRole("combobox"));
    const group = screen.getByRole("group", { name: "Change" });
    expect(within(group).getByRole("option", { name: "Drift" })).toBeInTheDocument();
    expect(await audit(document.body)).toEqual([]);
  });

  it("is small in a pager and as wide as its widest option", () => {
    render(<Select aria-label="Size" size="small" options={options} />);
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveClass("t-select--small");
    const sizers = trigger.querySelectorAll(".t-select__sizer");
    expect(Array.from(sizers, (s) => s.textContent)).toEqual(["Tests", "Drift", "Owner"]);
    sizers.forEach((s) => expect(s).toHaveAttribute("aria-hidden", "true"));
  });

  it("keeps a caller's key handler first and lets it prevent the select's keys", async () => {
    const user = userEvent.setup();
    render(
      <Select
        aria-label="Colour"
        options={options}
        onKeyDown={(e) => e.key === "ArrowDown" && e.preventDefault()}
      />,
    );
    const trigger = screen.getByRole("combobox");
    act(() => trigger.focus());
    await user.keyboard("{ArrowDown}");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("renders the platform's select with `native`", async () => {
    const onValueChange = jest.fn();
    const onChange = jest.fn();
    const user = userEvent.setup();
    render(
      <Select
        native
        aria-label="Colour"
        size="small"
        onChange={onChange}
        onValueChange={onValueChange}
        options={[
          { label: "Coverage", options: [{ value: "tests", label: "Tests" }] },
          { value: "drift", label: "Drift" },
        ]}
      />,
    );
    const select = screen.getByRole("combobox", { name: "Colour" });
    expect(select.tagName).toBe("SELECT");
    expect(select).toHaveClass("t-select", "t-select--native", "t-select--small");
    expect(select.querySelector("optgroup")).toHaveAttribute("label", "Coverage");
    await user.selectOptions(select, "drift");
    expect(onValueChange).toHaveBeenCalledWith("drift");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("starts the native select on its placeholder", () => {
    render(<Select native aria-label="Owner" placeholder="Choose" options={options} />);
    expect(screen.getByRole("combobox")).toHaveValue("");
    expect(screen.getByRole("option", { name: "Choose" })).toBeDisabled();
  });
});

describe("Checkbox", () => {
  it("is a real checkbox named by its label, which ticks it", async () => {
    const onCheckedChange = jest.fn();
    const user = userEvent.setup();
    render(<Checkbox label="Code review" onCheckedChange={onCheckedChange} />);
    const box = screen.getByRole("checkbox", { name: "Code review" });
    expect(box.tagName).toBe("INPUT");
    await user.click(screen.getByText("Code review"));
    expect(box).toBeChecked();
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
  });

  it("is described by its description", () => {
    render(<Checkbox label="Code review" description="Counts as a test" aria-describedby="x" />);
    const box = screen.getByRole("checkbox");
    expect(box).toHaveAccessibleDescription(/Counts as a test/);
    expect(box.getAttribute("aria-describedby")).toMatch(/^x /);
  });

  it("works controlled and calls the native change handler too", async () => {
    const onChange = jest.fn();
    const onCheckedChange = jest.fn();
    const user = userEvent.setup();
    render(
      <Checkbox
        label="Code review"
        checked={false}
        onChange={onChange}
        onCheckedChange={onCheckedChange}
      />,
    );
    const box = screen.getByRole("checkbox");
    await user.click(box);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
    expect(box).not.toBeChecked();
  });

  it("keeps its own state uncontrolled, so a form reset restores the default", async () => {
    const onCheckedChange = jest.fn();
    function Form() {
      const [, setCount] = useState(0);
      return (
        <form>
          <Checkbox label="Review" defaultChecked onCheckedChange={onCheckedChange} />
          <button type="reset">Reset</button>
          <button type="button" onClick={() => setCount((n) => n + 1)}>
            Render
          </button>
        </form>
      );
    }
    const user = userEvent.setup();
    render(<Form />);
    const box = screen.getByRole("checkbox", { name: "Review" });
    await user.click(box);
    expect(box).not.toBeChecked();
    await user.click(screen.getByRole("button", { name: "Reset" }));
    expect(box).toBeChecked();
    await user.click(screen.getByRole("button", { name: "Render" }));
    expect(box).toBeChecked();
    await user.click(box);
    expect(box).not.toBeChecked();
    expect(onCheckedChange.mock.calls).toEqual([[false], [false]]);
  });

  it("takes `checked` without a change handler and logs no error", () => {
    const error = jest.spyOn(console, "error").mockImplementation(() => {});
    try {
      render(<Checkbox label="Review" checked onCheckedChange={() => {}} />);
      expect(screen.getByRole("checkbox", { name: "Review" })).toBeChecked();
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it("reports nothing when the caller cancels the press", async () => {
    const onCheckedChange = jest.fn();
    const user = userEvent.setup();
    render(
      <Checkbox
        label="Review"
        onClick={(e) => e.preventDefault()}
        onCheckedChange={onCheckedChange}
      />,
    );
    const box = screen.getByRole("checkbox", { name: "Review" });
    await user.click(box);
    expect(box).not.toBeChecked();
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("is mixed while `indeterminate` holds, also after a press", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Checkbox label="All" indeterminate />);
    const box = screen.getByRole("checkbox") as HTMLInputElement;
    expect(box.indeterminate).toBe(true);
    expect(box).toBePartiallyChecked();
    await user.click(box);
    expect(box.indeterminate).toBe(true);
    rerender(<Checkbox label="All" />);
    expect(box.indeterminate).toBe(false);
  });

  it("is disabled and invalid on the input, and the label shows it", () => {
    render(<Checkbox label="Code review" disabled invalid />);
    const box = screen.getByRole("checkbox");
    expect(box).toBeDisabled();
    expect(box).toHaveAttribute("aria-invalid", "true");
    expect(box.closest(".t-checkbox")).toHaveClass("t-checkbox--disabled");
  });

  it("takes `aria-label` without a visible label", async () => {
    render(<Checkbox aria-label="Select row" />);
    expect(screen.getByRole("checkbox", { name: "Select row" })).toBeInTheDocument();
    expect(document.querySelector(".t-checkbox__text")).toBeNull();
    expect(await audit(document.body)).toEqual([]);
  });
});
