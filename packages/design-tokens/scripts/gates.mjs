// The build gates of the public token contract. Each throws with a message that names what to
// change; the build runs all of them before it writes a file.

/** The most public names the contract may hold. A new name needs an RFC and an owner decision. */
export const BUDGET = 100;

/**
 * The scales every public role lies on, in every palette and mode. A length is compared in
 * pixels (a rem is 16 px); a duration in milliseconds, where 0 stands for motion that is off.
 */
export const SCALES = {
  space: [2, 4, 8, 12, 16, 24, 32, 48],
  text: [12, 14, 16, 20, 28, 40, 64],
  radius: [6, 12, 18, 9999],
  duration: [0, 120, 240, 360],
};

const scaleOf = (name) =>
  /^--t-space-/.test(name)
    ? "space"
    : /^--t-text-[a-z]+-size$/.test(name)
      ? "text"
      : /^--t-radius-/.test(name)
        ? "radius"
        : /^--t-motion-duration-/.test(name)
          ? "duration"
          : undefined;

/** The group a public role belongs to in the documentation and in `public-tokens.json`. */
export function publicGroup(path) {
  const [category, name = ""] = path.split(".");
  if (category === "intent") return name.startsWith("signal") ? "accent" : "intent";
  return (
    {
      bg: "surface",
      fg: "text",
      border: "line",
      size: "line",
      series: "data",
      focus: "focus",
      space: "space",
      text: "typography",
      font: "typography",
      radius: "radius",
      motion: "motion",
      shadow: "elevation",
      overlay: "elevation",
      layer: "elevation",
      layout: "layout",
    }[category] ?? category
  );
}

export function checkBudget(names, budget = BUDGET) {
  if (names.length > budget) {
    throw new Error(
      `The public token list has ${names.length} names, above its budget of ${budget}. Make a role internal or merge it into an existing role.`,
    );
  }
}

export function checkSnapshot(names, snapshot) {
  const expected = new Set(snapshot.tokens);
  const actual = new Set(names);
  const added = names.filter((name) => !expected.has(name));
  const removed = snapshot.tokens.filter((name) => !actual.has(name));
  if (added.length || removed.length) {
    throw new Error(
      `The public token list differs from public-tokens.snapshot.json (added: ${added.join(", ") || "none"}; removed: ${removed.join(", ") || "none"}). A change to the public list needs an accepted RFC; update the snapshot in the same change.`,
    );
  }
}

function measured(value) {
  const match = /^(-?[\d.]+)(px|rem|ms|s)$/.exec(value);
  if (!match) return undefined;
  const amount = Number(match[1]);
  return { px: amount, rem: amount * 16, ms: amount, s: amount * 1000 }[match[2]];
}

/** `sets` is a list of `[set, { name: cssValue }]`; a value that refers to a role is skipped. */
export function checkOnScale(sets) {
  const failures = [];
  for (const [set, values] of sets) {
    for (const [name, value] of Object.entries(values)) {
      const scale = scaleOf(name);
      if (!scale || value.startsWith("var(")) continue;
      const amount = measured(value);
      if (amount === undefined || !SCALES[scale].includes(Math.round(amount * 1000) / 1000)) {
        failures.push(
          `${name} is ${value} in ${set}, off the ${scale} scale (${SCALES[scale].join(", ")})`,
        );
      }
    }
  }
  if (failures.length) {
    throw new Error(
      `${failures.length} public role value(s) off their scale:\n  ${failures.join("\n  ")}`,
    );
  }
}

const referencesIn = (source) =>
  [...JSON.stringify(source).matchAll(/\{(ref\.[^{}]+)\}|"#\/(ref\/[^"]+?)\/\$value[^"]*"/g)].map(
    ([, brace, pointer]) => brace ?? pointer.replaceAll("/", "."),
  );

/** Every primitive is referenced by a role, an internal token or a constant. */
export function checkUnusedPrimitives(primitives, sources) {
  const referenced = new Set(sources.flatMap(referencesIn));
  const unused = primitives.filter((path) => !referenced.has(path));
  if (unused.length) {
    throw new Error(
      `${unused.length} primitive(s) that no token refers to; remove them from primitives.tokens.json: ${unused.join(", ")}.`,
    );
  }
}
