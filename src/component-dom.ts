import { useMemo, type AriaAttributes, type HTMLAttributes, type Ref, type RefObject } from "react";

export type DataAttributes = {
  [key: `data-${string}`]: string | number | boolean | null | undefined;
};

export type DomProps = AriaAttributes &
  DataAttributes &
  Pick<HTMLAttributes<HTMLElement>, "className" | "id" | "role" | "tabIndex">;

export function mergeClassNames(classes: string, className: string | undefined): string {
  return className ? `${classes} ${className}` : classes;
}

function composeRefs<T>(internal: RefObject<T | null>, external: Ref<T> | undefined) {
  let cleanup: void | (() => void);
  return (node: T | null) => {
    internal.current = node;

    if (typeof external === "function") {
      if (node === null && cleanup) {
        cleanup();
        cleanup = undefined;
      } else {
        cleanup = external(node);
      }
    } else if (external) {
      external.current = node;
    }
  };
}

/** Keeps the internal ref and the consumer ref attached to the same DOM node. */
export function useMergedRef<T>(internal: RefObject<T | null>, external: Ref<T> | undefined) {
  return useMemo(() => composeRefs(internal, external), [internal, external]);
}
