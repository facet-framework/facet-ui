export default {
  extends: ["@facet-tools/stylelint-config"],
  ignoreFiles: [
    "**/node_modules/**",
    "dist/**",
    "packages/design-tokens/dist/**",
    "examples/*/dist/**",
    "coverage/**",
    "storybook*-static/**",
    // The audit fixtures exercise deliberately nonconforming CSS.
    "scripts/fixtures/design-audit/**",
    "scripts/fixtures/conformance/**",
    // The codemod fixtures hold the names before and after a migration.
    "packages/design-tokens/test/fixtures/**",
  ],
  rules: {
    // This repository owns the internal component tokens; applications may not read them.
    "facet/known-token": [
      true,
      {
        allowInternal: true,
        // Values a component receives at runtime through `style`; no token declares them.
        ignore: [
          "--t-avatar",
          "--t-counter-target",
          "--t-grid-min",
          "--t-indicator-[owx]",
          "--t-key-value-label",
          "--t-pyramid-w",
          "--t-rail-color",
          "--t-text-clamp",
          "--t-tip-arrow",
          "--t-toast-duration",
          "--t-value",
        ],
      },
    ],
  },
  overrides: [
    {
      // The examples and the docs pages are applications: they read the public contract only.
      files: ["examples/**/*.css", ".storybook/{blocks/blocks,docs}.css"],
      rules: { "facet/known-token": true },
    },
    {
      files: ["src/facet/styles/{base,patterns,shell}.css"],
      rules: {
        "facet/no-raw-px": [true, { allProperties: true }],
      },
    },
  ],
};
