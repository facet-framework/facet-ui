# @facet-tools/eslint-plugin

Use the FACET design system rules in an ESLint 9 flat config. Install the plugin alongside
the matching FACET UI version and keep your existing parser setup for TypeScript.

```sh
pnpm add -D eslint@9 @facet-tools/eslint-plugin
```

```js
// eslint.config.mjs
import facet from "@facet-tools/eslint-plugin";

export default [facet.configs.recommended];
```

| Rule                            | Reports                                                                                           |
| ------------------------------- | ------------------------------------------------------------------------------------------------- |
| `facet/no-inline-color`         | Static colour literals in JSX style objects, colour props and TypeScript `CSSProperties` objects. |
| `facet/no-deprecated-component` | Imports, named re-exports and namespace uses of deprecated FACET components and token objects.    |
| `facet/no-deprecated-prop`      | Deprecated props on JSX elements bound to FACET imports, including statically readable spreads.   |

The plugin resolves `@facet-tools/ui/deprecations.json` from the file it is linting.
It checks imports from `@facet-tools/ui`, `@facet-tools/ui/primitives` and `@facet-tools/ui/tokens`.
The UI build generates that file from the deprecated exports and runtime prop aliases.
If a file uses FACET UI but its manifest cannot be resolved, ESLint skips deprecation
checks for that file and emits one warning per process. Inline colour checks still run.
For a standalone audit of a different checkout, set `settings["facet/deprecations"]`
to the parsed manifest from the FACET UI version you want to enforce.

Use a targeted ESLint directive with a reason for an intentional exception in an
integration or test.
