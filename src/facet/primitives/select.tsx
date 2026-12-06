import {
  forwardRef,
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ChangeEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type Ref,
} from "react";
import { type DataAttributes, mergeClassNames, useMergedRef } from "../../component-dom";
import { useControllableValue } from "../../component-state";
import { Icon } from "./Icon";
import { useOutsidePress } from "./overlay";

export type SelectOption = {
  value: string;
  label: string;
  /** Shown and announced, but cannot be chosen; the arrows and type-ahead skip it. */
  disabled?: boolean;
  /** A second line under the label in the open list; it is not shown on the closed select. */
  description?: string;
};

/** Options under a heading in the open list (`role="group"`, named by its label). */
export type SelectOptionGroup = { label: string; options: SelectOption[] };

export type SelectProps = DataAttributes &
  Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    "value" | "defaultValue" | "onChange" | "children" | "type" | "name" | "form"
  > & {
    /** The options, flat or in groups. */
    options: (SelectOption | SelectOptionGroup)[];
    value?: string;
    defaultValue?: string;
    /** Called with the value of the option that was chosen. */
    onValueChange?: (value: string) => void;
    /** Shown while the value matches no option. Without it the first enabled option is chosen. */
    placeholder?: string;
    /**
     * Submits the value with a form under this name, through an unseen field. A form reset
     * restores `defaultValue` and reports it through `onValueChange`.
     */
    name?: string;
    form?: string;
    /** Marks the control as invalid (`aria-invalid`); pair it with `Field`'s `error`. */
    invalid?: boolean;
    /**
     * Says that a value is required (`aria-required`). A submit without a value is blocked: in
     * the browser's order of the form's fields, the browser focuses the trigger, which is marked
     * invalid until a value is chosen. Whether the browser's own message stays visible depends on
     * the browser, so pair `required` with `Field`'s `error` for a message the reader can see
     * (WCAG 3.3.1). A silent `checkValidity()` changes nothing visible.
     */
    required?: boolean;
    /** `small` stands in a toolbar or a pager, at the height of a small button. */
    size?: "default" | "small";
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    /**
     * The platform's own `<select>` instead of the designed list: its picker, its keyboard and,
     * on a phone, its wheel or sheet. The DOM target is then the `<select>`, and `onChange` gets
     * its change event. Option groups and descriptions are left to the platform.
     */
    native?: boolean;
    /** With `native` only: the change event of the `<select>`. */
    onChange?: (event: ChangeEvent<HTMLSelectElement>) => void;
  };

const isGroup = (entry: SelectOption | SelectOptionGroup): entry is SelectOptionGroup =>
  "options" in entry;

/** The options in list order, groups flattened. */
function flatten(options: SelectProps["options"]): SelectOption[] {
  return options.flatMap((entry) => (isGroup(entry) ? entry.options : [entry]));
}

/** How long typed letters stay one search, as in the platform's select. */
const TYPEAHEAD_MS = 500;
/** How many options PageUp and PageDown move. */
const PAGE = 10;
/** The room the list keeps from the window's edge. */
const EDGE = 8;

/**
 * A select: a button that shows the chosen option and opens a list of the others (WAI-ARIA
 * select-only combobox). The trigger has the calm look of a default button: the raised fill and
 * shadow, a hairline edge and a chevron. Use it inside `Field`, which links the label:
 * `<Field label="Sort">{(id) => <Select id={id} … />}</Field>`.
 *
 * The focus stays on the trigger; the list follows it through `aria-activedescendant`. Enter,
 * Space and the arrows open the list on the chosen option, Home and End open it on the first and
 * last; typing letters moves to the next option that starts with them. In the open list the
 * arrows, Home, End, PageUp and PageDown move, Enter and Space choose and close, Escape closes
 * without a change, and Tab chooses an option the keys moved to and moves on. The list opens
 * below the trigger, above it when there is more room there, is at least as wide as the trigger
 * and scrolls when it is taller than the room it has.
 */
export const Select = forwardRef(SelectRender);

function SelectRender(
  props: SelectProps,
  forwardedRef: Ref<HTMLButtonElement | HTMLSelectElement>,
) {
  if (props.native) return <NativeSelect {...props} forwardedRef={forwardedRef} />;
  return <ListSelect {...props} forwardedRef={forwardedRef} />;
}

