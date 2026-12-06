import { useCallback, useEffect, useRef, type KeyboardEvent, type RefObject } from "react";
import { focusableIn } from "../../facet/primitives/overlayHost";

/**
 * The focus handling a modal panel needs: it takes the focus when it opens, Tab and Shift+Tab
 * stay inside it, and when it closes the focus goes back to the control that held it before.
 * Without the return the focus falls to the page and a keyboard user starts over from the top.
 */
export function useDialogFocus(open: boolean, panelRef: RefObject<HTMLElement | null>) {
  const opener = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    opener.current = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    panel?.focus();
    return () => {
      const back = opener.current;
      opener.current = null;
      if (back && back !== document.body && back.isConnected) back.focus();
    };
  }, [open, panelRef]);

  /** Keeps Tab inside the panel; returns whether the key was handled. */
  return useCallback(
    (event: KeyboardEvent<HTMLElement>): boolean => {
      const panel = panelRef.current;
      if (event.key !== "Tab" || !panel) return false;
      const items = focusableIn(panel);
      if (items.length === 0) {
        event.preventDefault();
        return true;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === panel)) {
        event.preventDefault();
        last.focus();
        return true;
      }
      if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
        return true;
      }
      return false;
    },
    [panelRef],
  );
}
