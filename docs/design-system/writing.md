# Writing rules and terms

Every FACET surface speaks the same language: same tone, same words for the same thing,
same shape for an error or an empty state. These rules are derived from what the product
already does. The examples are real strings from the facet-ui dictionaries
(`src/facet/i18n/en.ts`, `de.ts`) and Atlas (`frontend/src/i18n/locales/`). They
elaborate principle 5 ("The product names; it does not explain") in
[principles.md](./principles.md).

Checked by `src/facet/i18n/no-design-prose.spec.ts` (no explanatory prose in either
dictionary) and by the term list below (consistent translation, same spec folder:
`src/facet/i18n/terms.spec.ts`).

## 1. Tone

- Plain and short. One fact per sentence, present tense, active voice.
- Neutral and factual. No exclamation marks, no jokes, no "Oops", no "please".
- The product names what is the case. It never blames the reader and never apologises.
- English is the source language; German is a translation of meaning, not a word-for-word
  copy. Formal address is avoided by wording the text as a state or an infinitive, not as
  a polite request to the reader.
- Technical names (`proves:`, `HEAD`, file paths, commit ids) stay as they are, in code
  style, in both languages.

| Good                           | Bad                                        |
| ------------------------------ | ------------------------------------------ |
| `Nothing open.`                | `Great news, there is nothing left to do!` |
| `Unknown error while reading.` | `Oops, something went wrong.`              |
| `No drift`                     | `You have no drift, well done`             |

## 2. Labels

- A button or menu item names the action with a verb: `Remove`, `Reset filters`,
  `Save decision`, `Create the first record`. The label says what happens, not where the
  reader goes ("Ok", "Yes", "Submit" and "Click here" are not labels).
- Sentence case everywhere: only the first word and proper names are capitalised
  (`Previous page`, not `Previous Page`). German keeps its noun capitals (see `de.ts`).
- No trailing full stop on a label, a tab, a heading or a column header. A full sentence in
  running text ends with one.
- A label that is a value or a state, not an action, is a noun or an adjective:
  `Drift`, `Overview`, `not measured`.
- Short inline forms (cells, badges, chart captions) may be lower case where they continue
  a value: `not measured`, `none`, `new`.
- An icon-only control still has a visible-text equivalent as its accessible name, written
  by the same rules (`Close`, `Menu`).
- Cut to the word that carries meaning: `Pages`, not `Page navigation`.

| Good            | Bad                                       |
| --------------- | ----------------------------------------- |
| `Reset filters` | `Click here to reset all of your filters` |
| `Try again`     | `OK`                                      |
| `Previous page` | `Previous Page.`                          |

## 3. Error messages

An error says what happened and what the reader can do about it, in that order, in one or
two short sentences. Where no action exists, it says only what happened.

- State what failed, in the reader's terms: `Atlas could not read the records`, not
  `Error 500`.
- Give the next step as a button or a hint next to it: `Try again`, `Reconnect`, `Reset
filters`. The retry action is always a control, not a sentence that asks the reader to
  retry.
- Add the reason when it is known and useful, after the fact, separated by a colon:
  `The wiki repository could not be read: {{reason}}`. Never invent a reason.
- Name the state in one or two words in a compact place: `Does not load`,
  `No permission`, `Disconnected`.
- The unknown case is stated plainly: `Unknown error while reading.`
- No codes or stack traces in the visible text; they belong in a details area, in code
  style.
- A missing right is `No permission`, not `Access denied!`; a missing value is `not
measured`, never an error.

| Good                                             | Bad                                                                |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| `The proposal could not be created.`             | `Failed.`                                                          |
| `Atlas cannot answer right now` + `Try again`    | `Something went wrong, please try again later or contact support.` |
| `Sessions do not load · Sync failed. Try again.` | `Error!`                                                           |

## 4. Confirmations and destructive actions

- A destructive action is never one press. Either it is undoable (toast with `Undo`, see
  below) or it needs a second, deliberate press.
- Two-press confirmation (`ConfirmButton`): the button keeps the action verb at rest, then
  re-labels to `Confirm: <label>` while armed (German: see the `ConfirmButton` key in `de.ts`). The label
  names the action again so the reader knows what they confirm. No dialog with
  "Are you sure?" and no question mark.
