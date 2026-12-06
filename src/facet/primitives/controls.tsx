import { deprecatedProp, useControllableValue } from "../../component-state";
import {
  forwardRef,
  type Ref,
  type ReactElement,
  type RefAttributes,
  useId,
  useRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import {
  type DomProps,
  type DataAttributes,
  mergeClassNames,
  useMergedRef,
} from "../../component-dom";
import { useText } from "../i18n/TextProvider";
import { ButtonLead } from "./buttonLead";
import { Icon, type IconName } from "./Icon";

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

export type ButtonProps = DataAttributes &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> & {
    variant?: "default" | "primary" | "quiet" | "danger";
    size?: "default" | "small";
    icon?: IconName;
    iconAfter?: IconName;
    pressed?: boolean;
    /** Renders a link that looks like a button. */
    href?: string;
    type?: "button" | "submit" | "reset";
    /**
     * Why the action is unavailable. The button stays visible and focusable but is marked
     * `aria-disabled` and ignores clicks; the reason is shown next to it and is its accessible
     * description, so it never lives in a tooltip only.
     */
    disabledReason?: string;
    /**
     * The action is running: the button is marked `aria-busy`, keeps its place and focus, and
     * ignores activation until it is done, so a second press never sends twice. A spinner
     * stands before the label, which stays visible; it takes the place of a leading `icon`.
     */
    loading?: boolean;
    /** @deprecated Use loading. */
    busy?: boolean;
    /** Takes the full width of its container. */
    block?: boolean;
  };

/** Copies the attributes without any React event handler (`onClick`, `onKeyDown`, ...). */
function withoutEventHandlers<T extends object>(attrs: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(attrs).filter(([key]) => !/^on[A-Z]/.test(key)),
  ) as Partial<T>;
}

export const Button = forwardRef(ButtonRender);

function ButtonRender(
  {
    variant = "default",
    size = "default",
    icon,
    iconAfter,
    pressed,
    href,
    className,
    children,
    type = "button",
    disabledReason,
    busy,
    loading: givenLoading,
    block,
    ...rest
  }: ButtonProps,
  forwardedRef: Ref<HTMLButtonElement | HTMLAnchorElement>,
) {
  const loading = deprecatedProp("Button", "busy", "loading", givenLoading, busy);
  const reasonId = useId();
  const cls = cx(
    "t-btn",
    variant !== "default" && `t-btn--${variant}`,
    size === "small" && "t-btn--small",
    !children && icon && "t-btn--icon",
    block && "t-btn--block",
    className,
  );
  // Only a native button that can act shows the spinner: a reason or a link wins over it.
  const spinning = !!loading && !disabledReason && !href;
  const inner = (
    <>
      <ButtonLead icon={icon} size={size} loading={spinning} />
      {children}
      {iconAfter ? <Icon name={iconAfter} size={14} /> : null}
    </>
  );
  if (disabledReason) {
    // A disabled action must not act. Dropping onClick alone is not enough: a submit or reset
    // button still submits or resets its form, and onKeyDown/onPointerDown/onMouseDown still
    // fire. So every type becomes "button" and every on* handler is dropped, not styled away.
    const attrs = withoutEventHandlers(rest);
    const describedBy = attrs["aria-describedby"];
    return (
      <span className="t-btn-reason">
        <button
          ref={forwardedRef as Ref<HTMLButtonElement>}
          type="button"
          className={cls}
          aria-pressed={pressed}
          {...attrs}
          aria-disabled="true"
          aria-describedby={cx(describedBy, reasonId)}
        >
          {inner}
        </button>
        <span id={reasonId} className="t-btn-reason__text">
          {disabledReason}
        </span>
      </span>
    );
  }
  if (href) {
    // A link keeps every attribute and handler it was given; `disabled` has no meaning on it.
    const { disabled: _disabled, ...linkAttrs } = rest;
    return (
      <a
        ref={forwardedRef as Ref<HTMLAnchorElement>}
        className={cls}
        href={href}
        {...(linkAttrs as AnchorHTMLAttributes<HTMLAnchorElement>)}
      >
        {inner}
      </a>
    );
  }
  if (spinning) {
    const { onClick: _onClick, ...attrs } = rest;
    return (
      <button
        ref={forwardedRef as Ref<HTMLButtonElement>}
        type={type}
        className={cls}
        aria-pressed={pressed}
        {...attrs}
        aria-busy="true"
        onClick={(e: MouseEvent<HTMLButtonElement>) => {
          // A submit button would still submit its form: the press is swallowed, not styled away.
          e.preventDefault();
        }}
      >
        {inner}
      </button>
    );
  }
  return (
    <button
      ref={forwardedRef as Ref<HTMLButtonElement>}
      type={type}
      className={cls}
      aria-pressed={pressed}
      {...rest}
    >
      {inner}
    </button>
  );
}