type Rendered = SelectProps & { forwardedRef: Ref<HTMLButtonElement | HTMLSelectElement> };

function NativeSelect({
  options,
  invalid,
  onValueChange,
  onChange,
  className,
  size,
  native: _native,
  placeholder,
  open: _open,
  defaultOpen: _defaultOpen,
  onOpenChange: _onOpenChange,
  forwardedRef,
  ...rest
}: Rendered) {
  const empty = placeholder != null && rest.value === undefined && rest.defaultValue === undefined;
  return (
    <select
      ref={forwardedRef as Ref<HTMLSelectElement>}
      className={mergeClassNames(
        size === "small"
          ? "t-select t-select--native t-select--small"
          : "t-select t-select--native",
        className,
      )}
      aria-invalid={invalid || undefined}
      defaultValue={empty ? "" : undefined}
      onChange={(e) => {
        onChange?.(e);
        onValueChange?.(e.target.value);
      }}
      {...(rest as Record<string, unknown>)}
    >
      {placeholder != null ? (
        <option value="" disabled>
          {placeholder}
        </option>
      ) : null}
      {options.map((entry) =>
        isGroup(entry) ? (
          <optgroup key={`g-${entry.label}`} label={entry.label}>
            {entry.options.map((o) => (
              <option key={o.value} value={o.value} disabled={o.disabled}>
                {o.label}
              </option>
            ))}
          </optgroup>
        ) : (
          <option key={entry.value} value={entry.value} disabled={entry.disabled}>
            {entry.label}
          </option>
        ),
      )}
    </select>
  );
}

