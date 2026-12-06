// @facet: interaction/actions/button
// @facet-role: primary
import { forwardRef, type CSSProperties, type ReactNode } from "react";
import type { DomProps } from "../../../component-dom";
import { Button as CurrentButton } from "../../../facet/primitives/controls";
import { legacyLogic, warnClassic } from "../legacy";

/** `signal` leads on, `quiet` accompanies, `ghost` is pure type. */
export type ButtonVariant = "signal" | "quiet" | "ghost";

export type WithButtonProps = DomProps & {
  children: ReactNode;
  variant?: ButtonVariant;
  /** Full width in narrow columns. */
  block?: boolean;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
  title?: string;
  "aria-pressed"?: boolean;
  "aria-expanded"?: boolean;
  "data-testid"?: string;
  style?: CSSProperties;
};

/** @deprecated Use `WithButtonProps`. */
export type ButtonProps = WithButtonProps;

const VARIANT = { signal: "primary", quiet: "default", ghost: "quiet" } as const;

/**
 * Button drawn by the current `Button`: `signal` is `primary`, `quiet` is `default` and `ghost`
 * is `quiet`.
 *
 * @deprecated Use `Button` from `@facet-tools/ui`.
 */
export const ButtonControl = forwardRef<HTMLButtonElement, WithButtonProps>(function ButtonControl(
  { variant = "quiet", onClick, ...rest },
  ref,
) {
  warnClassic("ButtonControl", "Button");
  return (
    <CurrentButton
      ref={ref}
      variant={VARIANT[variant]}
      onClick={onClick ? () => onClick() : undefined}
      {...rest}
    />
  );
});

/** @deprecated Use `Button` from `@facet-tools/ui`. */
export const Button = ButtonControl;

/** @deprecated Use `Button` from `@facet-tools/ui`. */
export const withButtonLogic = legacyLogic("withButtonLogic", "ButtonControl", ButtonControl);
