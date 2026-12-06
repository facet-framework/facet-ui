import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolvedTokensSrgb } from "@facet-tools/design-tokens";

/**
 * Generates the Storybook brand from the design-token build: one manager theme per mode,
 * the FACET mark and logo per mode, the favicon and the IBM Plex files the manager loads.
 * Every colour and font is a public role of `@facet-tools/design-tokens` (`public-tokens.json`,
 * in sRGB from `resolvedTokensSrgb`); nothing here names a colour value.
 *
 * Run after `pnpm --filter @facet-tools/design-tokens build`. Output: `.storybook/generated/`.
 */

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);

/** The manager themes cover exactly these Storybook theme variables. */
export const themeVariables = [
  "base",
  "colorPrimary",
  "colorSecondary",
  "appBg",
  "appContentBg",
  "appHoverBg",
  "appPreviewBg",
  "appBorderColor",
  "appBorderRadius",
  "fontBase",
  "fontCode",
  "textColor",
  "textInverseColor",
  "textMutedColor",
  "barTextColor",
  "barHoverColor",
  "barSelectedColor",
  "barBg",
  "buttonBg",
  "buttonBorder",
  "booleanBg",
  "booleanSelectedBg",
  "inputBg",
  "inputBorder",
  "inputTextColor",
  "inputBorderRadius",
  "brandTitle",
  "brandUrl",
  "brandImage",
  "brandTarget",
];

export const modes = ["dark", "light"];

/** The font files the manager and the logo use, by family and weight. */
const fontFiles = [
  ["ibm-plex-sans", 300],
  ["ibm-plex-sans", 400],
  ["ibm-plex-sans", 500],
  ["ibm-plex-sans", 600],
  ["ibm-plex-mono", 400],
];

const fontFile = (family, weight) => `${family}-latin-${weight}-normal.woff2`;

/**
 * A public colour role in sRGB, as a CSS colour the manager's colour helpers can parse:
 * `#rrggbb` when opaque and `rgba()` when the token carries an alpha channel (`#rrggbbaa`).
 */
export function cssColor(hex) {
  if (!/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(hex ?? ""))
    throw new Error(`Colour without hex: ${JSON.stringify(hex)}`);
  const value = hex.toLowerCase();
  if (value.length === 7) return value;
  const [r, g, b, a] = [1, 3, 5, 7].map((start) => parseInt(value.slice(start, start + 2), 16));
  if (a === 255) return value.slice(0, 7);
  return `rgba(${r}, ${g}, ${b}, ${Math.round((a / 255) * 1000) / 1000})`;
}

const px = (value) => {
  const match = /^(\d+(?:\.\d+)?)px$/.exec(value ?? "");
  if (!match) throw new Error(`Expected a px length: ${JSON.stringify(value)}`);
  return Number(match[1]);
};

/**
 * The public token contract of one mode: every role `public-tokens.json` guarantees, with its
 * sRGB value from `resolvedTokensSrgb`. The brand reads nothing outside this contract.
 */
export function publicPalette(contract, srgb, mode) {
  const values = srgb[`facet-${mode}`];
  if (!values) throw new Error(`The token build has no facet-${mode} palette.`);
  return Object.fromEntries(
    Object.keys(contract.tokens).map((name) => {
      if (!(name in values)) throw new Error(`Public token ${name} has no facet-${mode} value.`);
      return [name, values[name]];
    }),
  );
}

