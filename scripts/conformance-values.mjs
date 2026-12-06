import colorNames from "color-name";
import { walkValue } from "../packages/stylelint-config/token-usage.mjs";

export const categories = ["colour", "size", "spacing", "radius", "shadow", "duration", "zIndex"];

const propertyCategories = {
  spacing:
    /^(?:inset|(?:scroll-)?(?:margin|padding))(?:-|$)|^(?:top|right|bottom|left|(?:grid-)?(?:(?:row|column)-)?gap)$/,
  radius: /^border-(?:[a-z]+-)*radius$/,
  shadow: /^(?:box|text)-shadow$/,
  duration: /^(?:animation|transition)(?:-(?:delay|duration))?$/,
  zIndex: /^z-index$/,
  size: /^(?:(?:(?:min|max)-)?(?:width|height|(?:inline|block)-size)|font(?:-size)?|line-height|letter-spacing|flex(?:-basis)?|grid-(?:auto|template)-(?:rows|columns)|background-size|(?:border(?:-[a-z]+)*|outline|column-rule|stroke)-width|outline-offset|text-(?:decoration-thickness|underline-offset))$/,
  colour:
    /(?:^|-)color$|^(?:background(?:-image)?|border(?:-(?:top|right|bottom|left|block|inline|start|end))*|outline|fill|stroke|filter|backdrop-filter|text-decoration|text-emphasis|column-rule|caret|mask-image|list-style-image)$/,
};
// Viewport and container units (vh, dvh, vw, cqi, …) are proportions of the surrounding box, like
// a percentage; no role scale covers them, so they are not raw values.
const length =
  /^(?<amount>[+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)(?:px|c[hm]|mm|q|in|pt|pc|r?em|r?ex|r?ch|r?cap|r?ic|r?lh)$/i;
const time = /^(?<amount>[+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?)(?:ms|s)$/i;
const hex = /^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i;
const colourFunction = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|device-cmyk)$/i;

function roleCategory(name) {
  if (name.startsWith("--t-chart-")) return name.endsWith("-width") ? "size" : "colour";
  if (/^--t-(?:bg|fg|border|intent|series|identity|scale|data|syntax)-/.test(name)) return "colour";
  if (/^--t-(?:focus-ring|overlay-scrim)$/.test(name)) return "colour";
  if (/^--t-(?:size-|text-.*-(?:size|line|tracking)$|focus-ring-|overlay-depth-blur$)/.test(name))
    return "size";
  if (name.startsWith("--t-space-")) return "spacing";
  if (name.startsWith("--t-radius-")) return "radius";
  if (name.startsWith("--t-shadow-")) return "shadow";
  if (/^--t-motion-(?:duration-|stagger$)/.test(name)) return "duration";
  if (name.startsWith("--t-layer-")) return "zIndex";
}

function rawColour(part, value, allowNamed) {
  if (part.type === "function" && colourFunction.test(part.value)) {
    return value.slice(part.sourceIndex, part.sourceEndIndex);
  }
  if (
    part.type === "word" &&
    (hex.test(part.value) || (allowNamed && Object.hasOwn(colorNames, part.value.toLowerCase())))
  )
    return part.value;
}

function rawPart(part, value, relevant, custom, inlineNumber) {
  if (relevant.includes("shadow")) {
    if (part.type === "word" && length.test(part.value)) return ["shadow", part.value];
    const colour = rawColour(part, value, true);
    return colour && ["shadow", colour];
  }
  if (relevant.includes("colour") || custom) {
    const colour = rawColour(part, value, true);
    if (colour) return ["colour", colour];
  }
  if (part.type !== "word") return;
  const word = part.value;
  if (relevant.includes("zIndex") && /^[+-]?\d+$/.test(word)) return ["zIndex", word];
  if (relevant.includes("duration") || custom) {
    const duration = time.exec(word);
    if (duration && Number(duration.groups.amount) !== 0) return ["duration", word];
  }
  const dimension = length.exec(word);
  const numericSize = inlineNumber;
  if (
    (dimension && Number(dimension.groups.amount) !== 0) ||
    (numericSize && /^[+-]?(?:\d*\.\d+|\d+)$/.test(word) && Number(word) !== 0)
  ) {
    const category = relevant.find((kind) => ["spacing", "radius", "size"].includes(kind));
    if (category || custom) return [category ?? "size", word];
  }
}

export function inspectDeclaration(property, value, roles, file, line, inlineNumber = false) {
  const numericSize = inlineNumber && !/^(?:flex|line-height)$/.test(property);
  const custom = property.startsWith("--");
  const relevant = categories.filter((kind) => propertyCategories[kind].test(property));
  const isBorder =
    /^(?:border(?:-(?:top|right|bottom|left|block|inline|start|end))*|outline|column-rule)$/.test(
      property,
    );
  if (isBorder) relevant.push("size");
  if (relevant.length === 0 && !custom) return;

  const eligible = new Set();
  const used = new Set();
  walkValue(value, (part) => {
    if (part.type === "function" && part.value.toLowerCase() === "var") {
      const name = part.nodes.find((node) => node.type === "word")?.value;
      if (!name?.startsWith("--")) return;
      const kind = roleCategory(name);
      if (roles.has(name) && kind) {
        if (relevant.includes(kind)) {
          eligible.add(kind);
          used.add(kind);
        } else if (relevant.length) {
          eligible.add(relevant[0]);
        }
      } else if (!roles.has(name) && relevant.length) {
        // A non-role variable in a shorthand cannot identify the slot it fills.
        eligible.add(relevant.includes(kind) ? kind : relevant[0]);
      }
      return;
    }
    const raw = rawPart(part, value, relevant, custom, numericSize);
    if (raw) {
      const [category, literal] = raw;
      const rawLine = line + value.slice(0, part.sourceIndex).split(/\r\n|[\r\n]/).length - 1;
      file.findings.push({ kind: "rawValue", category, line: rawLine, property, literal });
      if (!custom) eligible.add(category);
      if (part.type === "function") return false;
    }
  });

  for (const category of eligible) {
    file.coverage.byCategory[category].eligible++;
    if (used.has(category)) file.coverage.byCategory[category].usingRole++;
  }
  if (eligible.size) {
    file.coverage.eligible++;
    if ([...eligible].every((category) => used.has(category))) file.coverage.usingRole++;
  }
}

export function inspectScriptColours(value, findings, line) {
  // Retain the audit's colour signal for strings outside recognized style declarations.
  walkValue(value, (part) => {
    const literal = rawColour(part, value, false);
    if (literal) {
      const rawLine = line + value.slice(0, part.sourceIndex).split(/\r\n|[\r\n]/).length - 1;
      findings.push({ kind: "rawValue", category: "colour", line: rawLine, literal });
      if (part.type === "function") return false;
    }
  });
}