export type IconButtonProps = Omit<ButtonProps, "children" | "icon"> & {
  icon: IconName;
  label: string;
};

/** A square button with only an icon; the label is required and becomes its name. */
export const IconButton = forwardRef(IconButtonRender);

function IconButtonRender(
  { icon, label, ...rest }: IconButtonProps,
  forwardedRef: Ref<HTMLButtonElement | HTMLAnchorElement>,
) {
  return (
    <Button
      ref={forwardedRef}
      icon={icon}
      aria-label={label}
      title={label}
      variant="quiet"
      {...rest}
    />
  );
}

export type SwitchProps = DomProps & {
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (next: boolean) => void;
  label: string;
  disabled?: boolean;
  /**
   * What the setting does. It stands beside the switch, outside the button,
   * and is its accessible description — inside, it would become part of the
   * name and a screen reader would announce the explanation as what the
   * switch is called.
   */
  hint?: ReactNode;
  /**
   * Why the switch cannot be moved. The switch is locked (`aria-disabled`,
   * presses change nothing) and the reason stands beside it as its
   * description: a control that is simply dead reads as a broken surface.
   */
  disabledReason?: string;
  /** @deprecated Use onCheckedChange. */
  onChange?: (next: boolean) => void;
};

export const Switch = forwardRef(SwitchRender);

function SwitchRender(
  {
    checked: givenChecked,
    defaultChecked = false,
    onCheckedChange,
    onChange,
    label,
    disabled,
    hint,
    disabledReason,
    className,
    "aria-describedby": description,
    ...rest
  }: SwitchProps,
  forwardedRef: Ref<HTMLButtonElement>,
) {
  const notify = deprecatedProp("Switch", "onChange", "onCheckedChange", onCheckedChange, onChange);
  const [checked, setChecked] = useControllableValue(givenChecked, defaultChecked, notify);
  const hintId = useId();
  const reasonId = useId();
  const locked = disabled || !!disabledReason;
  const describedBy =
    cx(description, hint != null && hintId, disabledReason && reasonId) || undefined;
  const button = (
    <button
      ref={forwardedRef}
      type="button"
      role="switch"
      className={mergeClassNames("t-switch", className)}
      aria-checked={checked}
      aria-label={label}
      aria-disabled={locked || undefined}
      aria-describedby={describedBy}
      onClick={() => !locked && setChecked(!checked)}
      {...rest}
    >
      <span className="t-switch__track">
        <span className="t-switch__thumb" />
      </span>
    </button>
  );
  if (hint == null && !disabledReason) return button;
  return (
    <span className="t-switch-field">
      {button}
      {hint != null ? (
        <span id={hintId} className="t-switch-field__hint">
          {hint}
        </span>
      ) : null}
      {disabledReason ? (
        <span id={reasonId} className="t-switch-field__reason">
          {disabledReason}
        </span>
      ) : null}
    </span>
  );
}

export type SegmentOption<V extends string> = {
  value: V;
  label: ReactNode;
  icon?: IconName;
  /** Not selectable: stays visible with `aria-disabled` and is skipped by the arrow keys. */
  disabled?: boolean;
  /** Why the option is not selectable; its accessible description and its title. */
  reason?: string;
};

export type SegmentProps<V extends string> = DomProps & {
  label: string;
  value?: V;
  defaultValue?: V;
  onValueChange?: (value: V) => void;
  options: SegmentOption<V>[];
  /** DOM props for the radio identified by its value. */
  optionProps?: (value: V) => DomProps | undefined;
  /** @deprecated Use onValueChange. */
  onChange?: (value: V) => void;
  /** The options share the full width of the container. */
  full?: boolean;
};

