import { forwardRef, type Ref, useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { type DomProps, mergeClassNames } from "../../component-dom";
import { useText } from "../i18n/TextProvider";

export type ErrorSummaryItem = {
  /** The id of the control that holds the error, as `Field` hands it to its children. */
  id: string;
  /** The same text the field shows as its `error`. */
  message: ReactNode;
};

export type ErrorSummaryProps = DomProps & {
  /** One entry per invalid field, in the order of the form. Without entries nothing renders. */
  items: ErrorSummaryItem[];
  /** Replaces "N entries need a change". */
  title?: ReactNode;
  /** Moves the focus to the summary when it appears; `true` by default. */
  focusOnShow?: boolean;
};

/**
 * The errors of a form that could not be sent, listed once at its top. Each entry is a link that
 * moves the focus to its control, so a keyboard or screen reader user lands on the field to fix.
 * The summary takes the focus when it appears and is announced as an alert. It repeats the
 * field errors; it never replaces them.
 */
export const ErrorSummary = forwardRef(ErrorSummaryRender);

function ErrorSummaryRender(
  { items, title, focusOnShow = true, className, ...rest }: ErrorSummaryProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const { plural } = useText();
  const own = useRef<HTMLDivElement | null>(null);
  const shown = items.length > 0;
  useEffect(() => {
    if (shown && focusOnShow) own.current?.focus();
  }, [shown, focusOnShow]);
  if (!shown) return null;
  const setRef = (node: HTMLDivElement | null) => {
    own.current = node;
    if (typeof forwardedRef === "function") forwardedRef(node);
    else if (forwardedRef) forwardedRef.current = node;
  };
  const go = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    const control = document.getElementById(id);
    if (!control) return;
    event.preventDefault();
    control.focus();
  };
  return (
    <div
      ref={setRef}
      className={mergeClassNames("t-error-summary", className)}
      role="alert"
      tabIndex={-1}
      {...rest}
    >
      <p className="t-error-summary__title">
        {title ?? plural("primitives.errorSummary.title", items.length)}
      </p>
      <ul className="t-error-summary__list">
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} onClick={go(item.id)}>
              {item.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
