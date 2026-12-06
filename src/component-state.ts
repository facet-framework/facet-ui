import { useState } from "react";

const warned = new Set<string>();

// Bundlers replace the literal `process.env.NODE_ENV`, so it must stay written out. An ESM build
// loaded without a bundler (import maps, Deno, SSR externals) has no `process`; the reference then
// throws, which counts as production instead of taking the component down.
const isDevelopment = (): boolean => {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
};

/** Prefer the current spelling and warn once per alias in a development build. */
export function deprecatedProp<T>(
  component: string,
  previous: string,
  replacement: string,
  value: T | undefined,
  alias: T | undefined,
): T | undefined {
  if (alias !== undefined) {
    warnDeprecated(`[${component}] ${previous} is deprecated. Use ${replacement} instead.`);
  }
  return value === undefined ? alias : value;
}

/** Warn once per message in a development build; production stays silent. */
export function warnDeprecated(message: string): void {
  if (!isDevelopment() || warned.has(message)) return;
  warned.add(message);
  console.warn(message);
}

export function useControllableValue<T>(
  value: T | undefined,
  defaultValue: T,
  onValueChange: ((value: T) => void) | undefined,
): [T, (next: T) => void];
export function useControllableValue<T>(
  value: T | undefined,
  defaultValue: T | undefined,
  onValueChange: ((value: T) => void) | undefined,
): [T | undefined, (next: T) => void];
export function useControllableValue<T>(
  value: T | undefined,
  defaultValue: T | undefined,
  onValueChange: ((value: T) => void) | undefined,
): [T | undefined, (next: T) => void] {
  const [local, setLocal] = useState(() => defaultValue);
  return [
    value === undefined ? local : value,
    (next) => {
      if (value === undefined) setLocal(() => next);
      onValueChange?.(next);
    },
  ];
}

/**
 * Selection state of a chart whose items are toggle buttons: activating the selected item clears
 * the selection, and `onValueChange` receives `null`. It also serves the deprecated
 * `active`/`selected` and `onPick` props; a chart using only `onPick` reports every activation and
 * leaves the selection to the caller.
 */
export function useSelection(
  component: string,
  previous: "active" | "selected",
  value: string | null | undefined,
  defaultValue: string | null | undefined,
  legacyValue: string | null | undefined,
  onValueChange: ((key: string | null) => void) | undefined,
  legacyPick: ((key: string) => void) | undefined,
) {
  const controlled = deprecatedProp(component, previous, "value", value, legacyValue);
  const pick = deprecatedProp(component, "onPick", "onValueChange", undefined, legacyPick);
  const [local, setLocal] = useControllableValue(controlled, defaultValue ?? null, undefined);
  const localSelection = defaultValue !== undefined || onValueChange !== undefined;
  return {
    value: local,
    onPick:
      localSelection || pick
        ? (key: string) => {
            const next = localSelection && key === local ? null : key;
            if (localSelection) setLocal(next);
            if (onValueChange) onValueChange(next);
            else pick?.(key);
          }
        : undefined,
  };
}
