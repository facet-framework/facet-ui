// @facet: design-system/conformance/lint-design-usage
// @facet-role: primary

import colorNames from "color-name";
import stylelint from "stylelint";
import valueParser from "postcss-value-parser";
import {
  isDeprecatedToken,
  readInternalTokens,
  readMigration,
  readPublicTokens,
  tokenNames,
  walkValues,
} from "./token-usage.mjs";

const { report, ruleMessages, validateOptions } = stylelint.utils;

function plugin(name, description, inspect, secondary) {
  const ruleName = `facet/${name}`;
  const messages = ruleMessages(ruleName, {
    rejected: (value) => `${description}: "${value}"`,
  });
  const rule = (enabled, options) => (root, result) => {
    if (
      !validateOptions(
        result,
        ruleName,
        { actual: enabled, possible: [true] },
        ...(secondary ? [{ actual: options, possible: secondary, optional: true }] : []),
      )
    )
      return;
    inspect(
      root,
      (node, word, index, custom) => {
        const location = index === undefined ? { word } : { index, endIndex: index + word.length };
        const message = custom ? `${custom} (${ruleName})` : messages.rejected(word);
        report({ ruleName, result, node, ...location, message });
      },
      options,
    );
  };
  rule.ruleName = ruleName;
  rule.messages = messages;
  return stylelint.createPlugin(ruleName, rule);
}

const number = /^[+-]?(?:\d*\.\d+|\d+)(?:e[+-]?\d+)?/i;
function dimension(value) {
  const match = number.exec(value);
  if (!match) return {};
  return { amount: Number(match[0]), unit: value.slice(match[0].length).toLowerCase() };
}

const colorFunctions = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|device-cmyk)$/i;
const colorProperties =
  /(?:color$|^(?:background|border(?:-[a-z]+)*|outline|fill|stroke|box-shadow|text-shadow|filter|backdrop-filter|text-decoration|text-emphasis|column-rule|stop-color|flood-color|lighting-color|mask(?:-image)?|list-style(?:-image)?|accent-color|caret)(?:$|-image$))/;

const pxProperties =
  /^(?:font(?:-size)?|(?:margin|padding)(?:-[a-z]+)*|(?:grid-)?(?:(?:row|column)-)?gap|border-(?:[a-z]+-)*radius)$/;

const physicalSides =
  /^(?:left|right|(?:margin|padding|scroll-margin|scroll-padding|border)-(?:left|right)(?:-.*)?|border-(?:top|bottom)-(?:left|right)-radius)$/i;
const directionalValues = /^(?:text-align(?:-last)?|float|clear)$/;

// The closest public name by edit distance, for a misspelt token.
function closest(name, candidates) {
  let best;
  let bestDistance = Infinity;
  for (const candidate of candidates) {
    const row = Array.from({ length: candidate.length + 1 }, (_, i) => i);
    for (let i = 1; i <= name.length; i++) {
      let previous = row[0];
      row[0] = i;
      for (let j = 1; j <= candidate.length; j++) {
        const current = row[j];
        row[j] = Math.min(
          row[j] + 1,
          row[j - 1] + 1,
          previous + (name[i - 1] === candidate[j - 1] ? 0 : 1),
        );
        previous = current;
      }
    }
    if (row[candidate.length] < bestDistance) {
      bestDistance = row[candidate.length];
      best = candidate;
    }
  }
  return bestDistance <= Math.max(3, Math.floor(name.length / 4)) ? best : undefined;
}

// A token on a scale: a space step, a text size or a radius. Arithmetic on them leaves the scale.
const scaleToken = /^--t-(?:space-|text-[a-z]+-size$|radius-)/;
const operators = new Set(["+", "-", "*", "/"]);

function offScaleCalc(node) {
  const scaleVars = [];
  const terms = [];
  const ops = [];
  for (const part of node.nodes) {
    if (part.type === "space" || part.type === "comment") continue;
    if (part.type === "word" && operators.has(part.value)) ops.push(part.value);
    else if (
      part.type === "function" &&
      part.value.toLowerCase() === "var" &&
      scaleToken.test(part.nodes[0]?.value ?? "")
    )
      scaleVars.push(part);
    else terms.push(part);
  }
  if (!scaleVars.length) return false;
  // A negation keeps the step: calc(-1 * var(--t-space-md)).
  if (
    scaleVars.length === 1 &&
    terms.length === 1 &&
    ops.length === 1 &&
    ops[0] === "*" &&
    terms[0].type === "word" &&
    Number(terms[0].value) === -1
  )
    return false;
  // A share of the container is not a length on the scale: calc(100% - var(--t-space-md)).
  if (
    scaleVars.length === 1 &&
    terms.length &&
    ops.every((op) => op === "+" || op === "-") &&
    terms.every((term) => term.type === "word" && /^[\d.]+%$/.test(term.value))
  )
    return false;
  return true;
}