/**
 * A choice among few options: a radio group with one tab stop. The arrows move and choose,
 * Home and End jump to the ends, and disabled options are skipped and never chosen.
 */
export const Segment = forwardRef(SegmentRender) as <V extends string>(
  props: SegmentProps<V> & RefAttributes<HTMLDivElement>,
) => ReactElement | null;

function SegmentRender<V extends string>(
  {
    label,
    value: givenValue,
    defaultValue,
    options,
    optionProps,
    onValueChange,
    onChange,
    full,
    className,
    ...rest
  }: SegmentProps<V>,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const group = useRef<HTMLDivElement>(null);
  const targetRef = useMergedRef(group, forwardedRef);
  const reasonBase = useId();
  const notify = deprecatedProp("Segment", "onChange", "onValueChange", onValueChange, onChange);
  const radios = options.map((option) => {
    const attrs = optionProps?.(option.value);
    const disabled =
      option.disabled || attrs?.["aria-disabled"] === true || attrs?.["aria-disabled"] === "true";
    return { ...option, attrs, disabled };
  });
  const enabled = radios.filter((o) => !o.disabled);
  const [selection, setValue] = useControllableValue<V>(
    givenValue,
    defaultValue ?? enabled[0]?.value,
    notify,
  );
  const value = selection ?? enabled[0]?.value;
  const stop = enabled.some((o) => o.value === value) ? value : enabled[0]?.value;
  const choose = (next: V) => {
    const option = radios.find((o) => o.value === next);
    if (!option || option.disabled || next === value) return;
    setValue(next);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (!enabled.length) return;
    const at = enabled.findIndex((o) => o.value === value);
    let to: number;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") to = (at + 1) % enabled.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp")
      to = (Math.max(at, 0) - 1 + enabled.length) % enabled.length;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = enabled.length - 1;
    else return;
    e.preventDefault();
    const next = enabled[to].value;
    choose(next);
    group.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(next)}"]`)?.focus();
  };
  return (
    <div
      ref={targetRef}
      className={cx("t-segment", full && "t-segment--full", className)}
      role="radiogroup"
      aria-label={label}
      {...rest}
    >
      {radios.map((o, i) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          {...o.attrs}
          className={mergeClassNames("t-segment__opt", o.attrs?.className)}
          aria-checked={o.value === value}
          aria-disabled={o.disabled || o.attrs?.["aria-disabled"]}
          aria-describedby={
            cx(o.attrs?.["aria-describedby"], o.disabled && o.reason && `${reasonBase}-${i}`) ||
            undefined
          }
          title={o.disabled ? o.reason : undefined}
          tabIndex={o.attrs?.tabIndex ?? (o.value === stop ? 0 : -1)}
          data-value={o.value}
          onClick={() => choose(o.value)}
          onKeyDown={onKeyDown}
        >
          {o.icon ? <Icon name={o.icon} size={14} /> : null}
          {o.label}
        </button>
      ))}
      {/* Outside the options, so a reason describes its option and never becomes its name. */}
      {radios.map((o, i) =>
        o.disabled && o.reason ? (
          <span key={o.value} id={`${reasonBase}-${i}`} className="t-sr-only">
            {o.reason}
          </span>
        ) : null,
      )}
    </div>
  );
}

export type TabItem<V extends string> = { value: V; label: ReactNode; count?: ReactNode };

export type TabsProps<V extends string> = DomProps & {
  label: string;
  value?: V;
  defaultValue?: V;
  onValueChange?: (value: V) => void;
  items: TabItem<V>[];
  /** @deprecated Use onValueChange. */
  onChange?: (value: V) => void;
  /** Id of the panel the tabs control (`TabPanel` with the same id). */
  panelId?: string;
  /** Prefix of the tab ids; a panel is labelled by `tabId(idPrefix, value)`. */
  idPrefix?: string;
};

/** Id of one tab of `Tabs` or `AreaBar`, for the panel's `aria-labelledby`. */
export function tabId(idPrefix: string, value: string): string {
  return `${idPrefix}-tab-${value}`;
}

/**
 * Tabs inside a page: one tab stop, the arrows move to the next tab and select it, Home and End
 * jump to the ends. A change is reported through `onValueChange`.
 */
export const Tabs = forwardRef(TabsRender) as <V extends string>(
  props: TabsProps<V> & RefAttributes<HTMLDivElement>,
) => ReactElement | null;

