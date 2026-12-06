// OKLCH as the CSS emits it, and the sRGB pixel a browser paints for it.
//
// The conversion follows CSS Color 4: OKLCH to OKLab, OKLab to linear sRGB through LMS, then
// the sRGB transfer function. The token components are already gamut-mapped to sRGB, so a
// channel lands in [0, 1] and a painted pixel is that channel rounded to 8 bits.

/** Decimals of the emitted lightness, chroma, hue and alpha. */
export const PRECISION = { lightness: 4, chroma: 4, hue: 2, alpha: 4 };

const OKLCH = /^oklch\(\s*(\S+)\s+(\S+)\s+(\S+)\s*(?:\/\s*(\S+)\s*)?\)$/;
const HEX = /^#([\da-f]{6})([\da-f]{2})?$/i;

// Fixed decimals without trailing zeros: 0.4500 is written 0.45, 0.0000 and -0 are written 0.
function number(value, decimals) {
  const rounded = Number(value.toFixed(decimals));
  return String(rounded === 0 ? 0 : rounded);
}

/**
 * The CSS `oklch()` of a DTCG colour. An achromatic colour keeps its hue `none`: with zero
 * chroma the hue paints nothing, and `none` lets an interpolation in OKLCH take the other
 * colour's hue instead of turning towards red.
 */
export function formatOklch({ components, alpha = 1 }) {
  const [lightness, chroma, hue] = components;
  const channels = [
    number(lightness, PRECISION.lightness),
    number(chroma, PRECISION.chroma),
    hue === "none" ? "none" : number(hue, PRECISION.hue),
  ].join(" ");
  return alpha === 1
    ? `oklch(${channels})`
    : `oklch(${channels} / ${number(alpha, PRECISION.alpha)})`;
}

/** Reads an `oklch()` the build emits: plain numbers, `none` hue, optional alpha. */
export function parseOklch(value) {
  const match = OKLCH.exec(value);
  if (!match) return undefined;
  const [lightness, chroma, hue, alpha = "1"] = match.slice(1);
  const numbers = [lightness, chroma, alpha].map(Number);
  const hueValue = hue === "none" ? "none" : Number(hue);
  if (![...numbers, hueValue === "none" ? 0 : hueValue].every(Number.isFinite)) return undefined;
  return { components: [numbers[0], numbers[1], hueValue], alpha: numbers[2] };
}

const encode = (c) => {
  const magnitude = Math.abs(c);
  const encoded =
    magnitude <= 0.0031308 ? 12.92 * magnitude : 1.055 * magnitude ** (1 / 2.4) - 0.055;
  return Math.sign(c) * encoded;
};
const decode = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** Gamma-encoded sRGB channels in [0, 1] (unclipped) of OKLCH components. */
export function oklchToSrgb([lightness, chroma, hue]) {
  const angle = ((hue === "none" ? 0 : hue) * Math.PI) / 180;
  const a = chroma * Math.cos(angle);
  const b = chroma * Math.sin(angle);
  const l = (lightness + 0.3963377773740429 * a + 0.2158037573099136 * b) ** 3;
  const m = (lightness - 0.1055613458156586 * a - 0.0638541728258133 * b) ** 3;
  const s = (lightness - 0.0894841775298119 * a - 1.2914855480194092 * b) ** 3;
  return [
    4.0767416360759583 * l - 3.3077115392580629 * m + 0.2309699031821043 * s,
    -1.2684379732850315 * l + 2.6097573492876882 * m - 0.3413193760026573 * s,
    -0.0041960761386756 * l - 0.7034186179359362 * m + 1.7076146940746117 * s,
  ].map(encode);
}

/** OKLCH components of gamma-encoded sRGB channels in [0, 1]. */
export function srgbToOklch(channels) {
  const [r, g, b] = channels.map(decode);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const lightness = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bAxis = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const chroma = Math.hypot(a, bAxis);
  // Below the emitted precision a hue is noise; the colour is achromatic.
  if (Number(chroma.toFixed(PRECISION.chroma)) === 0) return [lightness, 0, "none"];
  const hue = (Math.atan2(bAxis, a) * 180) / Math.PI;
  return [lightness, chroma, hue < 0 ? hue + 360 : hue];
}

const byte = (channel) => Math.round(Math.min(1, Math.max(0, channel)) * 255);
const hexByte = (value) => value.toString(16).padStart(2, "0");

/** The opaque six-digit hex of the pixel a browser paints for OKLCH components. */
export function paintedHex(components) {
  return `#${oklchToSrgb(components).map(byte).map(hexByte).join("")}`;
}

/**
 * The painted value of an emitted colour as hex, eight digits when translucent: each channel
 * and the alpha rounded to the 8 bits a painted layer holds. Accepts the build's `oklch()`
 * and hex.
 */
export function paintedValue(value) {
  if (HEX.test(value)) return value.toLowerCase();
  const parsed = parseOklch(value);
  if (!parsed) return undefined;
  const opaque = paintedHex(parsed.components);
  return parsed.alpha === 1 ? opaque : `${opaque}${hexByte(byte(parsed.alpha))}`;
}

const RGB = /^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\s*\)$/;

// The 8-bit channels and the alpha of a hex or `rgb()`/`rgba()` colour.
function srgbColour(value) {
  const hex = HEX.exec(value);
  if (hex) {
    const bytes = hex[1].match(/../g).map((channel) => Number.parseInt(channel, 16));
    return { bytes, alpha: hex[2] === undefined ? 1 : Number.parseInt(hex[2], 16) / 255 };
  }
  const rgb = RGB.exec(value);
  if (!rgb) return undefined;
  return { bytes: rgb.slice(1, 4).map(Number), alpha: rgb[4] === undefined ? 1 : Number(rgb[4]) };
}

/** The painted value of a hex or `rgb()`/`rgba()` colour, as `paintedValue` writes it. */
export function srgbPaintedValue(value) {
  const colour = srgbColour(value);
  if (!colour) return undefined;
  const opaque = `#${colour.bytes.map(hexByte).join("")}`;
  return colour.alpha === 1 ? opaque : `${opaque}${hexByte(byte(colour.alpha))}`;
}

/** Converts a hex or `rgb()`/`rgba()` colour to the emitted `oklch()`. */
export function cssColourToOklch(value) {
  const colour = srgbColour(value);
  if (!colour) return undefined;
  return formatOklch({
    components: srgbToOklch(colour.bytes.map((channel) => channel / 255)),
    alpha: colour.alpha,
  });
}
