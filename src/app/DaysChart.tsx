import { useState } from "react";
import type { Stats, Verdict } from "./api";
import { count, VERDICT } from "./parts";
import { addDays, dayName } from "./period";

// Bottom to top. The colours were checked for colour-blind readers in this order.
const SERIES: Verdict[] = ["passed", "unverified", "corrected", "blocked"];

/** A round, even number at or above the largest day, so that half of it is whole too. */
function top(n: number) {
  const step = 10 ** Math.floor(Math.log10(Math.max(n, 1)));
  return Math.max(4, [2, 4, 6, 10].map((k) => k * step).find((v) => v >= n)!);
}

/** Checks per day, stacked by decision. The same numbers are in the table. */
export function DaysChart({ days, from, to }: { days: Stats["days"]; from: Date; to: Date }) {
  const [table, setTable] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const all: { date: Date; n: Record<Verdict, number>; total: number }[] = [];
  for (let d = from; d < to; d = addDays(d, 1)) {
    const row = days.find((x) => x.day === dayName(d));
    const n = Object.fromEntries(SERIES.map((v) => [v, Number(row?.[v] || 0)])) as Record<Verdict, number>;
    all.push({ date: d, n, total: SERIES.reduce((a, v) => a + n[v], 0) });
  }
  const max = top(Math.max(...all.map((d) => d.total)));
  const label = (d: Date) => d.toLocaleDateString([], { day: "numeric", month: "short" });
  const every = Math.ceil(all.length / 7);
  const shown = open !== null ? all[open] : null;

  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Checks per day</h2>
        <button type="button" className="btn-text" aria-pressed={table} onClick={() => setTable(!table)}>{table ? "Show as a chart" : "Show as a table"}</button>
      </div>
      {table ? (
        <div className="table-wrap tall">
          <table>
            <thead><tr><th>Day</th>{SERIES.map((v) => <th key={v} className="num">{VERDICT[v]}</th>)}<th className="num">Total</th></tr></thead>
            <tbody>{[...all].reverse().map((d) => <tr key={+d.date}><td>{label(d.date)}</td>{SERIES.map((v) => <td key={v} className="num">{count(d.n[v])}</td>)}<td className="num">{count(d.total)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <>
          <ul className="legend">{SERIES.map((v) => <li key={v}><i className={`c-${v}`} />{VERDICT[v]}</li>)}</ul>
          <div className="chart" onPointerLeave={() => setOpen(null)}>
            <div className="chart-y" aria-hidden="true">{[max, max / 2, 0].map((v) => <span key={v}>{count(v)}</span>)}</div>
            <div className="chart-plot">
              {all.map((d, i) => (
                <button key={+d.date} type="button" className="bar" onPointerEnter={() => setOpen(i)} onFocus={() => setOpen(i)} onBlur={() => setOpen(null)}
                  aria-label={`${label(d.date)}: ${d.total} checks. ${SERIES.filter((v) => d.n[v]).map((v) => `${d.n[v]} ${VERDICT[v].toLowerCase()}`).join(", ")}`}>
                  <span className="bar-in" style={{ height: `${(d.total / max) * 100}%` }}>
                    {[...SERIES].reverse().filter((v) => d.n[v]).map((v) => <i key={v} className={`c-${v}`} style={{ flexGrow: d.n[v] }} />)}
                  </span>
                </button>
              ))}
              {shown && (
                <div className="tip" style={open! < all.length / 2 ? { left: `${((open! + 1) / all.length) * 100}%` } : { right: `${(1 - open! / all.length) * 100}%` }}>
                  <strong>{label(shown.date)}</strong>
                  {[...SERIES].reverse().map((v) => <span key={v}><i className={`c-${v}`} /><b>{count(shown.n[v])}</b>{VERDICT[v]}</span>)}
                </div>
              )}
            </div>
            <div className="chart-x" aria-hidden="true">{all.map((d, i) => <span key={+d.date}>{i % every === 0 ? label(d.date) : ""}</span>)}</div>
          </div>
        </>
      )}
    </section>
  );
}
