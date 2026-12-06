// WCAG 2.x contrast of the declared colour pairs, measured on the values the build emits.

import { paintedValue } from "./colour.mjs";

const HEX = /^#([\da-f]{6})([\da-f]{2})?$/i;

// An emitted `oklch()` is measured as the 8-bit pixel the browser paints for it.
function parse(value, name) {
  const match = HEX.exec(paintedValue(value) ?? "");
  if (!match) throw new Error(`Contrast: "${name}" has no colour value ("${value}").`);
  const channels = match[1].match(/../g).map((channel) => Number.parseInt(channel, 16) / 255);
  const alpha = match[2] === undefined ? 1 : Number.parseInt(match[2], 16) / 255;
  return { channels, alpha };
}

const hex = (channels) =>
  `#${channels
    .map((channel) =>
      Math.round(Math.min(1, Math.max(0, channel)) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

// Browsers composite in gamma-encoded sRGB, and a painted pixel holds 8 bits per channel,
// so each layer is rounded the way it is painted before the next one is laid over it.
export function composite(foreground, background, name = "colour") {
  const top = parse(foreground, name);
  const bottom = parse(background, name);
  if (bottom.alpha !== 1) throw new Error(`Contrast: background of "${name}" is translucent.`);
  return hex(top.channels.map((c, i) => top.alpha * c + (1 - top.alpha) * bottom.channels[i]));
}

const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
function luminance(value) {
  const [r, g, b] = parse(value, value).channels.map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function wcag(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// APCA 0.0.98G-4g, reported for information only (ADR 0001, decision 7).
function apcaY(value) {
  const [r, g, b] = parse(value, value).channels;
  const y = 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
  return y < 0.022 ? y + (0.022 - y) ** 1.414 : y;
}

export function apca(text, background) {
  const yt = apcaY(text);
  const yb = apcaY(background);
  if (Math.abs(yb - yt) < 0.0005) return 0;
  if (yb > yt) {
    const s = (yb ** 0.56 - yt ** 0.57) * 1.14;
    return (s < 0.1 ? 0 : s - 0.027) * 100;
  }
  const s = (yb ** 0.65 - yt ** 0.62) * 1.14;
  return (s > -0.1 ? 0 : s + 0.027) * 100;
}

// A placeholder such as {intent} takes each value of its list; one placeholder used in
// several fields of a rule takes the same value in all of them.
function expandTemplates(rule, lists) {
  const names = [
    ...new Set(
      JSON.stringify([rule.foreground, rule.background])
        .match(/\{[a-z]+\}/g)
        ?.map((p) => p) ?? [],
    ),
  ];
  let bindings = [{}];
  for (const placeholder of names) {
    const key = placeholder.slice(1, -1);
    const values = lists[key];
    if (!values) throw new Error(`Contrast: unknown placeholder ${placeholder}.`);
    bindings = bindings.flatMap((binding) => values.map((value) => ({ ...binding, [key]: value })));
  }
  const fill = (text, binding) =>
    Object.entries(binding).reduce((out, [key, value]) => out.replaceAll(`{${key}}`, value), text);
  return bindings.map((binding) => ({
    foreground: rule.foreground.map((name) => fill(name, binding)),
    background: rule.background.map((name) => fill(name, binding)),
  }));
}

// "@opaque" stands for every member of that background group, also as the lowest layer
// of a stack such as "intent-ok-wash over @opaque".
function backgroundsOf(entry, groups) {
  const layers = entry.split(" over ").map((layer) => layer.trim());
  return layers.reduce(
    (stacks, layer) => {
      let options = [layer];
      if (layer.startsWith("@")) {
        const group = groups[layer.slice(1)];
        if (!group) throw new Error(`Contrast: unknown background group "${layer}".`);
        options = group.flatMap((item) => backgroundsOf(item, groups));
      }
      return stacks.flatMap((stack) =>
        options.map((option) => (stack ? `${stack} over ${option}` : option)),
      );
    },
    [""],
  );
}

// "a over b over c" paints c, then b, then a. Each layer is the pixel its value paints.
function paint(layers, values, set) {
  const names = layers.split(" over ").map((name) => name.trim());
  // "series-1@0.24" is the role at that opacity, as `color-mix(in srgb, role 24%, transparent)`
  // paints it.
  const read = (layer) => {
    const [name, opacity] = layer.split("@");
    const value = values[`--t-${name}`];
    if (value === undefined) throw new Error(`Contrast: unknown role "${name}" in ${set}.`);
    const painted = paintedValue(value) ?? value;
    if (opacity === undefined) return painted;
    const { channels, alpha } = parse(painted, layer);
    return `${hex(channels)}${Math.round(alpha * Number(opacity) * 255)
      .toString(16)
      .padStart(2, "0")}`;
  };
  return names.reduceRight(
    (under, name) => (under === undefined ? read(name) : composite(read(name), under, layers)),
    undefined,
  );
}

export function expandPairs(source) {
  const lists = source.lists ?? {};
  return source.pairs.flatMap((rule) => {
    const target = rule.target === undefined ? undefined : source.targets[rule.target];
    if (rule.target !== undefined && typeof target !== "number") {
      throw new Error(`Contrast: unknown target "${rule.target}" in group "${rule.group}".`);
    }
    return expandTemplates(rule, lists).flatMap(({ foreground, background }) =>
      foreground.flatMap((fg) =>
        background
          .flatMap((entry) => backgroundsOf(entry, source.backgrounds ?? {}))
          .map((bg) => ({ group: rule.group, foreground: fg, background: bg, target })),
      ),
    );
  });
}

export function measure(source, resolvedValues) {
  const pairs = expandPairs(source);
  const sets = {};
  const failures = [];
  for (const [set, values] of Object.entries(resolvedValues)) {
    const checked = [];
    const info = [];
    for (const { group, foreground, background, target } of pairs) {
      const backgroundValue = paint(background, values, set);
      const foregroundValue = composite(
        paint(foreground, values, set),
        backgroundValue,
        foreground,
      );
      const ratio = wcag(foregroundValue, backgroundValue);
      const row = {
        group,
        foreground,
        background,
        foregroundValue,
        backgroundValue,
        wcag: Math.round(ratio * 100) / 100,
        apca: Math.round(apca(foregroundValue, backgroundValue) * 10) / 10,
      };
      if (target === undefined) {
        info.push(row);
        continue;
      }
      // Unrounded: 4.499:1 is below 4.5:1.
      Object.assign(row, { target, pass: ratio >= target });
      checked.push(row);
      if (!row.pass) failures.push({ set, ...row, ratio });
    }
    sets[set] = { checked: checked.length, failed: checked.filter((row) => !row.pass).length };
    sets[set].pairs = checked;
    sets[set].info = info;
  }
  return { sets, failures };
}

export function describeFailure({
  set,
  group,
  foreground,
  background,
  foregroundValue,
  backgroundValue,
  ratio,
  target,
}) {
  return (
    `${set}: ${group} pair ${foreground} on ${background} measures ` +
    `${ratio.toFixed(2)}:1 (${foregroundValue} on ${backgroundValue}), below its target of ${target}:1.`
  );
}
