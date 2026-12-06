import type { ComponentType } from "react";
import { resolve } from "node:path";
import { exports as packageExports } from "../package.json";

export type ExportedComponent = {
  /** Entry and name, e.g. `./Button` or `./primitives/Button`. */
  key: string;
  name: string;
  component: ComponentType<Record<string, unknown>>;
};

function isComponent(
  name: string,
  value: unknown,
): value is ComponentType<Record<string, unknown>> {
  if (typeof value === "function") return /^[A-Z]/.test(name);
  if (typeof value !== "object" || value === null || !("$$typeof" in value)) return false;
  return [
    Symbol.for("react.forward_ref"),
    Symbol.for("react.memo"),
    Symbol.for("react.lazy"),
  ].includes(value.$$typeof as symbol);
}

/**
 * Every component the built package exports, read from the CommonJS target of each entry in
 * the package manifest. A new subpath is covered without a change here.
 */
export function exportedComponents(
  load: (file: string) => Record<string, unknown>,
): ExportedComponent[] {
  return Object.entries(packageExports).flatMap(([entry, target]) => {
    if (typeof target === "string") return [];
    const exports = load(resolve(__dirname, "..", target.require.default));
    return Object.entries(exports).flatMap(([name, component]) =>
      isComponent(name, component) ? [{ key: `${entry}/${name}`, name, component }] : [],
    );
  });
}