- Escape or moving away disarms; the text for this lives in one help line
  (`Press twice. Escape or moving away disarms.`).
- Success is a short past-tense or state word: `Done`, `Confirmed.`, `Saved`, `Undone`.
  Nothing more: no "successfully", no repetition of what the reader just did.
- When an action cannot be undone, the confirmation says so: `Cannot be undone`. When it
  can, the toast offers `Undo` for a limited window; afterwards the toast shows `Undone`
  and leaves.
- A destructive label names the object, not only the verb, where several objects are
  near: `Delete board`, `Clear history`, `Remove in the terminal`.
- The same pattern holds in German. A confirm question that names the count is fine
  (`Really delete 3?`); a free-text warning is not.

| Good                                              | Bad                                                                  |
| ------------------------------------------------- | -------------------------------------------------------------------- |
| `Delete board` → `Confirm: Delete board` → `Done` | `Are you sure you want to delete this board? This cannot be undone.` |
| `Cannot be undone`                                | `Warning: this action is irreversible and permanent!`                |

## 5. Empty states

An empty state says what is empty, in the form of a statement, and offers the way to fill
it when there is one. It never explains why data is absent (principle 5).

- Name what is missing: `No matches for “{{query}}”`, `No record yet`, `No dated events`,
  `No drift`.
- Use `No <thing>` when a filter or a query produced nothing and `No <thing> yet` when the
  thing may still arrive. Use `Nothing open.` or `Nothing to show.` only where the
  surrounding heading already names the thing.
- A good empty state ends with the action: `Create the first record`,
  `Reset filters`, or a one-line hint (`Try fewer filters or another word.`).
- Zero is a result, absence of a measurement is not: `No drift` means measured and none.
  `Drift not measured` means no measurement (principle 4). The two never share a text.
- A list that is empty because of a filter says so and offers `Reset filters`.
- No apologies, no illustrations that need a caption, no "Looks like".

| Good                                             | Bad                                                 |
| ------------------------------------------------ | --------------------------------------------------- |
| `No matches for these filters` + `Reset filters` | `Nothing here, because the filters are too narrow.` |
| `No record yet` + `Create the first record`      | `Nothing here, because the register is empty.`      |
| `not measured`                                   | `0`                                                 |

## 6. Numbers, units, dates and times

All formatting goes through the active locale, never through hand-built strings.

**Numbers**

- Use `useText().number` (or `createText(locale).number`) for every number in text. It is
  `Intl.NumberFormat`: `12,345` in English, `12.345` in German.
- Interpolated numbers in `t(key, params)` are formatted the same way; pass the number,
  not a pre-formatted string.
- Counts with a noun use `plural(key, count)` with `.one`/`.other` keys, never `(s)`:
  `{{count}} record` / `{{count}} records`.
- A value that was not measured is `not measured` (a dash with an accessible name in a
  chart), never `0` and never blank. The same rule holds in every language.
- Ranges use an en dash without spaces for numbers (`1–20 of 143`) and the
  word `to` for dates (`{{first}} to {{last}}`).

**Units**

- A space before a unit that is a word or abbreviation: `8 s`, `12 min`, `4 MB`. A percent
  sign follows English (`42%`) and German (`42 %`) convention of its dictionary entry
  (`primitives.chart.percent`).
- No space before `°`. Use SI symbols, not words, in compact places; use the full word in
  sentences (`{{count}} days`).
- Relative durations are short and lower case: `{{count}} min ago`, `{{count}} h ago`,
  `{{count}} days ago`; the German forms are in `de.ts`.
- Name the unit of a chart (`events`, `records`), once, near the title.

**Dates and times**

- Format with `Intl.DateTimeFormat(locale, …)`, never with a literal pattern, so that
  `Jan 5, 2026` and `5. Jan. 2026` come from the locale and not from the code.
- A stored or transmitted date is ISO 8601 (`2026-11-29`, `2026-11-29T14:05:00Z`). The
  visible form is derived from it at the last step.
- Say which time zone. Where one product compares scans or runs, it shows them in UTC and
  says so (`14:05 UTC`, Atlas `runTime`) so the same run never has two times. A day
  bucket in a chart is a UTC day for the same reason.
