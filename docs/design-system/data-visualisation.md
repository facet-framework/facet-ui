# Data visualisation

Charts read the same in every application. This document sets the rules; the chart
primitives follow them, and tests and the token build check them.

## Series colours

- A chart assigns categorical colours in order: `series-1` to `series-4`
  (`--t-series-1` … `--t-series-4`). A fifth category starts again at the first; a line
  chart draws lines five to eight dashed, so they still differ from the first four.
- People and agents take the same four colours (an avatar is a 24 % tint of its series
  colour with `fg-default` text).
- One measure is one colour. A single series uses `signal`. Intent colours (`ok`, `warn`,
  `plan`, `bad`) mean a state and are used only when a caller passes a part as a state
  (principle 1).
- Parts of a whole take the series colours too: `Distribution`, `ShareBar`, `Sunburst` and
  `Treemap` colour part `n` with `series-n`, never with shades of one colour. A treemap whose
  areas also carry a measure (`heat`) uses the signal colour as a sequential scale instead.
- Colour never carries a series alone. A legend, a direct label, or a value beside the mark
  names it. Under forced colours the series also differ by dash pattern, and the legend key of
  a line is a short stroke of that line with the same dashes. The parts of a
  `Distribution` take four fills (solid, hatched, striped, outlined) in the band and in their
  legend keys.

## Sequential scale

A sequential scale shows one measure that grows, such as a heatmap. It mixes the signal
colour into the ground at a rising share
(`color-mix(in oklch, var(--t-intent-signal) 40%, transparent)`), so in a dark mode a
higher level is lighter and in a light mode it is darker: the step away from the ground is
the value.

### What the build checks

`pnpm --filter @facet-tools/design-tokens build` fails when a series colour breaks one of
these rules, in both modes:

| Rule                                                                                 | Minimum |
| ------------------------------------------------------------------------------------ | ------- |
| Each series against `bg-ground`, `bg-surface` and `bg-raised` (WCAG 2.x, non-text)   | 3:1     |
| Axis labels (`chart-axis-label`) against the same backgrounds                        | 4.5:1   |
| Tooltip text on the tooltip surface                                                  | 4.5:1   |
| The not-measured outline and hatch (`chart-unmeasured`) against the same backgrounds | 3:1     |

Colour-vision distance is measured in OKLab after a Machado (2009) simulation at full
severity. The limits live in `seriesDistance` in
`packages/design-tokens/contrast.pairs.json`:

| Pair                              | Normal | Deutan | Protan | Tritan |
| --------------------------------- | ------ | ------ | ------ | ------ |
| Adjacent series (`n` and `n + 1`) | 0.10   | 0.08   | 0.08   | 0.08   |
| Any two of the four               | 0.08   | 0.05   | 0.05   | 0.03   |

- 0.02 is about one just-noticeable difference, so every pair is several steps apart.
- The limits sit just below today's lowest values (adjacent tritan 0.108, any pair tritan
  0.039). A change that moves two series closer fails the build and names the set, the two
  series and the vision.
- The report in `dist/contrast.json` lists every distance under `seriesDistance`.

## Axes, grid, labels and tooltip

One set of roles, used by every chart primitive:

| Role                     | Token                                          | Used for                                     |
| ------------------------ | ---------------------------------------------- | -------------------------------------------- |
| Tick labels, axis titles | `--t-chart-axis-label`                         | y ticks, x ticks, band scale                 |
| Axis line                | `--t-chart-axis-line`                          | the baseline of a histogram                  |
| Grid                     | `--t-chart-grid`                               | lines behind the data                        |
| Crosshair                | `--t-chart-crosshair`                          | the guide that follows the pointer           |
| Hairline width           | `--t-chart-grid-width`                         | grid, axis line, crosshair (`size-hairline`) |
| Data line width          | `--t-chart-mark-width`                         | lines (`size-rule`)                          |
| Tooltip                  | `--t-chart-tooltip-bg`, `--t-chart-tooltip-fg` | the inverse surface                          |
| Not measured             | `--t-chart-unmeasured`                         | outline and hatch of an unmeasured mark      |

