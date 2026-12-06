# Accessibility contract

WCAG 2.2 AA is proven, not claimed. Every component that the package exports has a
contract, and tests hold the component to it.

## The contract

`src/a11y/contracts.ts` holds one entry
per exported component of `@facet-tools/ui` and `@facet-tools/ui/primitives`, keyed
`<entry>:<export>` (`root:Menu`, `primitives:ButtonControl`):

| Field           | States                                                                                               |
| --------------- | ---------------------------------------------------------------------------------------------------- |
| `role`          | the ARIA role of the primary element, or `none` for a wrapper without semantics                      |
| `name`          | where the accessible name comes from (`content`, `label-prop`, `labelledby`, `native-label`, `none`) |
| `keyboard`      | every key interaction, each with an id (`arrows`, `ends`, `escape`, `trap`, ...)                     |
| `focus`         | the model: `none`, `native`, `roving`, `trap`, `return` or `slots`                                   |
| `announcements` | `none`, `status` or `alert`                                                                          |

## What checks it

- `src/a11y/contracts.spec.tsx` counts the exports of both entries and fails when one has no
  contract, no fixture, or when a contract lists a key interaction that no test presses (and the
  other way round). For each component it renders the fixture from `src/a11y/fixtures.tsx`
  and checks the role, the name, the focus model and the live region, runs axe-core with the WCAG 2.2
  A and AA rules, and presses the keys with `user-event`.
- `test/browser/keyboard.test.mjs` presses the keys of menus, dialogs and sheets, tabs, tables
  and selection controls in Chromium, on the pages of `src/a11y/scenarios.tsx`, and checks that the
  focus is visible.
- `test/browser/axe.test.mjs` runs axe-core with every rule, colour contrast and target size
  included, on every fixture in the FACET palette, light and dark, and on the open states of
  the overlays.

Run `pnpm test` for the jsdom part and `pnpm test:browser` for Chromium. The browser tests need a
Chromium: `pnpm exec playwright-core install chromium`, or `FACET_CHROMIUM=<path>`. A missing
browser fails the run.

## Adding a component

1. Export it. The counting test now fails.
2. Add its entry to `contracts.ts`; a key interaction without a test fails the counting test.
3. Add its fixture to `fixtures.tsx`, and a test for each key interaction to
   `contracts.spec.tsx` (a stateful page goes to `scenarios.tsx`, where the Chromium tests can use it).
