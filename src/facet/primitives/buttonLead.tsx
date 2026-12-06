import { Icon, type IconName } from "./Icon";

export type ButtonLeadProps = {
  icon?: IconName;
  size?: "default" | "small";
  loading?: boolean;
};

/**
 * The start of a button's content: its leading icon, or the spinner while the action runs.
 * The spinner stands before the label, so the label stays readable. It has the size of the
 * button's icon (16 px, 14 px on a small button; `.t-btn__spinner` in states.css), so it takes
 * a leading icon's box one to one and the label does not move. `Button`, `IconButton` and
 * `ConfirmButton` share it, so a busy button looks the same in all three.
 */
export function ButtonLead({ icon, size = "default", loading = false }: ButtonLeadProps) {
  if (loading) return <span className="t-btn__spinner" aria-hidden="true" />;
  return icon ? <Icon name={icon} size={size === "small" ? 14 : 16} /> : null;
}