function ListSelect({
  options,
  value: givenValue,
  defaultValue,
  onValueChange,
  placeholder,
  name,
  form,
  invalid,
  required,
  size = "default",
  open: givenOpen,
  defaultOpen = false,
  onOpenChange,
  native: _native,
  onChange: _onChange,
  disabled,
  className,
  id: givenId,
  onClick,
  onKeyDown,
  onKeyUp,
  onBlur,
  onFocus,
  forwardedRef,
  "aria-invalid": ariaInvalid,
  ...rest
}: Rendered) {
  const flat = flatten(options);
  const firstEnabled = flat.find((o) => !o.disabled)?.value ?? "";
  const [value, setValue] = useControllableValue(
    givenValue,
    defaultValue ?? (placeholder != null ? "" : firstEnabled),
    onValueChange,
  );
  const [openState, setOpen] = useControllableValue(givenOpen, defaultOpen, onOpenChange);
  const open = openState && !disabled;
  const chosen = flat.findIndex((o) => o.value === value);
  // The option the keys move, named by `aria-activedescendant`; a list that starts open starts on
  // the chosen option.
  const [active, setActive] = useState(() => (open ? chosen : -1));
  // Whether the active option was reached by keys, which draws the focus ring on it; an option
  // under the pointer only takes the hover wash.
  const [byKeys, setByKeys] = useState(false);
  const auto = useId();
  const id = givenId ?? auto;
  const listId = `${id}-list`;
  const optionId = (i: number) => `${id}-option-${i}`;
  const boxRef = useRef<HTMLSpanElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const targetRef = useMergedRef(buttonRef, forwardedRef as Ref<HTMLButtonElement>);
  const typed = useRef({ text: "", at: 0 });
  // Set when Tab or a press outside has just reported a close, so the blur of that same gesture
  // does not report it again. It covers that one blur only: a consumer that keeps the list open
  // still gets every later request to close.
  const settledRef = useRef(false);
  const settle = () => {
    settledRef.current = true;
    setOpen(false);
  };
  const pressingRef = useOutsidePress(open, boxRef, settle);
  // A submit without a value of a `required` select: the trigger is marked invalid until a value
  // is chosen.
  const [missingState, setMissing] = useState(false);
  const missing = missingState && !value;
  // What a form reset restores, read when the reset happens.
  const resetTo = defaultValue ?? (placeholder != null ? "" : firstEnabled);
  const resetRef = useRef({ resetTo, value, setValue });
  useLayoutEffect(() => {
    resetRef.current = { resetTo, value, setValue };
  });
  useEffect(() => {
    const owner = buttonRef.current?.form;
    if (!owner) return;
    const onReset = (event: Event) => {
      // Read once the reset's handlers have run: a reset one of them cancels changes nothing.
      queueMicrotask(() => {
        if (event.defaultPrevented) return;
        const { resetTo: next, value: now, setValue: set } = resetRef.current;
        setMissing(false);
        if (next !== now) set(next);
      });
    };
    owner.addEventListener("reset", onReset);
    return () => owner.removeEventListener("reset", onReset);
  }, [form]);
  // The list is named like the trigger: by the caller's label, else by the visible label that
  // names the trigger (`Field` gives it an id), else by the trigger itself. The label is found in
  // the document, so the name is written there too.
  const ownName = rest["aria-label"]
    ? { "aria-label": rest["aria-label"] }
    : rest["aria-labelledby"]
      ? { "aria-labelledby": rest["aria-labelledby"] }
      : undefined;
  const named = ownName != null;
  // Looked up when the select mounts and each time the list opens, not on every render.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || named) return;
    const label = document.querySelector(`label[for="${CSS.escape(id)}"]`);
    list.setAttribute("aria-labelledby", label?.id || id);
  }, [open, id, named]);

  const enabled = (i: number) => i >= 0 && i < flat.length && !flat[i].disabled;
  const firstFrom = (from: number, step: 1 | -1) => {
    for (let i = from; i >= 0 && i < flat.length; i += step) if (enabled(i)) return i;
    return -1;
  };
  const first = () => firstFrom(0, 1);
  const last = () => firstFrom(flat.length - 1, -1);

  const show = (at: number) => {
    // A list that opens starts a new gesture: a close settled before it does not apply to it.
    settledRef.current = false;
    setActive(at >= 0 ? at : enabled(chosen) ? chosen : first());
    setByKeys(true);
    setOpen(true);
  };
  const close = () => {
    pressingRef.current = false;
    setOpen(false);
  };
  const choose = (i: number) => {
    if (!enabled(i)) return;
    if (flat[i].value !== value) setValue(flat[i].value);
    close();
  };
  const move = (at: number) => {
    if (at < 0) return;
    setActive(at);
    setByKeys(true);
  };

  /** The next enabled option whose label starts with the letters typed so far. */
  const search = (char: string, from: number, now: number) => {
    const t = typed.current;
    t.text = now - t.at > TYPEAHEAD_MS ? char : t.text + char;
    t.at = now;
    const text = t.text.toLowerCase();
    // One letter pressed again walks the options that start with it.
    const repeated = text.split("").every((c) => c === text[0]);
    const query = repeated ? text[0] : text;
    const start = repeated || from < 0 ? from + 1 : from;
    for (let n = 0; n < flat.length; n += 1) {
      const i = (start + n) % flat.length;
      if (enabled(i) && flat[i].label.toLowerCase().startsWith(query)) return i;
    }
    return -1;
  };
  const searching = (now: number) => now - typed.current.at <= TYPEAHEAD_MS && typed.current.text;

  const onKeys = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    onKeyDown?.(e);
    // A key on the trigger starts a new gesture; a close settled before it does not apply to it.
    settledRef.current = false;
    if (e.defaultPrevented || disabled) return;
    const { key, altKey } = e;
    const printable = key.length === 1 && !e.ctrlKey && !e.metaKey && !altKey;
    if (!open) {
      if (key === "ArrowDown" || key === "ArrowUp" || key === "Enter" || key === " ") {
        e.preventDefault();
        show(-1);
      } else if (key === "Home" || key === "End") {
        e.preventDefault();
        show(key === "Home" ? first() : last());
      } else if (printable) {
        e.preventDefault();
        show(search(key, chosen, e.timeStamp));
      }
      return;
    }
    if (key === "Escape") {
      // Stopped here, so an Escape inside a dialog closes only the list.
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (key === "Tab") {
      // The browser moves the focus on. An option the keys moved to is chosen on the way; one
      // under the pointer is not, so Tab after a hover closes without a change.
      if (byKeys && enabled(active) && flat[active].value !== value) setValue(flat[active].value);
      pressingRef.current = false;
      settle();
    } else if (key === "Enter" || (key === " " && !searching(e.timeStamp))) {
      e.preventDefault();
      choose(active);
    } else if (key === "ArrowUp" && altKey) {
      e.preventDefault();
      choose(active);
    } else if (key === "ArrowDown") {
      e.preventDefault();
      move(firstFrom(active + 1, 1));
    } else if (key === "ArrowUp") {
      e.preventDefault();
      move(firstFrom(active - 1, -1));
    } else if (key === "Home") {
      e.preventDefault();
      move(first());
    } else if (key === "End") {
      e.preventDefault();
      move(last());
    } else if (key === "PageDown") {
      e.preventDefault();
      move(firstFrom(Math.min(flat.length - 1, active + PAGE), -1));
    } else if (key === "PageUp") {
      e.preventDefault();
      move(firstFrom(Math.max(0, active - PAGE), 1));
    } else if (printable) {
      e.preventDefault();
      move(search(key, active, e.timeStamp));
    }
  };

  // The list opens below the trigger, or above it where there is more room there; it scrolls
  // within the room it has and lines up with the trigger's end when its start would leave the
  // window.
  const place = () => {
    const box = boxRef.current;
    const list = listRef.current;
    if (!box || !list) return;
    list.style.maxBlockSize = "";
    const cap = parseFloat(getComputedStyle(list).maxBlockSize) || Infinity;
    const rect = box.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - EDGE;
    const above = rect.top - EDGE;
    const need = Math.min(cap, list.scrollHeight);
    const side = need > below && above > below ? "top" : "bottom";
    const room = Math.max(0, side === "top" ? above : below);
    if (room < need) list.style.maxBlockSize = `${room}px`;
    const rtl = getComputedStyle(box).direction === "rtl";
    const width = list.getBoundingClientRect().width;
    const overflow = rtl ? rect.right - width < 0 : rect.left + width > window.innerWidth;
    // Written on the wrapper, not kept in state: the place follows from the layout just measured.
    box.dataset.side = side;
    box.dataset.align = overflow ? "end" : "start";
  };
  const placeRef = useRef(place);
  useLayoutEffect(() => {
    placeRef.current = place;
  });
  // Measured when the list opens and when its options change, and again while it is open as the
  // window is resized or anything around it scrolls.
  const optionsKey = options
    .map((entry) =>
      isGroup(entry)
        ? `${entry.label}\u0001${entry.options.map((o) => o.label).join("\u0002")}`
        : entry.label,
    )
    .join("\u0003");
  useLayoutEffect(() => {
    if (open) placeRef.current();
  }, [open, optionsKey]);
  useEffect(() => {
    if (!open) return;
    // A scroll of the list itself leaves its place unchanged.
    const onMove = (e: Event) => {
      if (e.target === listRef.current) return;
      placeRef.current();
    };
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open]);

  // The active option stays in view as the keys move it.
  useEffect(() => {
    if (!open || active < 0) return;
    const option = document.getElementById(optionId(active));
    option?.scrollIntoView?.({ block: "nearest" });
    // optionId depends only on the id, which is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active]);

  const label = chosen >= 0 ? flat[chosen].label : (placeholder ?? "");
  // The list index of each entry's first option: an option counts one, a group its options.
  const count = (entry: SelectOption | SelectOptionGroup) =>
    isGroup(entry) ? entry.options.length : 1;
  const starts = options.map((_, gi) =>
    options.slice(0, gi).reduce((sum, entry) => sum + count(entry), 0),
  );
  const renderOption = (o: SelectOption, i: number) => {
    const selected = i === chosen;
    return (
      // The keys belong to the combobox, which holds the focus; an option answers the pointer.
      // eslint-disable-next-line jsx-a11y/click-events-have-key-events
      <div
        key={`${i}-${o.value}`}
        id={optionId(i)}
        role="option"
        tabIndex={-1}
        className="t-select__option"
        aria-selected={selected}
        aria-labelledby={`${optionId(i)}-label`}
        aria-describedby={o.description ? `${optionId(i)}-desc` : undefined}
        aria-disabled={o.disabled || undefined}
        data-active={i === active || undefined}
        data-keyboard={(i === active && byKeys) || undefined}
        onPointerMove={() => {
          if (o.disabled || (i === active && !byKeys)) return;
          setActive(i);
          setByKeys(false);
        }}
        onClick={() => {
          choose(i);
          buttonRef.current?.focus();
        }}
      >
        <span className="t-select__option-text">
          <span id={`${optionId(i)}-label`} className="t-wrap">
            {o.label}
          </span>
          {o.description ? (
            <span id={`${optionId(i)}-desc`} className="t-select__option-desc t-wrap">
              {o.description}
            </span>
          ) : null}
        </span>
        <Icon name="check" size={16} className="t-select__check" />
      </div>
    );
  };

  return (
    // The wrapper only tracks a press inside the trigger and its list; the keys are the trigger's.
    <span
      ref={boxRef}
      className={size === "small" ? "t-selectbox t-selectbox--small" : "t-selectbox"}
      onPointerDown={() => {
        if (open) pressingRef.current = true;
      }}
    >
      <button
        ref={targetRef}
        type="button"
        id={id}
        role="combobox"
        className={mergeClassNames(
          size === "small" ? "t-select t-select--small" : "t-select",
          className,
        )}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open && active >= 0 ? optionId(active) : undefined}
        aria-invalid={invalid || ariaInvalid || missing || undefined}
        aria-required={required || undefined}
        disabled={disabled}
        form={form}
        {...rest}
        onFocus={(e) => {
          settledRef.current = false;
          onFocus?.(e);
        }}
        onClick={(e) => {
          onClick?.(e);
          if (e.defaultPrevented) return;
          if (open) close();
          else {
            settledRef.current = false;
            setActive(enabled(chosen) ? chosen : first());
            setByKeys(false);
            setOpen(true);
          }
        }}
        onKeyDown={onKeys}
        onKeyUp={(e) => {
          onKeyUp?.(e);
          // Space was handled on key down; a button would click again on its release.
          if (e.key === " ") e.preventDefault();
        }}
        onBlur={(e) => {
          onBlur?.(e);
          // The focus leaving closes the list without a change, unless a press in it is under way
          // or the gesture that moved the focus has already closed it.
          if (settledRef.current) {
            settledRef.current = false;
            return;
          }
          if (open && !pressingRef.current) close();
        }}
      >
        <span className="t-select__value">
          <span
            className={chosen >= 0 ? "t-select__label" : "t-select__label t-select__placeholder"}
          >
            {label}
          </span>
          {/* Every label in the same cell, unseen, so the trigger is as wide as the widest. */}
          {flat.map((o, i) => (
            <span key={`${i}-${o.value}`} className="t-select__sizer" aria-hidden="true">
              {o.label}
            </span>
          ))}
          {placeholder != null ? (
            <span className="t-select__sizer" aria-hidden="true">
              {placeholder}
            </span>
          ) : null}
        </span>
        <Icon name="chevronDown" size={16} className="t-select__chevron" />
      </button>
      {/* The list is always in the document, so `aria-controls` names an element. */}
      <div
        ref={listRef}
        id={listId}
        role="listbox"
        {...ownName}
        className="t-select__list t-float"
        hidden={!open}
        tabIndex={-1}
        // A press in the list keeps the focus on the trigger.
        onMouseDown={(e) => e.preventDefault()}
      >
        {options.map((entry, gi) =>
          isGroup(entry) ? (
            <div
              key={`g-${gi}`}
              role="group"
              aria-labelledby={`${id}-group-${gi}`}
              className="t-select__group"
            >
              <div id={`${id}-group-${gi}`} className="t-select__group-label" role="presentation">
                {entry.label}
              </div>
              {entry.options.map((o, oi) => renderOption(o, starts[gi] + oi))}
            </div>
          ) : (
            <Fragment key={`o-${gi}`}>{renderOption(entry, starts[gi])}</Fragment>
          ),
        )}
      </div>
      {/* The value in the form: submitted under `name`, checked for `required` by the browser.
          A field the reader never sees or reaches. When a submit finds it empty, the browser
          focuses it and shows its message over the trigger, which it covers; the focus moves on
          to the trigger at once, and the trigger is marked invalid. A silent `checkValidity()`
          focuses nothing and so changes nothing here. */}
      {name || required ? (
        <input
          className="t-select__proxy"
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
          name={name}
          form={form}
          value={value ?? ""}
          required={required}
          disabled={disabled}
          onChange={() => {}}
          onFocus={(e) => {
            if (!e.currentTarget.validity.valid) setMissing(true);
            buttonRef.current?.focus();
          }}
        />
      ) : null}
    </span>
  );
}
