import { deprecatedProp, useControllableValue } from "../../component-state";
import {
  forwardRef,
  type Ref,
  type ReactElement,
  type RefAttributes,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { type DomProps, mergeClassNames } from "../../component-dom";

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

const FOCUSABLE = "button:not([disabled]), [href], input, select, [tabindex]:not([tabindex='-1'])";

/** Moves focus between the controls of a group with the arrow keys, Home and End. */
export function rovingKey(
  e: KeyboardEvent<HTMLElement>,
  orientation: "horizontal" | "vertical",
): void {
  // A nested group (swatches inside a toolbar) has already moved the focus.
  if (e.defaultPrevented) return;
  const prev = orientation === "horizontal" ? "ArrowLeft" : "ArrowUp";
  const next = orientation === "horizontal" ? "ArrowRight" : "ArrowDown";
  if (![prev, next, "Home", "End"].includes(e.key)) return;
  const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE));
  if (!items.length) return;
  const at = items.indexOf(document.activeElement as HTMLElement);
  let to = at;
  if (e.key === "Home") to = 0;
  else if (e.key === "End") to = items.length - 1;
  else if (e.key === next) to = (at + 1) % items.length;
  else to = (at - 1 + items.length) % items.length;
  e.preventDefault();
  items[to].focus();
}

export type ToolbarProps = DomProps & {
  label: string;
  children: ReactNode;
  orientation?: "horizontal" | "vertical";
  /** Raised above the page, for tools that hover over a canvas or an editor. */
  floating?: boolean;
  className?: string;
  /** For placing a floating toolbar, e.g. above a selection. */
  style?: CSSProperties;
};

/** A group of tools; the arrow keys move between them. */
export const Toolbar = forwardRef(ToolbarRender);

function ToolbarRender(
  {
    label,
    children,
    orientation = "horizontal",
    floating,
    className,
    style,
    ...rest
  }: ToolbarProps,
  forwardedRef: Ref<HTMLDivElement>,
) {
  return (
    <div
      ref={forwardedRef}
      role="toolbar"
      aria-label={label}
      aria-orientation={orientation}
      style={style}
      className={cx(
        "t-tools",
        orientation === "vertical" && "t-tools--vertical",
        floating && "t-tools--floating t-float",
        className,
      )}
      onKeyDown={(e) => rovingKey(e, orientation)}
      {...rest}
    >
      {children}
    </div>
  );
}

/** A thin divider between groups inside a `Toolbar`. */
export const ToolbarSeparator = forwardRef(ToolbarSeparatorRender);

function ToolbarSeparatorRender(
  { className, ...rest }: DomProps,
  forwardedRef: Ref<HTMLSpanElement>,
) {
  return (
    <span
      ref={forwardedRef}
      className={mergeClassNames("t-tools__sep", className)}
      role="separator"
      {...rest}
    />
  );
}

export type Swatch<V extends string> = { value: V; label: string; color: string };

export type ColorSwatchesProps<V extends string> = DomProps & {
  label: string;
  value?: V;
  defaultValue?: V;
  onValueChange?: (value: V) => void;
  options: Swatch<V>[];
  /** @deprecated Use onValueChange. */
  onChange?: (value: V) => void;
};

/** A choice of colours, one round button per colour; the name of each is its label. */
export const ColorSwatches = forwardRef(ColorSwatchesRender) as <V extends string>(
  props: ColorSwatchesProps<V> & RefAttributes<HTMLDivElement>,
) => ReactElement | null;

function ColorSwatchesRender<V extends string>(
  {
    label,
    value: givenValue,
    defaultValue,
    options,
    onValueChange,
    onChange,
    className,
    ...rest
  }: ColorSwatchesProps<V>,
  forwardedRef: Ref<HTMLDivElement>,
) {
  const notify = deprecatedProp(
    "ColorSwatches",
    "onChange",
    "onValueChange",
    onValueChange,
    onChange,
  );
  const [selection, setValue] = useControllableValue<V>(
    givenValue,
    defaultValue ?? options[0]?.value,
    notify,
  );
  const value = selection ?? options[0]?.value;
  return (
    <div
      ref={forwardedRef}
      className={mergeClassNames("t-swatches", className)}
      role="radiogroup"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={(e) => rovingKey(e, "horizontal")}
      {...rest}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          className="t-swatch"
          aria-checked={o.value === value}
          aria-label={o.label}
          title={o.label}
          tabIndex={o.value === value ? 0 : -1}
          style={{ backgroundColor: o.color }}
          onClick={() => setValue(o.value)}
        />
      ))}
    </div>
  );
}
