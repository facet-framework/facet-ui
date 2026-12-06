# Governance of the FACET Design System

How the system changes: who proposes, who decides, what a version number promises, how
something is retired and where a change is recorded. The UI, design tokens and lint packages
are released together with the same version. The architecture itself is in
[ADR 0001](../adr/0001-facet-design-system.md); the principles are in
[principles.md](./principles.md). For how to submit a pull request, see
[CONTRIBUTING.md](../../CONTRIBUTING.md).

## 1. Who decides

- **Maintainers** review and merge changes that follow the system as it is: fixes,
  documentation, stories, tests, and values that stay within their role.
- **The owner** approves product decisions: a new component, a new role or token
  category, a breaking change, a deprecation and its removal date, a new theme.
- A pull request that needs a product decision links the approved proposal. Without it, it
  is not merged.

## 2. Proposals (RFC)

A new component, a new token or role, a change to a component API and every deprecation
starts as a proposal. Small fixes do not need one.

**Where it lives.** A proposal is a GitHub issue opened from the template "Proposal
(RFC)" (`.github/ISSUE_TEMPLATE/rfc.yml`) with the label `rfc`. The issue is the record:
the discussion, the decision and the link to the pull request that implements it stay
there.

**What it contains.**

1. **Problem.** What a product cannot do today, with a synthetic example, and which
   existing components and roles were tried first. A request for a role comes with the
   place that needs it; applications ask for a role instead of defining a local one.
2. **Proposal.** The name under the naming grammar (`--t-{category}-{role}[-{variant}][-{state}]`
   for tokens), the API or the values, and the states.
3. **Accessibility and modes.** Keyboard use, the accessible name, and behaviour in the
   dark and light modes and with forced colours. A colour pair names its contrast target.
4. **Compatibility.** What breaks, the expected version step (section 3) and, for a
   deprecation, the replacement and the migration.
5. **Alternatives considered.**

**The flow.**

1. Open the issue. A maintainer checks that it is complete and labels it `rfc`.
2. Discussion in the issue. The proposal is revised there, not in a side channel.
3. Decision. The owner records "accepted", "changed" or "declined" with a reason. Silence
   is not acceptance.
4. Implementation in a pull request that links the issue. The pull request carries what the
   proposal promised: the component with its states, its page in the guidelines, its
   accessibility contract, tests, and the CHANGELOG entry (section 6).

## 3. Versioning

