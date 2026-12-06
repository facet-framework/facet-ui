# Storybook visual regression

Use Node.js 24, pnpm 10.33.0 and Chrome for Testing Headless Shell
**156.0.8078.4** on Debian 12 x86-64. Set `CHROME_BIN` to the executable from
the [Linux download](https://storage.googleapis.com/chrome-for-testing-public/156.0.8078.4/linux64/chrome-headless-shell-linux64.zip)
if the browser is outside the local Chromium cache. The manual
[workflow](../.github/workflows/visual-regression.yml) lists the browser's
system libraries and fallback fonts. The Storybook build bundles IBM Plex
locally.

```sh
pnpm install --frozen-lockfile
pnpm test:visual
```

The run builds the Storybook once and serves it on loopback. It discovers stories
through the build's index and waits for Storybook to finish rendering each
story, including any play function and its accessibility test. A story whose
accessibility test is set to `error` and finds a violation fails the run with
the axe rules it broke. The FACET catalog covers dark and light, each with
normal colours and forced colours, through the **Mode** toolbar. The Storybook
exposes a **Direction** toolbar for every story; the runner stores RTL
baselines for FACET dark. The classic catalog holds the stories under
**Deprecated**: baselines for the default paper preview and forced colours,
and an RTL run that only checks for story errors. The docs catalog holds the MDX pages
(introduction, foundations, tokens, patterns and the overviews) in dark and light at the
desktop width, captured to the bottom of the page once the page and its inline stories have
rendered. The changelog changes with every entry and has no baseline.
Each exported story provides its displayed state. The run uses a 1280 × 900
viewport at 1×, with 390 × 844 for stories that select the mobile toolbar
viewport. Tall stories are captured to the bottom of the page at those widths.

The runner waits for fonts and images, freezes wall-clock time, seeds random
numbers, disables CSS motion and carets, and removes the skeleton shimmer
gradient while retaining the skeleton fill and shape. Pixelmatch uses a
per-pixel threshold of 0.03 and permits up to 12 changed pixels per image.
Dimension changes and missing or stale baselines fail the run. Mismatches
write actual and diff PNGs under the printed `visual-diffs/run-*/` directory.
Remove that directory once the images have been reviewed.

The stories under **Foundations/Interaction states** show hover, press and focus
without a pointer or keyboard focus. `.storybook/pseudo-states.tsx` copies every
style rule that names `:hover`, `:active`, `:focus`, `:focus-visible` or `:focus-within`
with the pseudo-class replaced by a `[data-pseudo-…]` attribute, and each cell of a state
matrix sets that attribute on its component. The pictures therefore show the real rules,
in both modes and with forced colours.

Review intentional changes against the current baselines before replacing them.

```sh
pnpm test:visual:update
pnpm test:visual
```

Commit the changed PNGs under `test/visual-baselines/`. The update replaces the
set after all screenshots succeed and removes stale PNGs. To regenerate only
the FACET RTL baselines and verify the PNG bytes of the existing LTR set, run

```sh
pnpm test:visual --update-rtl
pnpm test:visual --exact-ltr
```

```sh
pnpm test:visual --prove-regression
```

This command checks that the unmodified primary button story matches, then overrides
`--t-bg-ground` in the running preview and compares it against the same
baseline. An observed pixel regression writes the actual and diff images and
exits 1. Browser, build or control errors exit 2.

The GitHub workflow runs on manual dispatch.
