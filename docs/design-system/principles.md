# Principles of the FACET Design System

Every principle below has a criterion. Design reviews use it to settle disagreements, and
the checks named under "Checked by" enforce it.

## 1. One colour, one statement

**What it means**

- Each intent colour says exactly one thing:
  - signal: interactive or open, where it continues
  - ok: successful or complete
  - warn: needs attention soon
  - plan: planned
  - bad: failed or overdue
- Neutral roles carry everything else.
- A state is never shown by colour alone. A word, an icon, weight or position always
  carries it as well.

**Criterion**

- No two intent roles share a meaning.
- No component uses an intent colour for decoration.
- Every intent-coloured element has a non-colour cue.

**Checked by**

- The role list in the token source.
- The accessibility contract of each component.
- The forced-colours run, where colour disappears and the state must still be
  readable.

## 2. Roles, not values

**What it means**

- An application asks for "muted text" or "the inset of a card", never for `#7b8496`
  or `12px`.
- Values live in one place, so a theme or a correction changes every product at once.

**Criterion**

- Application code contains no literal colour, length or duration outside token files.
- It reads no primitive token (`--t-ref-`).

**Checked by** `@facet-tools/stylelint-config` and the ESLint rules, and per
application by the conformance report.

## 3. Depth instead of borders

**What it means**

- Surfaces separate by ground, fill and shadow, in this order of depth:
  ground → surface → raised → float.
- Hairlines only divide inside one surface.

**Criterion**

- A surface and its parent differ in `bg-*` role and shadow tier.
- `border-*` roles appear only inside a surface, or as the outline of a control.

**Checked by** component review against the component's token list, and by visual
regression.

## 4. Unmeasured is not zero

**What it means**

- A number that was not measured shows as not measured: a dash with an accessible name.
  It never shows as `0` and never as an empty space.
- Absent and unmeasured are different states, and they look different.

**Criterion** every component that shows a number has an explicit `null` state, and a
test renders it.

**Checked by** the component tests. The [data visualisation rules](./data-visualisation.md)
extend this to charts: every chart primitive renders and tests the not-measured state.

## 5. The product names; it does not explain

**What it means**

- Visible text names a state, a label, a value or an available action.
- It never justifies why something is shown or how a page is built.
- A legend that labels symbols is allowed.

**Criterion** no explanatory phrases in shipped strings.

**Checked by** `src/facet/i18n/no-design-prose.spec.ts`, and by the writing guidelines
([writing.md](./writing.md)).

## 6. Motion never blocks input

**What it means**

- Motion is short (120–520 ms), shows where something comes from and can be
  interrupted.
- Nothing waits for a transition to end, and no element turns pointer events off
  while it moves.
- With reduced motion, durations collapse and nothing slides.

**Criterion**

- No `pointer-events: none` or disabled state tied to a running transition.
- Every duration comes from a `--t-motion-duration-*` role, which the
  reduced-motion media query shortens.

**Checked by** the lint rule against literal durations and the interaction tests
of the components that animate.

## 7. Accessible by contract

**What it means**

- Every component states its role, accessible name, keyboard behaviour, focus handling
  and announcements, and a test checks each statement.
- WCAG 2.2 AA is the floor. Contrast mode `more` raises text contrast to 7:1.

**Criterion**

- Every exported component has a contract and a test that checks it.
- Every declared colour pair meets its minimum in every theme.

**Checked by** the contrast step of the token build, axe and the keyboard tests
(`docs/accessibility.md`), and the forced-colours run.

## 8. Same task, same picture

**What it means**

- Two teams that build the same kind of page get the same layout, the same spacing and
  the same behaviour, because they start from the same template.
- Each area has one primary action, and emphasis has to be earned.

**Criterion**

- Each common page type has a template: app frame, list with detail, overview,
  settings.
- In two applications that use the same template, visual regression compares equal.

**Checked by** the page templates and visual regression.

## 9. Layout follows writing direction

Set the document or component scope's HTML `dir` attribute. Use inline and block
properties for layout and mirror inline motion, navigation symbols and selection
edges. Storybook's **Direction** toolbar previews both directions.

The library keeps physical coordinates where the data and geometry share an axis.

- Line charts keep the y-axis gutter and tick alignment at the physical left edge.
  Their x labels, missing bands and hover markers use the same coordinates as the SVG.
- Treemap tiles and the unmeasured strip follow the tiling algorithm's x/y coordinates.
- Tooltips use viewport coordinates from `getBoundingClientRect()`. The arrow's
  offset and translation use the same physical left origin.
- The replay example's playhead uses the physical time axis. The sticky-board
  example positions its world, notes and connectors in physical canvas coordinates.
- Mobile tab bars and toasts read the device's bottom safe-area inset.
- App glow and dot tiles, empty-state hatching, unmeasured meter dashes and chart
  hatching keep their local paint geometry. Media queries use the precompiled
  breakpoint values because custom properties are unavailable in media conditions.
