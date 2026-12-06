/**
 * The `tMode` toolbar global: one value for the manager, the canvas and the docs.
 * `system` follows the operating system; `all` shows a story in both modes side by side,
 * while the manager and the docs follow the operating system.
 */
export const modeItems = [
  { value: "system", title: "System", icon: "mirror" },
  { value: "dark", title: "Dark", icon: "moon" },
  { value: "light", title: "Light", icon: "sun" },
  { value: "all", title: "Side by side", icon: "sidebyside" },
] as const;

export type Mode = (typeof modeItems)[number]["value"];
export type ResolvedMode = "dark" | "light";

/** The mode a surface shows for a global value, given whether the system prefers dark. */
export function resolveMode(mode: unknown, systemPrefersDark: boolean): ResolvedMode {
  if (mode === "dark" || mode === "light") return mode;
  return systemPrefersDark ? "dark" : "light";
}

/** The lifecycle tags a story or docs entry may carry; each shows as a badge. */
export const statusTags = ["stable", "beta", "new", "deprecated"] as const;
