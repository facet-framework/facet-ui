import type { DoDontRule } from "./DoDont";

/**
 * The guidance of a component page, set as `parameters.facet` in the component's story file.
 * The template renders it between the example and the props.
 */
export type Guidance = {
  /** When the component is the right choice, one case per line. */
  use: string[];
  /** When another component or a native element is the better choice, and which. */
  avoid: string[];
  /** The rules of the component, each shown with a live do and don't. */
  rules?: DoDontRule[];
  /** Components to read next, by export name. */
  related?: string[];
};