- **Tick labels** use the meta text role (`--t-text-meta-size`), the mono family and
  tabular figures, through `t-chart-tick`, together with `t-chart-text` on SVG text. Digits
  line up so a scale reads as a column. Every label that marks a position on a scale is a
  tick label: y and x ticks, the band scale, and the month and weekday labels of the calendar
  heatmap.
- **Position.** A tick label sits on its grid line: it is placed at the line's value and
  centred on it, never spread over the axis. The plot keeps half a label of room above the top
  line and below the bottom one, so the end labels stay centred too.
- **Grid** lines are hairlines. They are decoration inside one surface and carry no
  information that is not also a label.
- **Tooltip** is the inverse surface with the caption role and tabular figures
  (`t-chart-tip`). It never holds the only copy of a value: every chart also gives its values
  as text or in a table for screen readers.
- Axis, grid, label and tooltip roles alias existing colour roles, so a theme changes them
  with the roles they point to.

## Not measured is not zero

This extends principle 4. A value that was not measured is its own visible state in every
chart.

- **Data API.** `null`, `undefined` and `NaN` all mean not measured (`isMeasured` in the
  primitives decides). `0` is a measurement. A chart never turns not measured into `0`, and
  never turns `0` into not measured.
- **Scales and totals.** A value that was not measured takes no part in the maximum, the
  axis range, the total or a share. A chart of one measured part and one unmeasured part
  gives the measured part the whole.
- **Look.** One hatch everywhere: thin diagonal lines in `chart-unmeasured` at a 4 px pitch,
  `t-chart-hatch` in HTML and the same pattern in SVG. It differs from an empty bar, from a
  thin bar of a small value and from a bar of zero.
- **Where.** In a series the hatch spans a gap from the last measured point to the next one,
  or to the edge of the chart when the series opens or closes with a gap. Each series hatches
  its own gaps.
- **Text beside, not on, the hatch.** Words never sit on the hatch. A mark that carries text
  keeps a plain ground with a dashed edge for its words, and the hatch stands where its value
  would be.
- **Words.** The state is named with the catalogue term (`primitives.meter.unmeasured`:
  "not measured") in the visible text, the accessible name, the tooltip and the table. A dash
  alone never carries it.
- **Forced colours.** Hatched marks get an outline in `GrayText`, so the state survives.

| Chart                  | Not measured looks like                                                                                                                                                                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Sparkline              | hatched from the last measured point to the next; a series with no value is a hatched strip with the words; name "not measured"                                                                                                                |
| BarChart               | hatched track instead of a fill; the value reads "not measured"                                                                                                                                                                                |
| LineChart              | each series hatches its gaps from its last measured point to its next, between the heights of those points; the legend says "not measured"; a series with no value is named "not measured" in the legend; the table and tooltip name every gap |
| BandChart              | hatched band instead of the span, no median or dots; "not measured" in place of the scale                                                                                                                                                      |
| CalendarHeatmap        | hatched cell, like its legend swatch; "n days not measured"                                                                                                                                                                                    |
| DateHistogram          | `unmeasured` periods are hatched columns over the full height, outside the scale and the total; a measured period without events is a column of zero                                                                                           |
| RingMeter, Meter       | dashed ring or striped track and a dash read as "not measured"                                                                                                                                                                                 |
| Metric                 | a dash read as "not measured"                                                                                                                                                                                                                  |
| Sunburst               | no arc; listed with a hatched swatch and "not measured"                                                                                                                                                                                        |
| Treemap                | no area; a cell in a strip under the areas with the name and "not measured", the hatch filling the rest                                                                                                                                        |
| Pyramid                | a layer with a dashed edge, the name and "not measured"; a hatch in place of the number; no share                                                                                                                                              |
| ShareBar, Distribution | no segment, a short hatched slot after the parts, outside the proportion; named "not measured"; a band without a measured part is hatched                                                                                                      |

## Checked by

- The token build (series contrast, colour-vision distance, chart role contrast).
- `packages/design-tokens/test/series.test.mjs`: the rules above, and that the build fails
  when a series colour breaks one.
- `src/facet/primitives/dataviz.spec.tsx`: every chart primitive renders the not-measured
  state, leaves it out of scales and totals, and still renders `0` as zero.
