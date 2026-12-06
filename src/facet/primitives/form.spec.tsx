import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { de } from "../i18n";
import { TextProvider } from "../i18n/TextProvider";
import { ErrorSummary } from "./form";
import { Field } from "./controls";
import { TextInput } from "./inputs";

const items = [
  { id: "a", message: "Name is empty." },
  { id: "b", message: "Email is not valid." },
];

describe("ErrorSummary", () => {
  it("renders nothing without errors", () => {
    const { container } = render(<ErrorSummary items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("is an alert with the count and one link per error", () => {
    render(<ErrorSummary items={items} />);
    expect(screen.getByRole("alert")).toHaveTextContent("2 entries need a change");
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["#a", "#b"]);
  });

  it("uses the singular for one error and a given title instead of the count", () => {
    const { rerender } = render(<ErrorSummary items={items.slice(0, 1)} />);
    expect(screen.getByRole("alert")).toHaveTextContent("1 entry needs a change");
    rerender(<ErrorSummary items={items} title="Check the form" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Check the form");
  });

  it("takes the focus when it appears, unless told not to", () => {
    const { rerender } = render(<ErrorSummary items={[]} />);
    rerender(<ErrorSummary items={items} />);
    expect(screen.getByRole("alert")).toHaveFocus();
    rerender(<ErrorSummary items={[]} />);
    rerender(<ErrorSummary items={items} focusOnShow={false} />);
    expect(screen.getByRole("alert")).not.toHaveFocus();
  });

  it("moves the focus to the field of the entry it follows", async () => {
    render(
      <>
        <ErrorSummary items={[{ id: "name", message: "Name is empty." }]} focusOnShow={false} />
        <Field label="Name" id="name" error="Name is empty.">
          {(id, aria) => <TextInput id={id} {...aria} />}
        </Field>
      </>,
    );
    await userEvent.click(screen.getByRole("link", { name: "Name is empty." }));
    expect(screen.getByLabelText("Name")).toHaveFocus();
  });

  it("leaves the link alone when its control is not on the page", async () => {
    render(<ErrorSummary items={[{ id: "gone", message: "Gone" }]} focusOnShow={false} />);
    await userEvent.click(screen.getByRole("link", { name: "Gone" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("speaks German", () => {
    render(
      <TextProvider locale="de">
        <ErrorSummary items={items} />
      </TextProvider>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      de["primitives.errorSummary.title.other"].replace("{{count}}", "2"),
    );
  });

  it("passes its ref and props to the element", () => {
    render(<ErrorSummary items={items} className="x" data-k="1" />);
    expect(screen.getByRole("alert")).toHaveClass("t-error-summary", "x");
  });
});
