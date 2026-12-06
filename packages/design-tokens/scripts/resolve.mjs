import { readFileSync } from "node:fs";

export function readJSON(url) {
  return JSON.parse(readFileSync(url, "utf8"));
}

function pointer(document, reference) {
  if (!reference.startsWith("#/")) throw new Error(`Unsupported JSON Pointer "${reference}".`);
  return decodeURIComponent(reference.slice(2))
    .split("/")
    .reduce((node, segment) => {
      const key = segment.replaceAll("~1", "/").replaceAll("~0", "~");
      return node && Object.hasOwn(node, key) ? node[key] : undefined;
    }, document);
}

export function readSets(url) {
  const document = readJSON(url);
  if (document.version !== "2025.10") throw new Error("Expected a DTCG 2025.10 resolver document.");
  const entries = document.resolutionOrder.map(({ $ref }) => {
    const entry = pointer(document, $ref);
    if (!entry) throw new Error(`Missing resolver entry "${$ref}".`);
    return [$ref.split("/").at(-1), entry];
  });
  const sources = (items) =>
    items.map((item) => (item.$ref ? readJSON(new URL(item.$ref, url)) : item));

  return {
    contexts: (name) => Object.keys(document.modifiers[name].contexts),
    sources: (selection) =>
      entries.flatMap(([name, entry]) => {
        if (entry.sources) return sources(entry.sources);
        const context = selection[name] ?? entry.default;
        if (!Object.hasOwn(entry.contexts, context)) {
          throw new Error(`Unknown context "${context}" for "${name}".`);
        }
        return sources(entry.contexts[context]);
      }),
    contextSources: (name, context) => sources(document.modifiers[name].contexts[context]),
    setSources: (name) => sources(document.sets[name].sources),
  };
}

export function flatten(sources) {
  const tokens = new Map();
  function walk(group, parents, type) {
    for (const [name, entry] of Object.entries(group)) {
      if (name.startsWith("$") && name !== "$root") continue;
      const path = name === "$root" ? parents : [...parents, name];
      const entryType = entry.$type ?? type;
      if (Object.hasOwn(entry, "$value") || Object.hasOwn(entry, "$ref")) {
        const key = path.join(".");
        if (!entry.$description) throw new Error(`Missing description for token "${key}".`);
        tokens.set(key, { ...entry, ...(entryType && { $type: entryType }) });
      } else {
        walk(entry, path, entryType);
      }
    }
  }
  for (const source of sources) walk(source, [], source.$type);
  return tokens;
}

const braceReference = /^\{([^{}]+)\}$/;
export function referencePath(value) {
  return typeof value === "string" ? value.match(braceReference)?.[1] : undefined;
}

const record = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const inUnitInterval = (value) => Number.isFinite(value) && value >= 0 && value <= 1;
const measurement = (value, units) =>
  record(value) && Number.isFinite(value.value) && units.includes(value.unit);
const dimension = (value) => measurement(value, ["px", "rem", "em"]);
const tuple = (value, size) =>
  Array.isArray(value) && value.length === size && value.every(Number.isFinite);
const color = (value) =>
  record(value) &&
  value.colorSpace === "oklch" &&
  Array.isArray(value.components) &&
  value.components.length === 3 &&
  value.components.every((component) => component === "none" || Number.isFinite(component)) &&
  typeof value.hex === "string" &&
  /^#[\da-f]{6}$/i.test(value.hex) &&
  (!Object.hasOwn(value, "alpha") || inUnitInterval(value.alpha));
const shadow = (value) =>
  record(value) &&
  dimension(value.offsetX) &&
  dimension(value.offsetY) &&
  dimension(value.blur) &&
  value.blur.value >= 0 &&
  dimension(value.spread) &&
  color(value.color) &&
  (!Object.hasOwn(value, "inset") || typeof value.inset === "boolean");

const validators = new Map([
  ["dimension", dimension],
  ["duration", (value) => measurement(value, ["ms", "s"]) && value.value >= 0],
  ["number", Number.isFinite],
  ["color", color],
  [
    "fontFamily",
    (value) => {
      const families = Array.isArray(value) ? value : [value];
      return (
        families.length > 0 && families.every((name) => typeof name === "string" && name.trim())
      );
    },
  ],
  ["fontWeight", (value) => Number.isFinite(value) && value >= 1 && value <= 1000],
  [
    "cubicBezier",
    (value) => tuple(value, 4) && inUnitInterval(value[0]) && inUnitInterval(value[2]),
  ],
  [
    "shadow",
    (value) => (Array.isArray(value) ? value.length > 0 && value.every(shadow) : shadow(value)),
  ],
]);

export function resolve(tokens) {
  const resolved = new Map();
  function reference(path, chain) {
    if (!tokens.has(path)) {
      throw new Error(`Missing token reference "${path}" from "${chain.at(-1)}".`);
    }
    return token(path, chain);
  }
  function fromPointer(value, chain) {
    const [, path, property] = value.match(/^#\/(.*?)(\/\$value(?:\/.*)?)?$/) ?? [];
    if (!path) throw new Error(`Unsupported JSON Pointer "${value}" in "${chain.at(-1)}".`);
    const target = reference(path.replaceAll("/", ".").replace(/\.\$root$/, ""), chain);
    if (!property) return target;
    const result = pointer(target, `#${property}`);
    if (result === undefined)
      throw new Error(`Missing JSON Pointer "${value}" in "${chain.at(-1)}".`);
    return { $value: result };
  }
  function expand(value, chain) {
    const path = referencePath(value);
    if (path) return reference(path, chain).$value;
    if (Array.isArray(value)) return value.map((entry) => expand(entry, chain));
    if (value && typeof value === "object") {
      if (value.$ref) return fromPointer(value.$ref, chain).$value;
      return Object.fromEntries(
        Object.entries(value).map(([key, entry]) => [key, expand(entry, chain)]),
      );
    }
    return value;
  }
  function token(path, chain = []) {
    if (resolved.has(path)) return resolved.get(path);
    if (chain.includes(path))
      throw new Error(`Circular token reference: ${[...chain, path].join(" → ")}.`);
    const ancestry = [...chain, path];
    const { $ref, $value, $type, ...metadata } = tokens.get(path);
    const target = $ref ? fromPointer($ref, ancestry) : undefined;
    const type = $type ?? target?.$type;
    if (!type) throw new Error(`Missing type for token "${path}".`);
    const entry = {
      $type: type,
      $value: target ? target.$value : expand($value, ancestry),
      ...metadata,
    };
    const validate = validators.get(type);
    if (!validate) throw new Error(`Unsupported token type "${type}" in "${path}".`);
    if (!validate(entry.$value)) throw new Error(`Invalid ${type} value for token "${path}".`);
    resolved.set(path, entry);
    return entry;
  }
  return new Map([...tokens.keys()].sort().map((path) => [path, token(path)]));
}
