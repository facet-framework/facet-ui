import { deprecatedProp } from "../../component-state";
import {
  forwardRef,
  useEffect,
  useId,
  useRef,
  type ReactNode,
  type Ref,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { type DataAttributes, mergeClassNames, useMergedRef } from "../../component-dom";

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

type ValueHandler = {
  /** Called with the new text; the native `onChange` still receives the event. */
  onValueChange?: (value: string) => void;
  /** Marks the control as invalid (`aria-invalid`); pair it with `Field`'s `error`. */
  invalid?: boolean;
};

export type TextInputProps = DataAttributes &
  Omit<InputHTMLAttributes<HTMLInputElement>, "type"> &
  ValueHandler & {
    type?: "text" | "email" | "url" | "tel" | "password" | "number" | "date" | "time";
    mono?: boolean;
  };

/**
 * A single-line text control in the design system's look.
 * Use it inside `Field`, which supplies the id that connects the label:
 * `<Field label="Name">{(id) => <TextInput id={id} … />}</Field>`.
 */
export const TextInput = forwardRef(TextInputRender);

function TextInputRender(
  { type = "text", invalid, mono, onValueChange, onChange, className, ...rest }: TextInputProps,
  forwardedRef: Ref<HTMLInputElement>,
) {
  return (
    <input
      ref={forwardedRef}
      type={type}
      className={cx("t-input", mono && "t-mono", className)}
      aria-invalid={invalid || undefined}
      onChange={(e) => {
        onChange?.(e);
        onValueChange?.(e.target.value);
      }}
      {...rest}
    />
  );
}

export type TextAreaProps = DataAttributes &
  TextareaHTMLAttributes<HTMLTextAreaElement> &
  ValueHandler & {
    /** The code variant is monospaced for code and structured text. */
    variant?: "default" | "code";
    /** @deprecated Use variant="code". */
    code?: boolean;
  };

/** A multi-line text control. */
export const TextArea = forwardRef(TextAreaRender);

function TextAreaRender(
  { invalid, variant, code, onValueChange, onChange, className, ...rest }: TextAreaProps,
  forwardedRef: Ref<HTMLTextAreaElement>,
) {
  const appearance = deprecatedProp(
    "TextArea",
    "code",
    "variant",
    variant,
    code === undefined ? undefined : code ? "code" : "default",
  );
  return (
    <textarea
      ref={forwardedRef}
      className={cx("t-textarea", appearance === "code" && "t-textarea--code", className)}
      aria-invalid={invalid || undefined}
      onChange={(e) => {
        onChange?.(e);
        onValueChange?.(e.target.value);
      }}
      {...rest}
    />
  );
}

export type CheckboxProps = DataAttributes &
  Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "checked" | "defaultChecked" | "children" | "size"
  > & {
    /** The label beside the box; pressing it ticks the box. Without it, pass `aria-label`. */
    label?: ReactNode;
    /** A line under the label; it is the box's accessible description. */
    description?: ReactNode;
    checked?: boolean;
    defaultChecked?: boolean;
    /** Called with the new state; the native `onChange` still receives the event. */
    onCheckedChange?: (checked: boolean) => void;
    /**
     * Neither ticked nor clear, e.g. a box over a list where some items are ticked: drawn as a
     * dash and announced as mixed. A press ticks or clears it, as the app decides.
     */
    indeterminate?: boolean;
    /** Marks the box as invalid (`aria-invalid`). */
    invalid?: boolean;
  };

/**
 * A checkbox: a mark on an item or a choice in a form that applies when the form is sent. The
 * box is drawn by the design system over a real `<input type="checkbox">`, which stays the
 * accessible element and the target of the pointer, 24 by 24 pixels around the smaller box: it
 * takes the focus, Space ticks it, and its `<label>` ticks it too. For a setting that takes
 * effect at once, use `Switch`.
 */
export const Checkbox = forwardRef(CheckboxRender);

function CheckboxRender(
  {
    label,
    description,
    checked: givenChecked,
    defaultChecked = false,
    onCheckedChange,
    onChange,
    onClick,
    indeterminate = false,
    invalid,
    disabled,
    id: givenId,
    className,
    "aria-describedby": describedBy,
    ...rest
  }: CheckboxProps,
  forwardedRef: Ref<HTMLInputElement>,
) {
  const auto = useId();
  const id = givenId ?? auto;
  const descId = `${id}-description`;
  const own = useRef<HTMLInputElement>(null);
  const targetRef = useMergedRef(own, forwardedRef);
  // `indeterminate` is a property, not an attribute; a press clears it, so it is set after every
  // render while the prop asks for it.
  useEffect(() => {
    if (own.current) own.current.indeterminate = indeterminate;
  });
  return (
    <span className={disabled ? "t-checkbox t-checkbox--disabled" : "t-checkbox"}>
      <span className="t-checkbox__box">
        <input
          ref={targetRef}
          type="checkbox"
          id={id}
          className={mergeClassNames("t-checkbox__input", className)}
          // Uncontrolled, the input keeps its own state, so a form reset restores `defaultChecked`
          // and the box shows what the input holds; controlled, `checked` decides.
          checked={givenChecked}
          defaultChecked={givenChecked === undefined ? defaultChecked : undefined}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={cx(describedBy, description != null && descId) || undefined}
          // Always a handler, so React does not take a controlled box for a read-only field.
          onChange={(e) => onChange?.(e)}
          onClick={(e) => {
            onClick?.(e);
            // A caller that cancels the press keeps the box as it was: nothing changed.
            if (e.defaultPrevented) return;
            // Reported from the click, which every press, Space and the label send: React's change
            // event can miss the first press after a form reset changed the box behind its back.
            onCheckedChange?.(e.currentTarget.checked);
            // A press clears `indeterminate`; while the prop asks for it, the box stays mixed.
            if (indeterminate) e.currentTarget.indeterminate = true;
          }}
          {...rest}
        />
        <span className="t-checkbox__face" aria-hidden="true">
          <svg
            className="t-checkbox__mark"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            focusable="false"
          >
            <path className="t-checkbox__check" d="M2.5 6.25l2.5 2.5 4.5-5" />
            <path className="t-checkbox__dash" d="M3 6h6" />
          </svg>
        </span>
      </span>
      {label != null || description != null ? (
        <span className="t-checkbox__text">
          {label != null ? (
            <label className="t-checkbox__label" htmlFor={id}>
              {label}
            </label>
          ) : null}
          {description != null ? (
            <span id={descId} className="t-checkbox__desc">
              {description}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
