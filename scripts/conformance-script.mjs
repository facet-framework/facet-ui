import facet, { inspectExpression, styleVisitors } from "../packages/eslint-plugin/index.mjs";
import { Linter } from "eslint";
import tseslint from "typescript-eslint";
import { isDeprecatedToken, walkValue } from "../packages/stylelint-config/token-usage.mjs";
import { inspectDeclaration, inspectScriptColours } from "./conformance-values.mjs";

export const scriptExtensions = new Set([
  ".js",
  ".cjs",
  ".mjs",
  ".jsx",
  ".ts",
  ".cts",
  ".mts",
  ".tsx",
]);

const customName = /^--[\w-]+$/;
const cssProperty = (name) =>
  name.startsWith("--")
    ? name
    : name.replace(/^ms(?=[A-Z])/, "-ms").replace(/[A-Z]/g, (letter) => "-" + letter.toLowerCase());

function memberName(node) {
  if (node?.type === "MemberExpression") {
    return node.computed ? node.property.value : node.property.name;
  }
}

function styleCollector(context, file, { roles, migration }, own, token) {
  const seen = new WeakMap();
  const fragments = [];
  const inspect = (value, property) => {
    property = cssProperty(property);
    if (property.startsWith("--")) own.add(property);
    if (property === "content") return;
    inspectExpression(context, value, (node) => {
      if (!seen.has(node)) seen.set(node, new Set());
      if (seen.get(node).has(property)) return;
      seen.get(node).add(property);
      let literal = node.value;
      if (node.type === "TemplateLiteral" && node.expressions.length === 0) {
        literal = node.quasis[0].value.cooked;
      } else if (
        node.type === "UnaryExpression" &&
        ["+", "-"].includes(node.operator) &&
        typeof node.argument.value === "number"
      ) {
        literal = Number(node.operator + node.argument.value);
      }
      if (typeof literal === "string" || typeof literal === "number") {
        inspectDeclaration(
          property,
          String(literal),
          roles,
          file,
          node.loc.start.line,
          typeof literal === "number",
        );
      }
    });
  };
  const collect = (node, text) => {
    if (typeof text === "string") fragments.push({ node, text });
  };
  const visitors = styleVisitors(context, inspect, (node, name) => {
    if (/^(?:color|fill|stroke|stopColor|floodColor|lightingColor)$/.test(name))
      inspect(node, name);
  });
  return {
    ...visitors,
    Property(node) {
      visitors.Property(node);
      const name = node.key.value;
      const target = node.value.value;
      if (
        typeof name === "string" &&
        !name.startsWith("--t-") &&
        isDeprecatedToken(migration, name) &&
        customName.test(target) &&
        !target.startsWith("--t-") &&
        !Object.hasOwn(migration, target)
      ) {
        own.add(name);
      }
    },
    AssignmentExpression(node) {
      if (memberName(node.left.object) !== "style") return;
      const property = memberName(node.left);
      if (typeof property === "string") inspect(node.right, property);
    },
    CallExpression(node) {
      const [first, second] = node.arguments;
      const method = memberName(node.callee);
      if (
        method === "setProperty" &&
        memberName(node.callee.object) === "style" &&
        customName.test(first?.value)
      ) {
        inspect(second, first.value);
      }
      if (method === "registerProperty" && node.callee.object.name === "CSS") {
        const name = first?.properties?.find(
          (property) => property.key?.name === "name" || property.key?.value === "name",
        )?.value?.value;
        if (customName.test(name)) own.add(name);
      }
    },
    Literal(node) {
      collect(node, node.value);
    },
    TemplateElement(node) {
      collect(node, node.value.cooked);
    },
    "Program:exit"() {
      for (const { node, text } of fragments) {
        const line = node.loc.start.line;
        const parent = node.parent?.type === "TemplateLiteral" ? node.parent : node;
        if (!seen.has(parent) && /#|\(/.test(text)) {
          inspectScriptColours(text, file.findings, line);
        }
        if (customName.test(text) && !parent.expressions?.length) {
          token(text, line);
        } else if (/var\(/i.test(text)) {
          walkValue(text, (part) => {
            if (part.type !== "function" || part.value.toLowerCase() !== "var") return;
            const name = part.nodes.find((child) => child.type === "word")?.value;
            if (!customName.test(name) || (part.unclosed && part.nodes.length === 1)) return;
            const tokenLine =
              line + text.slice(0, part.sourceIndex).split(/\r\n|[\r\n]/).length - 1;
            token(name, tokenLine);
          });
        }
      }
    },
  };
}

const deprecationRules = {
  "facet/no-deprecated-component": "deprecatedComponent",
  "facet/no-deprecated-prop": "deprecatedProp",
};

export function createScriptScanner({ roles, deprecations, migration }) {
  const linter = new Linter();
  return (source, file, own, token) => {
    const collect = {
      rules: {
        styles: {
          create: (context) => styleCollector(context, file, { roles, migration }, own, token),
        },
      },
    };
    const messages = linter.verify(
      source,
      {
        files: ["**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}"],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: { ecmaFeatures: { jsx: true } },
        },
        linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: "off" },
        plugins: { facet, collect },
        settings: { "facet/deprecations": deprecations },
        rules: {
          "facet/no-deprecated-component": "error",
          "facet/no-deprecated-prop": "error",
          "collect/styles": "error",
        },
      },
      { filename: file.path, allowInlineConfig: false },
    );
    for (const { ruleId, line, column, message, fatal } of messages) {
      if (fatal) file.diagnostics.push({ line, message });
      if (deprecationRules[ruleId]) {
        file.findings.push({ kind: deprecationRules[ruleId], line, column, message });
      }
    }
  };
}
