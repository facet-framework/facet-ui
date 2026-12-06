// Colour-vision-deficiency distances between categorical colours.
//
// A colour is simulated with the Machado, Oliveira and Fernandes (2009) matrices at full
// severity, in linear sRGB. The distance is the Euclidean distance in OKLab, so 0.02 is
// about one just-noticeable difference. Translucent colours are not valid series colours.

import { paintedValue } from "./colour.mjs";

const MACHADO = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritan: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

export const VISIONS = ["normal", "deutan", "protan", "tritan"];

const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

// An emitted `oklch()` is measured as the 8-bit pixel the browser paints for it.
function linearRgb(value) {
  const match = /^#([\da-f]{6})$/i.exec(paintedValue(value) ?? "");
  if (!match) throw new Error(`CVD: "${value}" is not an opaque colour.`);
  return match[1].match(/../g).map((channel) => toLinear(Number.parseInt(channel, 16) / 255));
}

function oklab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

const clamp = (value) => Math.min(1, Math.max(0, value));

function simulate(rgb, vision) {
  if (vision === "normal") return rgb;
  return MACHADO[vision].map((row) => clamp(row[0] * rgb[0] + row[1] * rgb[1] + row[2] * rgb[2]));
}

/** OKLab distance of two opaque colours (hex or `oklch()`) as seen with the given vision. */
export function cvdDistance(a, b, vision) {
  const [pa, pb] = [a, b].map((hex) => oklab(simulate(linearRgb(hex), vision)));
  return Math.hypot(pa[0] - pb[0], pa[1] - pb[1], pa[2] - pb[2]);
}

/**
 * Checks the categorical series colours of one resolved set.
 * `rules.adjacent` applies to series n and n + 1, the neighbours a chart draws next to each
 * other; `rules.any` to every other pair of the first `rules.count` colours. Each maps a
 * vision to its minimum distance.
 */
export function measureSeriesDistances(values, rules, set) {
  const count = rules.count;
  const colors = Array.from({ length: count }, (_, i) => {
    const value = values[`--t-series-${i + 1}`];
    if (value === undefined) throw new Error(`CVD: series-${i + 1} is missing in ${set}.`);
    return value;
  });
  const rows = [];
  const failures = [];
  for (let i = 0; i < count; i += 1) {
    for (let j = i + 1; j < count; j += 1) {
      const adjacent = j === i + 1;
      for (const vision of VISIONS) {
        const minimum = adjacent ? rules.adjacent[vision] : rules.any[vision];
        const distance = cvdDistance(colors[i], colors[j], vision);
        const row = {
          set,
          pair: [`series-${i + 1}`, `series-${j + 1}`],
          adjacent,
          vision,
          distance: Math.round(distance * 1000) / 1000,
          minimum,
          pass: distance >= minimum,
        };
        rows.push(row);
        if (!row.pass) failures.push({ ...row, distance });
      }
    }
  }
  return { rows, failures };
}

export function describeDistanceFailure({ set, pair, vision, distance, minimum }) {
  return (
    `${set}: ${pair[0]} and ${pair[1]} are ${distance.toFixed(3)} apart for ${vision} vision ` +
    `(OKLab), below the minimum of ${minimum}.`
  );
}
