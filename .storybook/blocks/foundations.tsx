import { type CSSProperties, Fragment, type ReactNode, useEffect, useState } from "react";
import {
  containerQueries,
  containers,
  breakpoints,
  mediaQueries,
} from "../../packages/design-tokens/dist/tokens.js";
import {
  Badge,
  Button,
  DataTable,
  Grid,
  Metric,
  Pagination,
  Row,
  Segment,
  Stack,
  Text,
  type Column,
} from "../../src/facet";
import { TokenName, TokenValue } from "./Specimen";
import {
  contrast,
  forcedColors,
  type ContrastPair,
  type Mode,
  modes,
  pixels,
  type PublicToken,
  token,
  tokensNamed,
  valueOf,
} from "./tokens";

/* Every block below draws a role with the role itself and labels it with the value from the
   token build, so neither the picture nor the number can drift from the CSS. */

const v = (name: string) => `var(${name})`;

/** How a colour role is best shown: as ink, as a line, as a ring or as a fill. */
function colourShape(entry: PublicToken): "ink" | "on-fill" | "line" | "ring" | "fill" {
  if (entry.name === "--t-fg-on-fill") return "on-fill";
  if (entry.group === "text" || entry.name.endsWith("-text")) return "ink";
  if (entry.name.startsWith("--t-border-")) return "line";
  if (entry.name === "--t-focus-ring") return "ring";
  return "fill";
}

function ColourSample({ entry }: { entry: PublicToken }) {
  const shape = colourShape(entry);
  if (shape === "ink") {
    return (
      <span className="facet-colour__ink" style={{ color: v(entry.name) }}>
        Aa
      </span>
    );
  }
  if (shape === "on-fill") {
    return (
      <span
        className="facet-colour__fill facet-colour__ink facet-colour__fill--ink"
        style={{ background: v("--t-intent-signal"), color: v(entry.name) }}
      >
        Aa
      </span>
    );
  }
  const style: CSSProperties =
    shape === "line"
      ? { border: `${v("--t-size-rule")} solid ${v(entry.name)}` }
      : shape === "ring"
        ? {
            outline: `${v("--t-focus-ring-width")} solid ${v(entry.name)}`,
            outlineOffset: v("--t-focus-ring-offset"),
            margin: v("--t-space-xs"),
          }
        : { background: v(entry.name) };
  return <span className="facet-colour__fill" style={style} />;
}

/** One colour role, painted in a scope of each mode, with both values and its meaning. */
export function ColourRole({ name }: { name: string }) {
  const entry = token(name);
  return (
    <figure className="facet-colour">
      <div className="facet-colour__modes">
        {modes.map((mode) => (
          <div key={mode} className="facet-colour__mode" data-t-theme="facet" data-t-mode={mode}>
            <ColourSample entry={entry} />
            <span className="facet-colour__mode-name">{mode}</span>
          </div>
        ))}
      </div>
      <figcaption className="facet-colour__text">
        <TokenName>{entry.name}</TokenName>
        <Text as="span" variant="meta" className="facet-colour__about">
          {entry.description}
        </Text>
        {modes.map((mode) => (
          <TokenValue key={mode}>{`${mode} ${entry.values[mode]}`}</TokenValue>
        ))}
      </figcaption>
    </figure>
  );
}

/** Colour roles side by side; pass the names in reading order, or a prefix. */
export function ColourRoles({ names, prefix }: { names?: string[]; prefix?: string }) {
  const list = names ?? tokensNamed(prefix ?? "").map((entry) => entry.name);
  return (
    <div className="facet-colours sb-unstyled">
      {list.map((name) => (
        <ColourRole key={name} name={name} />
      ))}
    </div>
  );
}

const typeRoles = [
  ["figure", "1,284"],
  ["display", "Thirty records"],
  ["title", "The title of a page"],
  ["heading", "The heading of a section"],
  ["body", "Running text, the size to read a paragraph in."],
  ["base", "Controls, lists and the chrome of the application."],
  ["meta", "Updated two days ago"],
] as const;