/** The design-token roles one mode of the brand uses. */
export function roles(palette, mode) {
  const read = (role) => {
    const name = `--t-${role}`;
    if (!(name in palette)) throw new Error(`Missing public token ${name} in facet-${mode}.`);
    return palette[name];
  };
  const color = (role) => cssColor(read(role));
  return {
    ground: color("bg-ground"),
    surface: color("bg-surface"),
    raised: color("bg-raised"),
    sunken: color("bg-sunken"),
    hover: color("bg-hover"),
    selected: color("bg-selected"),
    border: color("border-default"),
    borderStrong: color("border-strong"),
    text: color("fg-default"),
    textMuted: color("fg-muted"),
    textInverse: color("fg-on-fill"),
    signal: color("intent-signal"),
    signalText: color("intent-signal-text"),
    badges: {
      stable: [color("intent-ok-text"), color("intent-ok-wash")],
      beta: [color("intent-plan-text"), color("intent-plan-wash")],
      new: [color("intent-signal-text"), color("intent-signal-wash")],
      deprecated: [color("intent-bad-text"), color("intent-bad-wash")],
    },
    code: {
      bg: color("bg-sunken"),
      border: color("border-default"),
      fg: color("fg-default"),
      comment: color("fg-muted"),
      punctuation: color("fg-secondary"),
      keyword: color("intent-signal-text"),
      string: color("intent-ok-text"),
      function: color("intent-plan-text"),
      number: color("intent-warn-text"),
      attribute: color("fg-secondary"),
    },
    fontSans: read("font-sans"),
    fontMono: read("font-mono"),
    radius: px(read("radius-control")),
  };
}

/** The Storybook theme variables of one mode. */
export function managerTheme(role, mode) {
  return {
    base: mode,
    colorPrimary: role.signal,
    colorSecondary: role.signal,
    appBg: role.ground,
    appContentBg: role.surface,
    appHoverBg: role.hover,
    appPreviewBg: role.ground,
    appBorderColor: role.border,
    appBorderRadius: role.radius,
    fontBase: role.fontSans,
    fontCode: role.fontMono,
    textColor: role.text,
    textInverseColor: role.textInverse,
    textMutedColor: role.textMuted,
    barTextColor: role.textMuted,
    barHoverColor: role.signalText,
    barSelectedColor: role.signalText,
    barBg: role.surface,
    buttonBg: role.raised,
    buttonBorder: role.border,
    booleanBg: role.sunken,
    booleanSelectedBg: role.raised,
    inputBg: role.sunken,
    inputBorder: role.borderStrong,
    inputTextColor: role.text,
    inputBorderRadius: role.radius,
    brandTitle: "FACET Design System",
    brandUrl: "./",
    brandImage: `./brand/logo-${mode}.svg`,
    brandTarget: "_self",
  };
}

/** The mark: two equal blocks, offset. The left block is the ink, the right one the signal. */
const markShapes = (ink, signal) =>
  `<rect x="0" y="0" width="44" height="78" fill="${ink}"/>` +
  `<rect x="56" y="22" width="44" height="78" fill="${signal}"/>`;

export function markSvg(role) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${markShapes(role.text, role.signal)}</svg>\n`;
}

/** The favicon follows the browser's colour scheme on its own. */
export function faviconSvg(dark, light) {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<style>.ink{fill:${light.text}}.signal{fill:${light.signal}}` +
    `@media (prefers-color-scheme: dark){.ink{fill:${dark.text}}.signal{fill:${dark.signal}}}</style>` +
    `<rect class="ink" x="0" y="0" width="44" height="78"/>` +
    `<rect class="signal" x="56" y="22" width="44" height="78"/></svg>\n`
  );
}

/**
 * The sidebar logo: the mark beside the wordmark "FACET" in 500 and "Design System" in 300, and
 * below them the package and version in mono. Storybook shows the logo at most 150 px wide.
 * An image cannot use the page's web fonts, so the logo carries its own copy of IBM Plex.
 */