The four packages (`@facet-tools/ui`, `@facet-tools/design-tokens`,
`@facet-tools/stylelint-config` and `@facet-tools/eslint-plugin`) are released together and
follow [Semantic Versioning](https://semver.org). The version in the root `package.json` and
in each `packages/*/package.json` is always the same. Releases
are `MAJOR.MINOR.PATCH` or `MAJOR.MINOR.PATCH-rc.N`.

**Before 1.0** the minor number carries what a major number carries afterwards: a breaking
change raises the minor version, and it is announced one release ahead (section 4). From
1.0 on, a breaking change raises the major version.

### Tokens (`@facet-tools/design-tokens`)

| Change                                                           | Step                         |
| ---------------------------------------------------------------- | ---------------------------- |
| A new public role (needs an accepted RFC; see below)             | Minor                        |
| A new internal token                                             | Patch                        |
| A renamed token with an alias for the old name                   | Minor                        |
| A changed value of a role that keeps its meaning                 | Minor                        |
| A changed value that drops a declared contrast pair below target | Not allowed; the build fails |
| A corrected value that fixes a defect, with no change in meaning | Patch                        |
| A removed token or alias                                         | Breaking                     |
| A renamed token without an alias                                 | Breaking                     |
| A role that changes meaning, even when its value stays           | Breaking                     |
| A removed or renamed theme, or a changed attribute that selects  | Breaking                     |

A value change is a minor change only while the token build passes: every pair in
`contrast.pairs.json` must reach its target in every theme and mode. The contrast report
(`contrast.json`) shows the ratios before and after. If a role has to move so far that its
meaning changes ("muted" becoming "disabled"), it is a different role: add the new one and
deprecate the old one.

The release notes carry a diff of the token set: added, changed, deprecated and removed
names.

**The public list.** The public tokens are the roles in `public-tokens.json`; the build holds
them to a budget of 100 names and to the reviewed snapshot `public-tokens.snapshot.json`. A
change to the list needs an accepted RFC that names the role, its scale or meaning, and the
role it does not duplicate; the pull request updates the snapshot. Space, text size, radius
and duration lie on closed scales, and the build fails on a value between two steps.
Component tokens and the other internal tokens are not public: they may change in any release,
and `facet/known-token` reports an application that reads one. A renamed or removed public
role whose successor has a different value records it in `valueChange` in
`migration.source.json`.

### Components (`@facet-tools/ui`)

| Change                                                               | Step     |
| -------------------------------------------------------------------- | -------- |
| A new component, hook or helper, or a new optional prop              | Minor    |
| A new value of a union prop, a new state or variant                  | Minor    |
| A visual change within the roles (spacing, colour, motion)           | Minor    |
| A fix that makes the component behave as documented                  | Patch    |
| A fix in the accessibility contract (names, roles, keyboard)         | Patch    |
| A removed or renamed component, prop, export or entry point          | Breaking |
| A prop that becomes required, or a narrower type                     | Breaking |
| A changed default that alters behaviour or layout of existing markup | Breaking |
| A changed DOM structure or class name an application may depend on   | Breaking |
| A changed keyboard interaction, or a removed accessible name or role | Breaking |
| A removed `peerDependencies` range                                   | Breaking |

Public means: exported from `@facet-tools/ui`, `@facet-tools/ui/primitives` or
`@facet-tools/ui/tokens`, documented, or a custom property in `public-tokens.json`.
Primitives, internal tokens and anything not exported are not public and may change in any
release; applications never read them.

## 4. Deprecation

Nothing public is removed without a transition.

1. **Replacement first.** The replacement exists and is documented before the old name is
   deprecated.
2. **Period.** A deprecated name stays for at least one minor release after the release
   that announces it. It is removed no earlier than the release after that, and, for the
   token aliases, only once the conformance reports of the products that use the system
   show no deprecated name.
3. **Announced in four places.**
   - **Tokens.** The old name is declared as an alias of the new one on every scope
     selector in `tokens-deprecated.css`, which `styles.css` includes. The token source
     carries `$deprecated` with the replacement.
   - **Map.** `migration.json` maps every old name to its new name, or lists the candidates
     and the rule for choosing among them. The codemod, the lint rule and the guidelines
     read this file. `npx @facet-tools/design-tokens migrate <path>` rewrites what can be
     rewritten and reports the rest.
   - **CHANGELOG.** An entry under `### Deprecated` names the old and the new name and the
     release that removes it. The removal itself is an entry under `### Removed` marked
     **Breaking:**.
   - **Development warning.** A deprecated component, prop or export logs one warning per
     session in development builds, naming the replacement. Production builds stay silent.
4. **Removal.** The release that removes a name lists it in the CHANGELOG and in the token
   diff, and deletes it from `tokens-deprecated.css` and from the lint allowance.

A change that cannot keep the old name working (for example a removed theme) is announced
one release ahead in the CHANGELOG and, where an application stores the old value, comes
with a rewrite of the stored value.

## 5. How a release happens

Releases are planned; a merged change ships with the next release.

1. The version is raised in each release package manifest and the `## Unreleased` section of
   `CHANGELOG.md` is renamed to the version.
2. The Release workflow verifies the commit on `main` (typecheck, lint, format, build, tests
   with coverage), packs the tarballs with checksums, and after approval of the `release`
   environment tags the commit and publishes the GitHub release. `CHANGELOG.md` is the
   release note.
3. The npm workflow stages the tarballs through trusted publishing. A maintainer approves
   `@facet-tools/design-tokens` first and then the UI and lint packages at the same version.

Locally, `pnpm verify` runs the checks a change has to pass.

## 6. Change log per component

`CHANGELOG.md` at the repository root is the single record of change, shown as the
Changelog page of the Storybook. Every entry names the component or foundation it changes.

**Structure.** One section per release, newest first, `## Unreleased` on top. Inside a
release, entries sit under `### Added`, `### Changed`, `### Deprecated`, `### Removed` or
`### Fixed`.

**An entry** is one bullet. Rules:

- It names its scope in a code span: a component, hook or function exported from
  `@facet-tools/ui` (`Button`, `useOverlay`), a token or role (`--t-bg-hover`), a theme
  attribute (`data-t-theme`), a stylesheet (`styles.css`) or a package
  (`@facet-tools/design-tokens`). The first named component is the entry's scope on its
  own page; a foundation entry (colour, space, motion, layers, themes) appears on the
  page of that foundation. An entry may name several scopes and then appears on each.
- A breaking change starts with **Breaking:**, a deprecation with **Deprecated:**, in
  bold and before anything else.
- It says what changed for a user, in plain present-tense sentences, as the
  [writing rules](./writing.md) describe. It does not tell the history of the change or
  name who made it.
- A deprecation or removal names the replacement.

Example:

```md
### Deprecated

- **Deprecated:** `--t-s-*` for spacing. Use `--t-space-2xs` to `--t-space-3xl`.
  The aliases are removed in a later minor release.
```

**Checked by** `src/changelog.spec.ts`: every bullet in `CHANGELOG.md` must name a
component, a token, a theme attribute, a stylesheet or a package in a code span.