- 24-hour clock in both languages in tools; no seconds unless they carry meaning.
- Use the relative form for events within the last day or so and an absolute date beyond;
  an absolute date is always available as the accessible name or tooltip.
- Months are abbreviated in the locale's own form, and never mixed with numeric dates in
  one view.

| Good                 | Bad                                                       |
| -------------------- | --------------------------------------------------------- |
| `1–20 of 143`        | `1 - 20 / 143`                                            |
| `{{count}} days ago` | `{{count}} day(s) ago`                                    |
| `14:05 UTC`          | `2:05pm` (no zone, a clock the other locale does not use) |
| `not measured`       | `0`                                                       |

## 7. No design explanations in the product

Visible text names a state, a label, a value or an available action. It does not justify
why something is shown, why something is absent or how a page is built.

- No "because", "so that", "therefore", "on purpose", "not shown", and the
  German equivalents of these connectives (the guard lists them).
- No notes to designers or maintainers ("This page is built from the registry").
- A legend that labels symbols is allowed. A sentence that tells the reader how to read
  the whole screen is not.
- Where an explanation helps, it goes into the documentation, the guide or the
  `title`/help of the single control it concerns, and it states what the control does.
- When the data is absent, show the state (`not measured`, `No drift`, `Disconnected`),
  not the story behind it.

| Good                                                     | Bad                                                                                                                            |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `Drift not measured.`                                    | `Drift is not shown, because the host does not report it.`                                                                     |
| `Whether the host collects data` is a state of the host. | `Whether the host collects, how long it keeps data and where it writes are not reported to Atlas, so they are not shown here.` |

The guard `no-design-prose.spec.ts` checks both dictionaries for characteristic
connectives. It cannot judge tone, so these rules and review still apply. An allowlist
entry needs the other meaning documented beside the key.

## 8. Term list

One word for one thing, in every surface. The English term is the key; the German
translation is in `src/facet/i18n/terms.ts` (`deTerms`). A term in that module that appears
as a whole dictionary value is checked by `src/facet/i18n/terms.spec.ts`.

The `Where` column names the dictionary that uses it: `ui` for facet-ui, `Atlas` for the
Atlas reader.

| English          | Where     | Note                                              |
| ---------------- | --------- | ------------------------------------------------- |
| Remove           | ui, Atlas | Takes an item out; the item may exist elsewhere.  |
| Close            | ui        | Closes a dialog or overlay.                       |
| Reset            | ui        | Back to defaults.                                 |
| Reset filters    | ui        |                                                   |
| Try again        | ui        | The retry control of a failed state.              |
| Reconnect        | ui        |                                                   |
| Undo             | ui        | Offered in a toast during the undo window.        |
| Undone           | ui        |                                                   |
| Done             | ui        |                                                   |
| Cannot be undone | ui        |                                                   |
| Loading          | ui        | A state in progress.                              |
| not measured     | ui, Atlas | Never `0`; see principle 4.                       |
| No permission    | ui        |                                                   |
| Disconnected     | ui        |                                                   |
| Menu             | ui        |                                                   |
| Navigation       | ui        |                                                   |
| History          | ui        |                                                   |
| Back             | ui        |                                                   |
| Forward          | ui        |                                                   |
| More             | ui        |                                                   |
| Less             | ui        |                                                   |
| Previous page    | ui        |                                                   |
| Next page        | ui        |                                                   |
| No match         | ui        |                                                   |
| Overview         | Atlas     | The overview of a product or area.                |
| Drift            | Atlas     | Code that moved away from its record.             |
| Scenario         | Atlas     | A behaviour a record describes and a test checks. |
| Scenarios        | Atlas     |                                                   |
| Feature          | Atlas     |                                                   |
| Features         | Atlas     |                                                   |
| Area             | Atlas     |                                                   |
| Anchor           | Atlas     | A marker in code that points at a record.         |
| Decisions        | Atlas     |                                                   |
| Glossary         | Atlas     |                                                   |
| Settings         | Atlas     |                                                   |
| Record           | Atlas     | The English word stays in the German dictionary.  |

Rules for the list:

- A new term is added to `deTerms` in the same change that adds it to a dictionary.
- A term never has two translations. If a German text needs another word, the list
  changes first, and the old uses change with it.
- Changing a term is a product decision, not a style choice.
