# Contributing to FACET UI

Open an issue for a reproducible defect or a small, concrete proposal. Include
the release version, expected behavior and a minimal synthetic example. Do not
include credentials, private repository contents or another project's records.
For vulnerabilities, follow [SECURITY.md](SECURITY.md).

Keep pull requests focused. Explain the behavior or responsibility being changed
and run the checks CI runs (`.github/workflows/ci.yml`) that your change
touches, at least:

Use Node.js 24 and pnpm 10.33.0. From a fresh clone:

```sh
pnpm install --frozen-lockfile
pnpm typecheck
pnpm lint
pnpm format:check
pnpm build
pnpm test:coverage --runInBand
npm pack --dry-run
```

Build before testing: the integration tests load the published CommonJS and ESM
entry points. Coverage must meet the thresholds in `jest.config.ts`.

`src/components/` contains presentational React components. `src/facet/` contains controls, collections, layouts and localization; `src/design-system/` contains tokens and typography. Stories and tests live beside their source.
The Storybook is the documentation: `pnpm storybook` serves it. Each exported component has one story file under `src/facet/stories/`, filed in a group of `.storybook/blocks/catalogue.ts`, and `parameters.facet` carries its guidance; a test fails when an export has no catalogue entry or story file. Foundations, tokens, patterns and the introduction are MDX pages in `.storybook/pages/`. `test/` supplies test utilities. `dist/` is generated and excluded from Git.

Use synthetic examples. Add regression coverage for behavior changes and preserve
public entry points. Run `pnpm format` before submitting, and `pnpm verify` runs all checks. Preserve third-party
notices and identify copied material and its upstream license.

This repository publishes curated releases. An accepted change may be integrated
with related work before the next tagged release; acceptance does not imply an
immediate package release. Maintainers review the final source and built artifacts
together.

Run the separate [Storybook visual regression check](test/visual-regression.md)
when a change affects rendered stories, styles or tokens.

## Proposing changes

A new component, token or role, a change to a component API and every deprecation
starts as a proposal: open an issue from the template "Proposal (RFC)". The proposal
states the problem, the design, the accessibility and mode behaviour and the effect on
existing users. The owner decides on product questions and records the decision in the
issue; the pull request then links it. Small fixes need no proposal.
[docs/design-system/governance.md](docs/design-system/governance.md) describes the flow,
the versioning rules for the design-system packages, the
deprecation period and the release process.

## Changelog

Every user-visible change adds a bullet to `## Unreleased` in `CHANGELOG.md`, under
`### Added`, `### Changed`, `### Deprecated`, `### Removed` or `### Fixed`. The bullet
names its component, token, theme attribute, stylesheet or package in a code span; a
test fails otherwise. Mark breaking changes with **Breaking:** and deprecations with
**Deprecated:**, and name the replacement. The format is in section 6 of the governance
document.

## Rights and contributor agreement

The current project license is **Apache-2.0**; see [LICENSE](LICENSE).
Contribute only work you have the right to submit. Preserve third-party notices
and identify third-party material and its license separately.

Before merge, each contributor must explicitly sign the exact version and
SHA-256 hash of the [FACET Contributor License Agreement](CLA.md), and Pascal
Malbranche or an authorized representative must accept it. Request private
signing instructions at <hello@facet-framework.com>. Do not publish signatures,
legal identities, contact details or employer authorization evidence in this
repository. A PR
checkbox, commit signature or Signed-off-by line does not replace this agreement.
If you submitted your first pull request before signing, include its repository,
pull request number and exact head commit in the signed record of Earlier
Contributions. Both parties must explicitly accept that coverage before merge.

You retain your copyright. The CLA grants Pascal Malbranche broad transferable
and sublicensable rights, including permission to relicense your contribution
under any terms, including proprietary or commercial terms. Future releases may
use different terms, including proprietary terms, for contributions covered by
the CLA. This does not change the license of an existing release.
Open-source rights already granted for earlier releases remain in force under
their existing terms. Third-party material keeps its own terms; the CLA grants
no rights you do not own or have authority to license. Obtain any necessary
employer or other rights holder authorization before submission.

## Agent-assisted contributions

A human contributor or authorized organization must hold the necessary rights
and sign the CLA. An automated agent cannot sign on your behalf or supply
employer authorization. Review generated changes, identify their sources and
licenses, and take responsibility for the submitted patch.

## Releases

The Release workflow verifies the reviewed `release/<version>` pull request
after squash merge to `main`. After approval of the `release` environment,
it tags the squash commit and publishes the attested package tarballs
and their checksums as one GitHub release. A manual Release run checks
and builds the packages as a dry run.

The npm workflow stages the verified tarballs from a published GitHub release
through trusted publishing. A maintainer approves `@facet-tools/design-tokens`
first and then the UI and lint packages at the same version on npmjs.com.
