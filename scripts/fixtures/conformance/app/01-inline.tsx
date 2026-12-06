import { Button as Current } from "@facet-tools/ui";
import { Button as Classic } from "@facet-tools/ui/primitives";

const oldProp = { busy: true };
const styles = {
  color: "var(--t-fg-default)",
  margin: 12,
  zIndex: -2,
} satisfies React.CSSProperties;

export const page = <Current {...oldProp} style={styles} />;
export const classic = <Classic />;
export const direct = "var(--t-ink, var(--t-ref-color-slate-16))";
export const read = (node: HTMLElement) => getComputedStyle(node).getPropertyValue("--text-label");
export const canvasColour = "#abc";
export const themedNames = { "--text-body": "--app-body" };
