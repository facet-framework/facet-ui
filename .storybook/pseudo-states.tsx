import { useLayoutEffect, useRef, type ReactNode } from "react";

/** The pointer and focus states a story can show without a real pointer or focus. */
export type PseudoState = "hover" | "active" | "focus" | "focus-visible" | "focus-within";

const pseudoClass = /:(hover|active|focus-visible|focus-within|focus)(?![-\w])/g;
const namesPseudoClass = /:(hover|active|focus-visible|focus-within|focus)(?![-\w])/;
const marker = "data-pseudo-states";

/**
 * Copies every style rule that names `:hover`, `:active` or a focus pseudo-class, with the
 * pseudo-class replaced by a `[data-pseudo-…]` attribute, so a story can show that state on
 * an element by setting the attribute. The visual regression cannot move a pointer over
 * forty elements at once; the copies make every state a still picture of the real rules.
 */
function installPseudoStates() {
  if (document.documentElement.hasAttribute(marker)) return;
  document.documentElement.setAttribute(marker, "");
  const copy = (list: CSSRuleList, insert: (text: string, index: number) => void) => {
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const rule = list[i];
      if (rule instanceof CSSStyleRule) {
        if (!namesPseudoClass.test(rule.selectorText)) continue;
        const selector = rule.selectorText.replace(pseudoClass, "[data-pseudo-$1]");
        insert(`${selector} { ${rule.style.cssText} }`, i + 1);
      } else if ("cssRules" in rule && "insertRule" in rule) {
        const group = rule as CSSGroupingRule;
        copy(group.cssRules, (text, index) => group.insertRule(text, index));
      }
    }
  };
  for (const sheet of Array.from(document.styleSheets)) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    copy(rules, (text, index) => sheet.insertRule(text, index));
  }
}

export type StateColumn = {
  label: string;
  /** Pseudo-classes the cell shows on its target. */
  pseudo?: PseudoState[];
  /** Attributes set on the target, such as `aria-disabled` or `aria-busy`. */
  attrs?: Record<string, string>;
};

export type StateRow = {
  label: string;
  /** The element that takes the state; the cell's first element when omitted. */
  target?: string;
  /** The component in one column; it receives the column's label. */
  render: (state: string) => ReactNode;
  /** Columns that do not apply to this component stay empty. */
  skip?: string[];
};

function StateCell({ row, column }: { row: StateRow; column: StateColumn }) {
  const ref = useRef<HTMLDivElement>(null);
  const skipped = row.skip?.includes(column.label) ?? false;
  useLayoutEffect(() => {
    installPseudoStates();
    if (skipped) return;
    const cell = ref.current;
    const target = row.target
      ? cell?.querySelector(row.target)
      : (cell?.firstElementChild ?? undefined);
    if (!target) throw new Error(`No ${row.target ?? "element"} in the ${row.label} cell.`);
    for (const state of column.pseudo ?? []) target.setAttribute(`data-pseudo-${state}`, "");
    for (const [name, value] of Object.entries(column.attrs ?? {})) {
      target.setAttribute(name, value);
    }
  }, [row, column, skipped]);
  return <div ref={ref}>{skipped ? null : row.render(column.label)}</div>;
}

/** A grid of one component family: a row per component, a column per state. */
export function StateMatrix({
  rows,
  columns,
  wide,
}: {
  rows: StateRow[];
  columns: StateColumn[];
  /** Cells share the width, for rows and items that fill their container. */
  wide?: boolean;
}) {
  return (
    <div
      role="presentation"
      style={{
        display: "grid",
        gridTemplateColumns: `max-content repeat(${columns.length}, ${wide ? "minmax(0, 1fr)" : "max-content"})`,
        alignItems: "center",
        gap: "16px 12px",
      }}
    >
      <span />
      {columns.map((column) => (
        <span key={column.label} className="t-meta">
          {column.label}
        </span>
      ))}
      {rows.map((row) => (
        <Row key={row.label} row={row} columns={columns} />
      ))}
    </div>
  );
}

function Row({ row, columns }: { row: StateRow; columns: StateColumn[] }) {
  return (
    <>
      <span className="t-label">{row.label}</span>
      {columns.map((column) => (
        <StateCell key={column.label} row={row} column={column} />
      ))}
    </>
  );
}
