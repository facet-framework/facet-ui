/**
 * German translation of each shared UI term. The keys are the English terms listed in
 * docs/design-system/writing.md, section 8. `terms.spec.ts` checks that every dictionary
 * value equal to an English term here is translated the same way.
 */
// A plain object literal, not `as const`: the language guard exempts only the string values of
// a catalogue whose initializer is the object literal itself.
export const deTerms: Readonly<Record<string, string>> = {
  Remove: "Entfernen",
  Close: "Schließen",
  Reset: "Zurücksetzen",
  "Reset filters": "Filter zurücksetzen",
  "Try again": "Erneut versuchen",
  Reconnect: "Neu verbinden",
  Undo: "Rückgängig",
  Undone: "Zurückgenommen",
  Done: "Erledigt",
  "Cannot be undone": "Nicht umkehrbar",
  Loading: "Wird geladen",
  "not measured": "nicht gemessen",
  "No permission": "Keine Berechtigung",
  Disconnected: "Getrennt",
  Menu: "Menü",
  Navigation: "Navigation",
  History: "Verlauf",
  Back: "Zurück",
  Forward: "Vorwärts",
  More: "Mehr",
  Less: "Weniger",
  "Previous page": "Vorige Seite",
  "Next page": "Nächste Seite",
  "No match": "Kein Treffer",
  Overview: "Lage",
  Drift: "Versatz",
  Scenario: "Szenario",
  Scenarios: "Szenarien",
  Feature: "Merkmal",
  Features: "Merkmale",
  Area: "Bereich",
  Anchor: "Anker",
  Decisions: "Entscheidungen",
  Glossary: "Glossar",
  Settings: "Einstellungen",
  Record: "Record",
};
