import * as root from "../index";
import * as primitives from "../primitives";

export type PublicComponent = {
  /** `<entry>:<export>`, the key of its contract. */
  key: string;
  entry: "root" | "primitives";
  name: string;
  component: unknown;
};

const WRAPPERS = ["react.memo", "react.forward_ref"].map((tag) => Symbol.for(tag));

/**
 * Whether an export is a component: a capitalised name and a function, or a memo or forwardRef
 * wrapper around one. Contexts, constants and the lower-case helpers and hooks are not.
 */
export function isComponentExport(name: string, value: unknown): boolean {
  if (!/^[A-Z]/.test(name)) return false;
  if (typeof value === "function") return true;
  const tag = (value as { $$typeof?: symbol } | null)?.$$typeof;
  return typeof value === "object" && tag !== undefined && WRAPPERS.includes(tag);
}

function from(entry: PublicComponent["entry"], module: Record<string, unknown>) {
  return Object.entries(module)
    .filter(([name, value]) => isComponentExport(name, value))
    .map(([name, component]) => ({ key: `${entry}:${name}`, entry, name, component }));
}

/** Every component that the two JavaScript entries of the package export, in a stable order. */
export function publicComponents(): PublicComponent[] {
  return [...from("root", root), ...from("primitives", primitives)].sort((a, b) =>
    a.key.localeCompare(b.key),
  );
}