function TabsRender<V extends string>(
  {
    label,
    value: givenValue,
    defaultValue,
    items,
    onValueChange,
    onChange,
    panelId,
    idPrefix,
    className,
    ...rest
  }: TabsProps<V>,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const notify = deprecatedProp("Tabs", "onChange", "onValueChange", onValueChange, onChange);
  const [selection, setValue] = useControllableValue<V>(
    givenValue,
    defaultValue ?? items[0]?.value,
    notify,
  );
  const value = selection ?? items[0]?.value;
  const generated = useId();
  const prefix = idPrefix ?? generated;
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const n = items.length;
    const at = items.findIndex((t) => t.value === value);
    const to =
      e.key === "ArrowRight"
        ? (at + 1) % n
        : e.key === "ArrowLeft"
          ? (at - 1 + n) % n
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : -1;
    if (to < 0 || !n) return;
    e.preventDefault();
    const next = items[to].value;
    if (next !== value) setValue(next);
    document.getElementById(tabId(prefix, next))?.focus();
  };
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-tabs", className)}
      role="tablist"
      aria-label={label}
      {...rest}
    >
      {items.map((t) => (
        <button
          key={t.value}
          id={tabId(prefix, t.value)}
          type="button"
          role="tab"
          className="t-tab"
          aria-selected={t.value === value}
          aria-controls={panelId}
          tabIndex={t.value === value ? 0 : -1}
          onClick={() => t.value !== value && setValue(t.value)}
          onKeyDown={onKeyDown}
        >
          {t.label}
          {t.count != null ? <span className="t-chip__count"> {t.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

export type ChipProps = DomProps & {
  children: ReactNode;
  count?: ReactNode;
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  icon?: IconName;
  onClick?: () => void;
  onRemove?: () => void;
  mono?: boolean;
};

/** A chip is a button when it does something, otherwise a plain label. */
export const Chip = forwardRef(ChipRender);

function ChipRender(
  {
    children,
    count,
    pressed: givenPressed,
    defaultPressed,
    onPressedChange,
    icon,
    onClick,
    onRemove,
    mono,
    className,
    ...rest
  }: ChipProps,
  forwardedRef: Ref<HTMLSpanElement | HTMLButtonElement>,
) {
  const { t } = useText();
  const [pressed, setPressed] = useControllableValue(givenPressed, defaultPressed, onPressedChange);
  const toggle = defaultPressed !== undefined || onPressedChange !== undefined;
  const inner = (
    <>
      {icon ? <Icon name={icon} size={12} /> : null}
      <span className={mono ? "t-mono" : undefined}>{children}</span>
      {/* The space keeps name and count apart for assistive technology ("Open 4", not "Open4"). */}
      {count != null ? <span className="t-chip__count"> {count}</span> : null}
    </>
  );
  if (onRemove) {
    return (
      <span
        ref={forwardedRef as Ref<HTMLSpanElement>}
        className={mergeClassNames("t-chip", className)}
        {...rest}
      >
        {inner}
        <button
          type="button"
          className="t-btn t-btn--quiet t-btn--small t-btn--icon"
          style={{ width: 18, minHeight: 18, marginInlineEnd: -6 }}
          aria-label={t("primitives.chip.remove")}
          onClick={onRemove}
        >
          <Icon name="close" size={12} />
        </button>
      </span>
    );
  }
  if (onClick || pressed != null || toggle) {
    return (
      <button
        ref={forwardedRef as Ref<HTMLButtonElement>}
        type="button"
        className={mergeClassNames("t-chip", className)}
        aria-pressed={pressed ?? (toggle ? false : undefined)}
        onClick={
          toggle
            ? () => {
                setPressed(!pressed);
                onClick?.();
              }
            : onClick
        }
        {...rest}
      >
        {inner}
      </button>
    );
  }
  return (
    <span
      ref={forwardedRef as Ref<HTMLSpanElement>}
      className={mergeClassNames("t-chip", className)}
      {...rest}
    >
      {inner}
    </span>
  );
}

export type Tone = "neutral" | "ok" | "warn" | "plan" | "bad" | "signal";

export const Badge = forwardRef(BadgeRender);

function BadgeRender(
  {
    tone = "neutral",
    plain,
    children,
    className,
    ...rest
  }: DomProps & {
    tone?: Tone;
    plain?: boolean;
    children: ReactNode;
  },
  forwardedRef: Ref<HTMLSpanElement>,
) {
  return (
    <span
      ref={forwardedRef}
      className={cx(
        "t-badge",
        tone !== "neutral" && `t-badge--${tone}`,
        plain && "t-badge--plain",
        className,
      )}
      {...rest}
    >
      {children}
    </span>
  );
}

export const Dot = forwardRef(DotRender);

function DotRender(
  { tone = "neutral", open, className, ...rest }: DomProps & { tone?: Tone; open?: boolean },
  forwardedRef: Ref<HTMLSpanElement>,
) {
  return (
    <span
      ref={forwardedRef}
      aria-hidden="true"
      className={cx(
        "t-dot",
        open ? "t-dot--open" : tone !== "neutral" && `t-dot--${tone}`,
        className,
      )}
      {...rest}
    />
  );
}

export const Kbd = forwardRef(KbdRender);

function KbdRender(
  { children, className, ...rest }: DomProps & { children: ReactNode },
  forwardedRef: Ref<HTMLElement>,
) {
  return (
    <kbd ref={forwardedRef} className={mergeClassNames("t-kbd", className)} {...rest}>
      {children}
    </kbd>
  );
}

/** What a control inside `Field` spreads, so its hint or error is read with it. */
export type FieldAria = {
  /** The hint's or the error's id, whichever is shown. */
  "aria-describedby"?: string;
  /** Set while an error is shown. */
  "aria-invalid"?: true;
};

export type FieldProps = DomProps & {
  label: string;
  hint?: ReactNode;
  error?: ReactNode;
  /** Renders the control with the field's id; spread the second argument onto the control. */
  children: (id: string, aria: FieldAria) => ReactNode;
  /** Defaults to a generated id. */
  id?: string;
};

/**
 * A labelled form field. The children render the control with the given id; the control spreads
 * the second argument so the hint or the error is its description and an error marks it invalid.
 */
export const Field = forwardRef(FieldRender);

function FieldRender(
  { label, hint, error, children, id: given, className, ...rest }: FieldProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const auto = useId();
  const id = given ?? auto;
  const noteId = `${id}-note`;
  const note = error ? "error" : hint ? "hint" : null;
  const aria: FieldAria = {
    ...(note ? { "aria-describedby": noteId } : {}),
    ...(error ? { "aria-invalid": true as const } : {}),
  };
  return (
    <div ref={forwardedRef} className={mergeClassNames("t-field", className)} {...rest}>
      <label id={`${id}-label`} className="t-field__label" htmlFor={id}>
        {label}
      </label>
      {children(id, aria)}
      {note === "error" ? (
        <span id={noteId} className="t-field__error">
          {error}
        </span>
      ) : null}
      {note === "hint" ? (
        <span id={noteId} className="t-field__hint">
          {hint}
        </span>
      ) : null}
    </div>
  );
}

export type SearchFieldProps = DomProps & {
  label: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  variant?: "default" | "hero";
  /** @deprecated Use variant="hero". */
  hero?: boolean;
  trailing?: ReactNode;
  /** @deprecated Use onValueChange. */
  onChange?: (value: string) => void;
};

export const SearchField = forwardRef(SearchFieldRender);

function SearchFieldRender(
  {
    label,
    value,
    defaultValue,
    placeholder,
    disabled,
    variant,
    hero,
    trailing,
    onValueChange,
    onChange,
    ...rest
  }: SearchFieldProps,
  forwardedRef: Ref<HTMLInputElement>,
) {
  const notify = deprecatedProp(
    "SearchField",
    "onChange",
    "onValueChange",
    onValueChange,
    onChange,
  );
  const large =
    deprecatedProp(
      "SearchField",
      "hero",
      "variant",
      variant,
      hero == null ? undefined : hero ? "hero" : "default",
    ) === "hero";
  return (
    <label className={cx("t-search", large && "t-search--hero")}>
      <Icon name="search" size={large ? 24 : 16} />
      <input
        ref={forwardedRef}
        type="search"
        aria-label={label}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(e) => notify?.(e.target.value)}
        {...rest}
      />
      {trailing}
    </label>
  );
}