export function logoSvg(role, version, fonts) {
  const face = (family, name, weight) =>
    `@font-face{font-family:"${name}";font-weight:${weight};` +
    `src:url(data:font/woff2;base64,${fonts(family, weight)}) format("woff2")}`;
  const label = `FACET Design System, @facet-tools/ui@${version}`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="150" height="46" viewBox="0 0 150 46" role="img" aria-label="${label}">` +
    `<title>${label}</title>` +
    `<style>${face("ibm-plex-sans", "Logo Sans", 500)}${face("ibm-plex-sans", "Logo Sans", 300)}` +
    `${face("ibm-plex-mono", "Logo Mono", 400)}</style>` +
    `<g transform="translate(0 1) scale(0.29)">${markShapes(role.text, role.signal)}</g>` +
    `<text x="38" y="13" font-family="'Logo Sans'" font-size="15" font-weight="500" letter-spacing="1.2" fill="${role.text}">FACET</text>` +
    `<text x="38" y="28" font-family="'Logo Sans'" font-size="12.5" font-weight="300" fill="${role.text}">Design System</text>` +
    `<text x="0" y="43" font-family="'Logo Mono'" font-size="9" fill="${role.textMuted}">@facet-tools/ui@${version}</text>` +
    `</svg>\n`
  );
}

/**
 * The manager stylesheet: the `@font-face` rules against the copied font files and the colours
 * of badges, code and sidebar icons in each mode, switched by the `data-facet-mode` attribute
 * the manager sets. `.storybook/storybook-chrome.css` applies the code and icon colours.
 */
export function managerCss(role) {
  const badgeColours = (mode) =>
    [
      ...Object.entries(role[mode].badges).flatMap(([tag, [fg, bg]]) => [
        `--facet-badge-${tag}-fg:${fg}`,
        `--facet-badge-${tag}-bg:${bg}`,
      ]),
      ...Object.entries(role[mode].code).map(([name, value]) => `--facet-code-${name}:${value}`),
      `--facet-sidebar-docs-icon:${role[mode].signalText}`,
      `--facet-sidebar-story-icon:${role[mode].textMuted}`,
      `--facet-sidebar-selected-bg:${role[mode].selected}`,
      `--facet-sidebar-selected-fg:${role[mode].text}`,
      `--facet-sidebar-selected-icon:${role[mode].signalText}`,
      `--facet-sidebar-selected-bar:${role[mode].signal}`,
    ].join(";");
  const fonts = fontFiles
    .map(([family, weight]) => {
      const name = family === "ibm-plex-mono" ? "IBM Plex Mono" : "IBM Plex Sans";
      return `@font-face{font-family:"${name}";font-style:normal;font-weight:${weight};font-display:swap;src:url("./fonts/${fontFile(family, weight)}") format("woff2")}`;
    })
    .join("\n");
  return [
    fonts,
    `:root,:root[data-facet-mode="dark"]{${badgeColours("dark")}}`,
    `:root[data-facet-mode="light"]{${badgeColours("light")}}`,
  ].join("\n");
}

function fontPath(family, weight) {
  return join(
    dirname(require.resolve(`@fontsource/${family}/package.json`)),
    "files",
    fontFile(family, weight),
  );
}

export function generate(output = join(root, ".storybook", "generated")) {
  const contract = JSON.parse(
    readFileSync(join(root, "packages/design-tokens/dist/public-tokens.json"), "utf8"),
  );
  const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  const role = Object.fromEntries(
    modes.map((mode) => [mode, roles(publicPalette(contract, resolvedTokensSrgb, mode), mode)]),
  );
  const fonts = (family, weight) => readFileSync(fontPath(family, weight)).toString("base64");

  rmSync(output, { recursive: true, force: true });
  const files = join(output, "static");
  mkdirSync(join(files, "brand"), { recursive: true });
  mkdirSync(join(files, "fonts"), { recursive: true });

  const themes = Object.fromEntries(modes.map((mode) => [mode, managerTheme(role[mode], mode)]));
  writeFileSync(join(output, "brand.json"), `${JSON.stringify({ version, themes }, null, 2)}\n`);
  writeFileSync(join(output, "manager.css"), `${managerCss(role)}\n`);
  for (const mode of modes) {
    writeFileSync(join(files, "brand", `logo-${mode}.svg`), logoSvg(role[mode], version, fonts));
    writeFileSync(join(files, "brand", `mark-${mode}.svg`), markSvg(role[mode]));
  }
  writeFileSync(join(files, "favicon.svg"), faviconSvg(role.dark, role.light));
  for (const [family, weight] of fontFiles) {
    copyFileSync(fontPath(family, weight), join(files, "fonts", fontFile(family, weight)));
  }
  return { version, themes };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { version } = generate();
  console.log(`Storybook brand for @facet-tools/ui@${version} written to .storybook/generated/.`);
}
