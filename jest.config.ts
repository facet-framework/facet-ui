import type { Config } from "jest";

const config: Config = {
  testEnvironment: "jest-environment-jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "\\.css$": "<rootDir>/test/styleMock.ts",
    "^@facet-tools/ui/primitives$": "<rootDir>/src/primitives.ts",
    "^@facet-tools/ui$": "<rootDir>/src/index.ts",
  },
  transform: {
    "^.+\\.(ts|tsx)$": [
      "ts-jest",
      { tsconfig: { jsx: "react-jsx", verbatimModuleSyntax: false, noUnusedLocals: false } },
    ],
  },
  testMatch: [
    "<rootDir>/.storybook/**/*.spec.ts",
    "<rootDir>/.storybook/**/*.spec.tsx",
    "<rootDir>/src/**/*.spec.ts",
    "<rootDir>/src/**/*.spec.tsx",
  ],
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/**/*.stories.tsx",
    "!src/**/index.ts",
    "!src/core/fixtures/**",
    "!src/facet/fixtures/**",
    "!src/a11y/harness.tsx",
  ],
  coverageThreshold: { global: { statements: 90, branches: 80, functions: 90, lines: 90 } },
};

export default config;