const plugins = [
  plugin("no-physical-direction", "Use a logical CSS side", (root, warn) => {
    root.walkDecls(physicalSides, (decl) => warn(decl, decl.prop));
    walkValues(root, (decl, part, prop, index) => {
      if (
        directionalValues.test(prop) &&
        part.type === "word" &&
        /^(?:left|right)$/i.test(part.value)
      ) {
        warn(decl, part.value, index);
      }
    });
  }),
  plugin("no-raw-color", "Use a colour role", (root, warn) => {
    walkValues(root, (decl, part, prop, index) => {
      const value = part.value.toLowerCase();
      if (
        (part.type === "function" && colorFunctions.test(value)) ||
        (part.type === "word" &&
          (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(value) ||
            ((colorProperties.test(prop) || prop.startsWith("--")) &&
              Object.hasOwn(colorNames, value))))
      ) {
        warn(decl, part.value, index);
      }
    });
  }),
  plugin(
    "no-raw-px",
    "Use a design token for nonzero pixel lengths",
    (root, warn, options) => {
      const ignored = options?.ignoreProperties?.map((pattern) => new RegExp(pattern)) ?? [];
      walkValues(root, (decl, part, prop, index) => {
        if (
          part.type !== "word" ||
          (!options?.allProperties && !pxProperties.test(prop)) ||
          ignored.some((pattern) => pattern.test(prop))
        )
          return;
        const { amount, unit } = dimension(part.value);
        if (unit === "px" && amount !== 0) warn(decl, part.value, index);
      });
    },
    {
      allProperties: [true, false],
      ignoreProperties: [(value) => typeof value === "string"],
    },
  ),
  plugin("no-raw-duration", "Use a motion duration role", (root, warn) => {
    walkValues(root, (decl, part, _prop, index) => {
      if (part.type !== "word") return;
      const { amount, unit } = dimension(part.value);
      if (amount !== 0 && (unit === "s" || unit === "ms")) warn(decl, part.value, index);
    });
  }),
  plugin("no-raw-z-index", "Use a layer role", (root, warn) => {
    walkValues(root, (decl, part, prop, index) => {
      if (part.type === "word" && prop === "z-index" && dimension(part.value).unit === "") {
        warn(decl, part.value, index);
      }
    });
  }),
  plugin("no-primitive-token", "Use a role or component token", (root, warn) => {
    tokenNames(root, (node, name, index) => {
      if (name.startsWith("--t-ref-")) warn(node, name, index);
    });
  }),
  plugin(
    "no-reserved-token-declaration",
    "Reserve FACET token declarations for generated CSS",
    (root, warn) => {
      root.walkDecls(/^--t-/, (decl) => warn(decl, decl.prop));
      root.walkAtRules(/^property$/i, (atRule) => {
        if (atRule.params.startsWith("--t-")) warn(atRule, atRule.params);
      });
    },
  ),
  plugin(
    "known-token",
    "Use a public token of the contract",
    (root, warn, options) => {
      const publicTokens = readPublicTokens();
      const internal = new Set(readInternalTokens());
      const migration = readMigration();
      const ignored = (options?.ignore ?? []).map((pattern) => new RegExp(`^(?:${pattern})$`));
      tokenNames(root, (node, name, index) => {
        if (!name.startsWith("--t-") || publicTokens.has(name)) return;
        // A declaration is the business of no-reserved-token-declaration.
        if (node.type === "decl" && node.prop === name) return;
        if (node.type === "atrule" && node.name.toLowerCase() === "property") return;
        if (ignored.some((pattern) => pattern.test(name))) return;
        if (name.startsWith("--t-ref-")) {
          warn(
            node,
            name,
            index,
            `"${name}" is a primitive; primitives are never emitted. Use a role.`,
          );
        } else if (isDeprecatedToken(migration, name)) {
          const entry = migration[name];
          const target = typeof entry === "string" ? entry : entry.alias;
          warn(
            node,
            name,
            index,
            target
              ? `"${name}" is deprecated; use "${target}".`
              : `"${name}" is removed: ${entry.report}`,
          );
        } else if (internal.has(name)) {
          if (options?.allowInternal) return;
          warn(
            node,
            name,
            index,
            `"${name}" is internal to @facet-tools/ui and may change in any release. Use a public role, or the component and its props.`,
          );
        } else {
          const suggestion = closest(name, publicTokens);
          warn(
            node,
            name,
            index,
            `"${name}" is not a token${suggestion ? `; did you mean "${suggestion}"?` : "."}`,
          );
        }
      });
    },
    {
      allowInternal: [true, false],
      ignore: [(value) => typeof value === "string"],
    },
  ),
  plugin(
    "no-token-arithmetic",
    "Use one step of the scale; arithmetic on space, text-size and radius tokens leaves it",
    (root, warn) => {
      root.walkDecls((decl) => {
        const raw = decl.raws.value?.raw ?? decl.value;
        valueParser(raw).walk((part) => {
          if (part.type !== "function" || part.value.toLowerCase() !== "calc") return;
          if (offScaleCalc(part)) {
            warn(
              decl,
              valueParser.stringify(part),
              decl.prop.length + decl.raws.between.length + part.sourceIndex,
            );
          }
          return false;
        });
      });
    },
  ),
  plugin(
    "no-deprecated-token",
    "Replace the deprecated token using the migration map",
    (root, warn) => {
      const migration = readMigration();
      tokenNames(root, (node, name, index) => {
        if (isDeprecatedToken(migration, name)) warn(node, name, index);
      });
    },
  ),
];

export default {
  plugins,
  rules: Object.fromEntries(plugins.map(({ ruleName }) => [ruleName, true])),
};
