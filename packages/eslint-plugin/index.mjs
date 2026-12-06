// @facet: design-system/conformance/lint-design-usage
// @facet-role: primary

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { isAbsolute, join } from "node:path";
import colorNames from "color-name";
import valueParser from "postcss-value-parser";

const packageName = "@facet-tools/ui";
const publicEntries = new Map([
  [packageName, "."],
  [`${packageName}/primitives`, "./primitives"],
  [`${packageName}/tokens`, "./tokens"],
]);
const manifests = new Map();
let warnedAboutMissingManifest = false;

function deprecations(context) {
  if (context.settings["facet/deprecations"]) return context.settings["facet/deprecations"];
  const filename = isAbsolute(context.physicalFilename)
    ? context.physicalFilename
    : join(context.cwd, "package.json");
  let path;
  try {
    path = createRequire(filename).resolve(`${packageName}/deprecations.json`);
  } catch (error) {
    if (!["ERR_PACKAGE_PATH_NOT_EXPORTED", "MODULE_NOT_FOUND"].includes(error.code)) throw error;
    if (!warnedAboutMissingManifest) {
      process.emitWarning(
        `FACET ESLint skipped deprecation checks because ${packageName}/deprecations.json is unavailable. Upgrade ${packageName} or provide settings["facet/deprecations"].`,
        { code: "FACET_DEPRECATIONS_UNAVAILABLE" },
      );
      warnedAboutMissingManifest = true;
    }
    return;
  }
  if (!manifests.has(path)) manifests.set(path, JSON.parse(readFileSync(path, "utf8")));
  return manifests.get(path);
}

function rule(description, messages, create) {
  return { meta: { type: "problem", docs: { description }, schema: [], messages }, create };
}

function binding(context, node, name) {
  for (let scope = context.sourceCode.getScope(node); scope; scope = scope.upper) {
    if (scope.set.has(name)) return scope.set.get(name).defs[0];
  }
}

function importedBinding(context, node, identifier) {
  const definition = binding(context, node, identifier);
  if (definition?.type !== "ImportBinding") return;
  const source = definition.parent.source.value;
  if (publicEntries.has(source) && definition.parent.importKind !== "type") {
    return { entry: publicEntries.get(source), specifier: definition.node };
  }
}

function jsxComponent(context, node) {
  if (node.name.type === "JSXIdentifier") {
    const imported = importedBinding(context, node, node.name.name);
    if (
      imported?.specifier.type === "ImportSpecifier" &&
      imported.specifier.importKind !== "type"
    ) {
      return {
        entry: imported.entry,
        name: imported.specifier.imported.name ?? imported.specifier.imported.value,
      };
    }
  }
  if (node.name.type === "JSXMemberExpression" && node.name.object.type === "JSXIdentifier") {
    return namespaceMember(context, node, node.name.object, node.name.property.name);
  }
}

function namespaceMember(context, node, object, property) {
  if (!["Identifier", "JSXIdentifier"].includes(object.type)) return;
  const imported = importedBinding(context, node, object.name);
  if (imported?.specifier.type === "ImportNamespaceSpecifier") {
    return { entry: imported.entry, name: property };
  }
}

function constant(context, node) {
  const definition = binding(context, node, node.name);
  if (definition?.type === "Variable" && definition.parent.kind === "const") {
    return definition.node.init;
  }
}

export function inspectExpression(context, node, inspect, visited = new Set()) {
  if (!node || visited.has(node)) return;
  visited.add(node);
  const visit = (child) => inspectExpression(context, child, inspect, visited);
  switch (node.type) {
    case "Identifier":
      visit(constant(context, node));
      break;
    case "TSAsExpression":
    case "TSSatisfiesExpression":
    case "TSNonNullExpression":
    case "TSTypeAssertion":
      visit(node.expression);
      break;
    case "ConditionalExpression":
      visit(node.consequent);
      visit(node.alternate);
      break;
    case "LogicalExpression":
      if (node.operator !== "&&") visit(node.left);
      visit(node.right);
      break;
    default:
      inspect(node);
  }
}

function inspectProperties(context, expression, inspect, visited = new Set()) {
  inspectExpression(context, expression, (node) => {
    if (node.type !== "ObjectExpression" || visited.has(node)) return;
    visited.add(node);
    for (const prop of node.properties) {
      if (prop.type === "SpreadElement") {
        inspectProperties(context, prop.argument, inspect, visited);
      } else {
        const name = prop.computed ? prop.key.value : (prop.key.name ?? prop.key.value);
        if (typeof name === "string") inspect(prop, name);
      }
    }
  });
}

const colorProperty =
  /(?:color$|^(?:background|border(?:top|right|bottom|left)?|outline|fill|stroke|boxshadow|textshadow|filter|backdropfilter|textdecoration|textemphasis|columnrule|maskimage|liststyleimage|caret)$)/i;
const colorFunction = /^(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color|device-cmyk)$/i;

function hasColor(value, name) {
  let found = false;
  valueParser(value).walk((part) => {
    const word = part.value.toLowerCase();
    if (part.type === "function" && word === "url") return false;
    if (
      (part.type === "function" && colorFunction.test(word)) ||
      (part.type === "word" &&
        (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(word) ||
          ((name.startsWith("--") || colorProperty.test(name)) && Object.hasOwn(colorNames, word))))
    ) {
      found = true;
    }
  });
  return found;
}

