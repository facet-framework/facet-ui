import { NAVIGATE_URL } from "storybook/internal/core-events";
import { addons } from "storybook/preview-api";

/** Opens a Storybook entry, e.g. `?path=/docs/patterns-form--docs`, in the manager. */
export function navigate(url: string) {
  addons.getChannel().emit(NAVIGATE_URL, url);
}

/** Whether a link points into this Storybook rather than to another page. */
export const isStorybookPath = (href: string | undefined): href is string =>
  href?.startsWith("?path=") ?? false;