/** The seven type roles, each set in its own class, with size and line height from the build. */
export function TypeScale() {
  return (
    <ul className="facet-type sb-unstyled">
      {typeRoles.map(([role, sample]) => {
        const size = valueOf(`--t-text-${role}-size`);
        return (
          <li key={role} className="facet-type__row">
            <span className="facet-colour__text">
              <TokenName>{`t-text-${role}`}</TokenName>
              <TokenValue>{`${pixels(size)} / ${valueOf(`--t-text-${role}-line`)}`}</TokenValue>
            </span>
            <span className={`facet-type__sample t-text t-text-${role}`}>{sample}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** The two families and three weights, each set in itself. */
export function FontScale() {
  const weights = tokensNamed("--t-font-weight-");
  return (
    <ul className="facet-type sb-unstyled">
      {(["--t-font-sans", "--t-font-mono"] as const).map((name) => (
        <li key={name} className="facet-type__row">
          <span className="facet-colour__text">
            <TokenName>{name}</TokenName>
            <TokenValue>{valueOf(name).split(",")[0]}</TokenValue>
          </span>
          <span className="facet-type__sample t-text t-text-body" style={{ fontFamily: v(name) }}>
            {name.endsWith("mono")
              ? "adr-0007 · src/facet · 0123456789"
              : "Sans sets every sentence."}
          </span>
        </li>
      ))}
      {weights.map((entry) => (
        <li key={entry.name} className="facet-type__row">
          <span className="facet-colour__text">
            <TokenName>{entry.name}</TokenName>
            <TokenValue>{valueOf(entry.name)}</TokenValue>
          </span>
          <span
            className="facet-type__sample t-text t-text-heading"
            style={{ fontWeight: v(entry.name) }}
          >
            {entry.description}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** A scale as rows: the role, its value, and the value drawn. */
function ScaleRows({
  entries,
  draw,
}: {
  entries: PublicToken[];
  draw: (name: string) => ReactNode;
}) {
  return (
    <ul className="facet-scale sb-unstyled">
      {entries.map((entry) => (
        <li key={entry.name} className="facet-scale__row">
          <TokenName>{entry.name}</TokenName>
          <TokenValue>{valueOf(entry.name)}</TokenValue>
          <span className="facet-scale__shape">{draw(entry.name)}</span>
        </li>
      ))}
    </ul>
  );
}

/** The eight space steps, each drawn as the gap between two blocks. */
export function SpaceScale() {
  return (
    <ScaleRows
      entries={tokensNamed("--t-space-")}
      draw={(name) => (
        <span className="facet-space-pair" style={{ gap: v(name) }}>
          <span className="facet-space-bar" />
          <span className="facet-space-bar" />
        </span>
      )}
    />
  );
}

/** The four radius roles on a raised tile each. */
export function RadiusScale() {
  return (
    <div className="facet-tiles sb-unstyled">
      {tokensNamed("--t-radius-").map((entry) => (
        <figure key={entry.name} className="facet-tile">
          <span className="facet-tile__shape" style={{ borderRadius: v(entry.name) }} />
          <TokenName>{entry.name}</TokenName>
          <TokenValue>{valueOf(entry.name)}</TokenValue>
        </figure>
      ))}
    </div>
  );
}

/** The two line widths and the focus ring, each drawn at its width. */
export function LineScale() {
  return (
    <div className="facet-tiles sb-unstyled">
      {tokensNamed("--t-size-").map((entry) => (
        <figure key={entry.name} className="facet-tile">
          <span
            className="facet-tile__shape facet-tile__shape--outline"
            style={{ borderWidth: v(entry.name), borderRadius: v("--t-radius-panel") }}
          />
          <TokenName>{entry.name}</TokenName>
          <TokenValue>{valueOf(entry.name)}</TokenValue>
        </figure>
      ))}
      <figure className="facet-tile">
        <span className="facet-tile__shape facet-tile__shape--focus" />
        <TokenName>--t-focus-ring-width</TokenName>
        <TokenValue>{`${valueOf("--t-focus-ring-width")}, offset ${valueOf("--t-focus-ring-offset")}`}</TokenValue>
      </figure>
    </div>
  );
}

/** The three elevations on the ground, and the scrim. */
export function ShadowScale() {
  return (
    <div className="facet-tile__stage sb-unstyled">
      <div className="facet-tiles">
        {tokensNamed("--t-shadow-").map((entry) => (
          <figure key={entry.name} className="facet-tile">
            <span
              className="facet-tile__shape facet-tile__shape--lifted"
              style={{ boxShadow: v(entry.name) }}
            />
            <TokenName>{entry.name}</TokenName>
            <Text as="span" variant="meta" tone="secondary">
              {entry.description}
            </Text>
          </figure>
        ))}
        <figure className="facet-tile">
          <span
            className="facet-tile__shape facet-tile__shape--lifted"
            style={{ background: v("--t-overlay-scrim") }}
          />
          <TokenName>--t-overlay-scrim</TokenName>
          <Text as="span" variant="meta" tone="secondary">
            {token("--t-overlay-scrim").description}
          </Text>
        </figure>
      </div>
    </div>
  );
}

/** The five layers, stacked in the order of their z-index roles. */
export function LayerStack() {
  const layers = tokensNamed("--t-layer-");
  return (
    <div className="facet-layers sb-unstyled" aria-label="Layers from raised to toast">
      {layers.map((entry, index) => (
        <div
          key={entry.name}
          className="facet-layer"
          style={{
            zIndex: v(entry.name),
            insetBlockStart: `calc(${index} * ${v("--t-space-2xl")} + ${v("--t-space-sm")})`,
            insetInlineStart: `${index * 8}%`,
          }}
        >
          <Row gap={2}>
            <TokenName>{entry.name}</TokenName>
            <TokenValue>{valueOf(entry.name)}</TokenValue>
          </Row>
        </div>
      ))}
    </div>
  );
}

function useReducedMotion() {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setReduced(list.matches);
    list.addEventListener("change", update);
    return () => list.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** The durations and curves: press Play and each dot travels its track. */
export function MotionScale() {
  const [moved, setMoved] = useState(false);
  const reduced = useReducedMotion();
  const tracks = [
    ...tokensNamed("--t-motion-duration-").map((entry) => ({
      name: entry.name,
      duration: entry.name,
      ease: "--t-motion-ease-out",
    })),
    ...tokensNamed("--t-motion-ease-").map((entry) => ({
      name: entry.name,
      duration: "--t-motion-duration-move",
      ease: entry.name,
    })),
  ];
  return (
    <div className="sb-unstyled">
      <Row gap={3} wrap className="facet-motion-bar">
        <Button icon={moved ? "back" : "play"} onClick={() => setMoved((value) => !value)}>
          {moved ? "Back" : "Play"}
        </Button>
        <Text variant="meta" tone="muted" role="status">
          {reduced
            ? "Reduced motion is on: the dots move without a transition."
            : "Reduced motion is off."}
        </Text>
      </Row>
      <ul className="facet-scale">
        {tracks.map((track) => (
          <li key={track.name} className="facet-scale__row">
            <TokenName>{track.name}</TokenName>
            <TokenValue>{valueOf(track.name).replace(/^cubic-bezier/, "bezier")}</TokenValue>
            <span className="facet-scale__shape facet-motion-track">
              <span
                className="facet-motion-dot"
                data-moved={moved}
                style={{
                  transitionDuration: v(track.duration),
                  transitionTimingFunction: v(track.ease),
                }}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Widths drawn to one scale, from zero to the widest value shown. */
function WidthRows({ rows }: { rows: { name: string; value: string; width: number }[] }) {
  const most = Math.max(...rows.map((row) => row.width));
  return (
    <ul className="facet-scale sb-unstyled">
      {rows.map((row) => (
        <li key={row.name} className="facet-scale__row">
          <TokenName>{row.name}</TokenName>
          <TokenValue>{row.value}</TokenValue>
          <span className="facet-scale__shape">
            <span className="facet-width" style={{ inlineSize: `${(row.width / most) * 100}%` }} />
          </span>
        </li>
      ))}
    </ul>
  );
}

/** The two breakpoints and the media queries the token package exports for them. */
export function BreakpointScale() {
  return (
    <>
      <WidthRows
        rows={Object.entries(breakpoints).map(([name, width]) => ({
          name: `breakpoints.${name}`,
          value: `${width}px`,
          width,
        }))}
      />
      <QueryTable queries={mediaQueries} prefix="mediaQueries" />
    </>
  );
}

/** The content widths and the container classes. */
export function LayoutScale() {
  const widths = tokensNamed("--t-layout-width-");
  return (
    <WidthRows
      rows={widths.map((entry) => ({
        name: entry.name,
        value: valueOf(entry.name),
        width: Number.parseFloat(valueOf(entry.name)),
      }))}
    />
  );
}

export function ContainerScale() {
  return (
    <>
      <WidthRows
        rows={Object.entries(containers).map(([name, width]) => ({
          name: `containers.${name}`,
          value: `${width}px`,
          width,
        }))}
      />
      <QueryTable queries={containerQueries} prefix="containerQueries" />
    </>
  );
}

type Query = { name: string; query: string };

function QueryTable({ queries, prefix }: { queries: Record<string, string>; prefix: string }) {
  const rows: Query[] = Object.entries(queries).map(([name, query]) => ({ name, query }));
  const columns: Column<Query>[] = [
    {
      key: "name",
      label: "Export",
      render: (row) => <TokenName>{`${prefix}.${row.name}`}</TokenName>,
    },
    { key: "query", label: "Query", render: (row) => <TokenValue>{row.query}</TokenValue> },
  ];
  return (
    <div className="facet-table-block">
      <DataTable label={prefix} columns={columns} rows={rows} rowKey={(row) => row.name} dense />
    </div>
  );
}

const ratio = (value: number) => `${value.toFixed(2)}:1`;

/** A small fill in a mode's scope, painted by a role. */
export function ModeSwatch({ name, mode }: { name: string; mode: Mode }) {
  return (
    <span className="facet-swatch" data-t-theme="facet" data-t-mode={mode}>
      <span style={{ background: v(name) }} />
    </span>
  );
}

/**
 * The contrast report of the token build: the totals, and every measured pair of the chosen mode,
 * a page at a time.
 */
export function ContrastReport() {
  const [mode, setMode] = useState<Mode>("dark");
  const [page, setPage] = useState(1);
  const size = 25;
  const pairs = contrast.sets[mode].pairs;
  const at = Math.min(page, Math.max(1, Math.ceil(pairs.length / size)));
  const columns: Column<ContrastPair>[] = [
    {
      key: "foreground",
      label: "Foreground",
      render: (p) => <TokenName>{p.foreground}</TokenName>,
    },
    {
      key: "background",
      label: "Background",
      render: (p) =>
        p.background.split(" over ").map((name, index) => (
          <Fragment key={name}>
            {index ? " over " : null}
            <TokenName>{name}</TokenName>
          </Fragment>
        )),
    },
    { key: "wcag", label: "Ratio", numeric: true, render: (p) => ratio(p.wcag) },
    {
      key: "result",
      label: "Result",
      render: (p) => <Badge tone={p.pass ? "ok" : "bad"}>{p.pass ? "Pass" : "Fail"}</Badge>,
    },
  ];
  return (
    <Stack gap={4} className="facet-table-block sb-unstyled">
      <Grid min={160} gap={3}>
        <Metric label="Pairs checked" value={contrast.summary.checked} />
        <Metric
          label="Pairs failed"
          value={contrast.summary.failed}
          tone={contrast.summary.failed ? "bad" : "ok"}
        />
        <Metric label="Text target" value={contrast.targets.text} unit=":1" />
        <Metric label="Non-text target" value={contrast.targets["non-text"]} unit=":1" />
      </Grid>
      <Segment
        label="Mode"
        value={mode}
        onValueChange={(next) => {
          setMode(next);
          setPage(1);
        }}
        options={modes.map((value) => ({ value, label: value === "dark" ? "Dark" : "Light" }))}
      />
      <DataTable
        label={`Contrast pairs, ${mode}`}
        columns={columns}
        rows={pairs.slice((at - 1) * size, at * size)}
        rowKey={(p) => `${p.group}|${p.foreground}|${p.background}`}
        dense
      />
      <Pagination page={at} pageSize={size} total={pairs.length} onPageChange={setPage} />
    </Stack>
  );
}

type Forced = (typeof forcedColors)[number];

/** The system colour each public role becomes under forced colours. */
export function ForcedColorsTable() {
  const columns: Column<Forced>[] = [
    { key: "name", label: "Role", render: (row) => <TokenName>{row.name}</TokenName> },
    { key: "value", label: "System colour", render: (row) => <TokenValue>{row.value}</TokenValue> },
    {
      key: "description",
      label: "Why",
      hideOnMobile: true,
      render: (row) => row.description,
    },
  ];
  return (
    <div className="facet-table-block sb-unstyled">
      <DataTable
        label="Roles under forced colours"
        columns={columns}
        rows={forcedColors}
        rowKey={(row) => row.name}
        dense
      />
    </div>
  );
}
