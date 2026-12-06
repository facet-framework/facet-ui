# Application conformance reports

Run `pnpm conformance <path>` from the UI workspace to print a Markdown summary.
Use `--json <file>` for per-file counts, findings, and parse diagnostics. Use
`--md <file>` to save the summary. Both flags can be used together. Paths in the
report are relative to the scanned directory. Running the command leaves the
application source untouched.

Coverage measures statically readable values in CSS and JavaScript or TypeScript
inline styles. It counts declarations containing a role, another custom property
reference, or a concrete design value. It counts colour, size, spacing, radius,
shadow, duration, and z-index. Keywords such as `auto` and `currentColor`, fluid
percentages, and zero lengths or durations alone do not enter the measure. A numeric
`z-index` of zero still enters it. A shorthand can contribute to several category
counts. The overall count uses each declaration once and gives credit when it uses a
known role in every category it contributes to. A declaration can have role coverage
and also contain raw values, for example in a fallback. A group without eligible
declarations has a JSON ratio of `null` and a dash in Markdown.

Findings count occurrences of raw values, primitive tokens, deprecated tokens, and
deprecated component imports, uses, or props. Static colour literals found outside
recognized inline styles are included as findings, as in the design audit. The
deprecation inventories come from the current UI workspace build. A custom property
declared by the scanned app is excluded from deprecated-token findings throughout
that app. Dependency, vendor, build, test, and Storybook sources are skipped. HTML,
runtime-computed styles, and token names assembled at runtime are outside the scan.
Read parse diagnostics before comparing totals. An unparseable file contributes no
findings.

A successful scan exits with code 0. With `--max-deviations N`, it writes the reports
and exits with code 1 when the total findings exceed `N`. Invalid arguments and I/O
errors exit with code 2. Coverage and parse diagnostics are reported separately from
the deviation limit.
