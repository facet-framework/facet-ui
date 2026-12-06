import { warnDeprecated } from "../../component-state";

const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");
export { cx };

/** Warn once in development that a classic component is rendered, naming its replacement. */
export function warnClassic(name: string, replacement: string): void {
  warnDeprecated(`[${name}] is deprecated. Use ${replacement} from @facet-tools/ui instead.`);
}

/**
 * Logic wrapper of a classic component, kept for compatibility: it ignores a custom view and
 * returns the classic control, which renders its replacement from `@facet-tools/ui`.
 */
export function legacyLogic<C>(hoc: string, controlName: string, control: C) {
  return function withLogic(view?: unknown): C {
    warnDeprecated(
      view === undefined
        ? `[${hoc}] is deprecated. It returns ${controlName}.`
        : `[${hoc}] ignores the custom view; it returns ${controlName}.`,
    );
    return control;
  };
}

/** A classic meaning colour expressed as a tone of `@facet-tools/ui`. */
export function intentTone(
  meaning: "neutral" | "signal" | "ok" | "plan" | "due",
): "neutral" | "signal" | "ok" | "plan" | "bad" {
  return meaning === "due" ? "bad" : meaning;
}
