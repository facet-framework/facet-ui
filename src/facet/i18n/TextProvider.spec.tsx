import { memo, useState } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { de } from "./de";
import { TextProvider, useText } from "./TextProvider";

describe("TextProvider", () => {
  function Undo({ onRender }: { onRender: () => void }) {
    const { t } = useText();
    onRender();
    return <span data-testid="undo">{t("primitives.toast.undo")}</span>;
  }
  const QuietUndo = memo(Undo);

  function Host({
    words,
    locale = "en",
    onRender,
  }: {
    words?: () => Record<string, string>;
    locale?: string;
    onRender: () => void;
  }) {
    const [, setTick] = useState(0);
    return (
      <>
        <button type="button" onClick={() => setTick((n) => n + 1)}>
          again
        </button>
        <TextProvider locale={locale} dictionary={words?.()}>
          <QuietUndo onRender={onRender} />
        </TextProvider>
      </>
    );
  }

  it("does not render its readers again for an inline dictionary with the same words", () => {
    const onRender = jest.fn();
    render(<Host words={() => ({ "primitives.toast.undo": "Revert" })} onRender={onRender} />);
    expect(screen.getByTestId("undo")).toHaveTextContent("Revert");
    onRender.mockClear();
    for (let i = 0; i < 5; i++) fireEvent.click(screen.getByRole("button", { name: "again" }));
    expect(onRender).not.toHaveBeenCalled();
  });

  it("speaks the new words when the dictionary changes", () => {
    const onRender = jest.fn();
    const { rerender } = render(
      <Host words={() => ({ "primitives.toast.undo": "Revert" })} onRender={onRender} />,
    );
    rerender(<Host words={() => ({ "primitives.toast.undo": "Take back" })} onRender={onRender} />);
    expect(screen.getByTestId("undo")).toHaveTextContent("Take back");
    rerender(<Host onRender={onRender} />);
    expect(screen.getByTestId("undo")).toHaveTextContent("Undo");
  });

  it("treats an added or removed word as a change", () => {
    const onRender = jest.fn();
    const { rerender } = render(<Host words={() => ({})} onRender={onRender} />);
    expect(screen.getByTestId("undo")).toHaveTextContent("Undo");
    rerender(<Host words={() => ({ "primitives.toast.undo": "Revert" })} onRender={onRender} />);
    expect(screen.getByTestId("undo")).toHaveTextContent("Revert");
    rerender(<Host words={() => ({})} onRender={onRender} />);
    expect(screen.getByTestId("undo")).toHaveTextContent("Undo");
  });

  it("follows a change of locale", () => {
    const onRender = jest.fn();
    const { rerender } = render(<Host onRender={onRender} />);
    expect(screen.getByTestId("undo")).toHaveTextContent("Undo");
    rerender(<Host locale="de" onRender={onRender} />);
    expect(screen.getByTestId("undo")).toHaveTextContent(de["primitives.toast.undo"]);
  });
});