export function styleVisitors(context, inspectStyle, inspectAttribute) {
  const checkStyle = (value) =>
    inspectProperties(context, value, (prop, name) => inspectStyle(prop.value, name));
  return {
    JSXAttribute(node) {
      if (node.name.type !== "JSXIdentifier" || !node.value) return;
      const name = node.name.name;
      const value = node.value.expression ?? node.value;
      if (name === "style") checkStyle(value);
      else inspectAttribute(value, name);
    },
    JSXSpreadAttribute(node) {
      inspectProperties(context, node.argument, (prop, name) => {
        if (name === "style") checkStyle(prop.value);
        else inspectAttribute(prop.value, name);
      });
    },
    Property(node) {
      if ((node.computed ? node.key.value : (node.key.name ?? node.key.value)) === "style") {
        checkStyle(node.value);
      }
    },
    VariableDeclarator(node) {
      const type = node.id.typeAnnotation?.typeAnnotation;
      if (
        type?.type === "TSTypeReference" &&
        (type.typeName.name ?? type.typeName.right?.name) === "CSSProperties"
      )
        checkStyle(node.init);
    },
    "TSAsExpression, TSSatisfiesExpression"(node) {
      const type = node.typeAnnotation;
      if (
        type.type === "TSTypeReference" &&
        (type.typeName.name ?? type.typeName.right?.name) === "CSSProperties"
      )
        checkStyle(node.expression);
    },
  };
}

const noInlineColor = rule(
  "Use FACET colour roles in inline styles",
  { raw: "Use a colour role in {{property}}." },
  (context) => {
    const reported = new WeakMap();
    const check = (expression, property) => {
      inspectExpression(context, expression, (node) => {
        const values =
          node.type === "TemplateLiteral"
            ? node.quasis.map((quasi) => quasi.value.cooked)
            : [node.value];
        if (!values.some((value) => typeof value === "string" && hasColor(value, property))) return;
        if (!reported.has(node)) reported.set(node, new Set());
        if (reported.get(node).has(property)) return;
        reported.get(node).add(property);
        context.report({ node, messageId: "raw", data: { property } });
      });
    };
    return styleVisitors(
      context,
      (value, property) => {
        if (property !== "content") check(value, property);
      },
      (value, property) => {
        if (colorProperty.test(property)) check(value, property);
      },
    );
  },
);

const noDeprecatedComponent = rule(
  "Use current FACET components",
  {
    deprecated: "{{component}} is deprecated. {{replacement}}",
    reexport:
      "Re-export individual current FACET symbols instead of exporting deprecated components.",
  },
  (context) => {
    const check = (node, entry, component) => {
      if (!entry) return;
      const components = deprecations(context)?.components[entry];
      if (!components || !Object.hasOwn(components, component)) return;
      context.report({
        node,
        messageId: "deprecated",
        data: { component, replacement: components[component] },
      });
    };
    return {
      ImportSpecifier(node) {
        if (node.importKind !== "type" && node.parent.importKind !== "type") {
          check(
            node,
            publicEntries.get(node.parent.source.value),
            node.imported.name ?? node.imported.value,
          );
        }
      },
      ExportNamedDeclaration(node) {
        if (!node.source || node.exportKind === "type") return;
        for (const specifier of node.specifiers) {
          if (specifier.exportKind !== "type") {
            check(
              specifier,
              publicEntries.get(node.source.value),
              specifier.local.name ?? specifier.local.value,
            );
          }
        }
      },
      ExportAllDeclaration(node) {
        const entry = publicEntries.get(node.source.value);
        if (!entry || node.exportKind === "type") return;
        if (Object.keys(deprecations(context)?.components[entry] ?? {}).length) {
          context.report({ node, messageId: "reexport" });
        }
      },
      JSXMemberExpression(node) {
        if (node.parent.type !== "JSXOpeningElement") return;
        const member = namespaceMember(context, node, node.object, node.property.name);
        if (member) check(node, member.entry, member.name);
      },
      MemberExpression(node) {
        const name = node.computed ? node.property.value : node.property.name;
        if (typeof name !== "string") return;
        const member = namespaceMember(context, node, node.object, name);
        if (member) check(node, member.entry, member.name);
      },
    };
  },
);

const noDeprecatedProp = rule(
  "Use current FACET component props",
  { deprecated: "{{component}}.{{property}} is deprecated. Use {{replacement}}." },
  (context) => ({
    JSXOpeningElement(node) {
      const imported = jsxComponent(context, node);
      if (!imported) return;
      const { entry, name: component } = imported;
      const aliases = deprecations(context)?.props[entry]?.[component];
      if (!aliases) return;
      const check = (attribute, property) => {
        if (!Object.hasOwn(aliases, property)) return;
        context.report({
          node: attribute,
          messageId: "deprecated",
          data: { component, property, replacement: aliases[property] },
        });
      };
      for (const attr of node.attributes) {
        if (attr.type === "JSXSpreadAttribute") inspectProperties(context, attr.argument, check);
        else if (attr.name.type === "JSXIdentifier") check(attr, attr.name.name);
      }
    },
  }),
);

const plugin = {
  meta: { name: "@facet-tools/eslint-plugin" },
  rules: {
    "no-inline-color": noInlineColor,
    "no-deprecated-component": noDeprecatedComponent,
    "no-deprecated-prop": noDeprecatedProp,
  },
  configs: {},
};

plugin.configs.recommended = {
  name: "@facet-tools/eslint-plugin/recommended",
  files: ["**/*.{js,cjs,mjs,jsx,ts,cts,mts,tsx}"],
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  plugins: { facet: plugin },
  rules: Object.fromEntries(Object.keys(plugin.rules).map((name) => [`facet/${name}`, "error"])),
};

export default plugin;
