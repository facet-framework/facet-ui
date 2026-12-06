import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import { createText, ENGLISH_TEXT, type FacetLocale, type FacetText } from "./text";

export {
  createText,
  type FacetLocale,
  type FacetText,
  type PluralKey,
  type TextParams,
} from "./text";

const TextContext = createContext<FacetText>(ENGLISH_TEXT);

export type TextProviderProps = {
  /** "en" (the default) or "de"; another tag formats numbers for it and uses English text. */
  locale?: FacetLocale | (string & {});
  /** Texts that replace the built-in ones, e.g. a whole dictionary for another language. */
  dictionary?: Readonly<Record<string, string | undefined>>;
  children: ReactNode;
};

type Dictionary = TextProviderProps["dictionary"];

function sameEntries(a: Dictionary, b: Dictionary): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) => Object.hasOwn(b, key) && a[key] === b[key]);
}

/**
 * The dictionary compared by content: one written inline is a new object on every render, and
 * a new context value would render every component that reads the text again.
 */
function useStableDictionary(dictionary: Dictionary): Dictionary {
  const [held, setHeld] = useState(dictionary);
  const stable = sameEntries(held, dictionary) ? held : dictionary;
  if (stable !== held) setHeld(stable);
  return stable;
}

/** Sets the language of every FACET component below it. Without it, FACET speaks English. */
export function TextProvider({ locale = "en", dictionary, children }: TextProviderProps) {
  const stable = useStableDictionary(dictionary);
  const value = useMemo(() => createText(locale, stable), [locale, stable]);
  return <TextContext.Provider value={value}>{children}</TextContext.Provider>;
}

/** The text functions of the nearest `TextProvider`, or English without one. */
export function useText(): FacetText {
  return useContext(TextContext);
}
