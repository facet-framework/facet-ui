import { de, en, type TextKey } from ".";
import { deTerms } from "./terms";

/**
 * `deTerms` is the single source for how a UI term is translated. This checks each
 * dictionary value that equals a listed English term against the listed German term.
 */
function termRows(): ReadonlyArray<readonly [string, string]> {
  return Object.entries(deTerms);
}

describe("the term list in terms.ts", () => {
  const rows = termRows();
  const keys = Object.keys(en) as TextKey[];

  it("is read from the module", () => {
    // The instrument first: an empty list would pass every check below.
    expect(rows.length).toBeGreaterThan(20);
  });

  it("lists every term once", () => {
    const english = rows.map(([term]) => term);
    expect(new Set(english).size).toBe(english.length);
  });

  it("is matched by dictionary values, so the check below is not vacuous", () => {
    const matched = rows.filter(([term]) => keys.some((key) => en[key] === term));
    expect(matched.length).toBeGreaterThanOrEqual(10);
  });

  it("is translated the same way wherever a dictionary uses the term", () => {
    const wrong = rows.flatMap(([term, german]) =>
      keys
        .filter((key) => en[key] === term && de[key] !== german)
        .map((key) => `${key}: "${term}" is "${de[key]}", the list says "${german}"`),
    );
    expect(wrong).toEqual([]);
  });
});
