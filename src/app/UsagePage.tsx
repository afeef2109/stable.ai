import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getHealth, getStats, getUsage, listKeys, listLogs, type Usage } from "./api";
import { PROVIDER, share } from "./DashboardPage";
import { count, Load, seconds, useTitle, when } from "./parts";
import { range } from "./period";
import { useWorkspace } from "./workspace";

const LIMITS: [keyof Usage["today"], string][] = [
  ["answer", "Answers checked"], ["full", "Questions Stable answered itself"], ["extra", "Second opinions and checks of corrections"], ["fix", "Rewrites"], ["email", "Emails"],
];

export default function UsagePage() {
  useTitle("Usage and logs");
  const { place } = useWorkspace();
  const usage = useQuery({ queryKey: ["usage", place.id], queryFn: getUsage });
  const health = useQuery({ queryKey: ["health"], queryFn: getHealth, refetchInterval: 60_000 });
  const month = range("30");
  const stats = useQuery({ queryKey: ["stats", place.id, "usage"], queryFn: () => getStats(month.from, month.to) });
  return (
    <div className="col flow">
      <h1>Usage and logs</h1>
      <section className="panel">
        <h2>Plan and today’s limits</h2>
        <p>Early access: free, with daily limits. There is nothing to pay, and Stable has no card details of yours.</p>
        <Load query={usage}>
          {(u) => (
            <>
              <ul className="meters">
                {LIMITS.map(([k, label]) => (
                  <li key={k}><span>{label}</span><span className="num">{count(u.today[k].used)} of {count(u.today[k].limit)}</span>
                    <progress max={u.today[k].limit || 1} value={u.today[k].used} aria-label={label} />
                  </li>
                ))}
              </ul>
              <p className="quiet">Starts again in {Math.max(1, Math.round(u.resets_in_seconds / 3600))} hours, at midnight UTC. Up to {u.requests_per_minute} requests a minute. All of Stable also shares one daily AI allowance, which can run out sooner.</p>
            </>
          )}
        </Load>
      </section>
      <section className="panel">
        <h2>AI services</h2>
        <Load query={health}>
          {(h) => (
            <ul className="services">
              {h.providers.map((p) => (
                <li key={p.provider}><strong>{p.name}</strong><span className={p.status === "resting" ? "state bad" : "state"}>{p.status === "working" ? "Working" : p.status === "resting" ? "Paused after errors" : "Ready"}</span>{p.backup && <span className="quiet">Used only as a backup</span>}</li>
              ))}
              {!h.providers.length && <li>No AI service is connected.</li>}
            </ul>
          )}
        </Load>
        <h3>Last 30 days, measured</h3>
        <Load query={stats}>
          {(s) => s.providers.length ? (
            <div className="table-wrap">
              <table>
                <thead><tr><th>Service</th><th>Model</th><th className="num">Requests</th><th className="num">Succeeded</th><th className="num">Took over</th><th className="num">Typical time</th><th className="num">Tokens</th><th className="num">List price</th></tr></thead>
                <tbody>
                  {s.providers.map((p) => (
                    <tr key={p.provider + p.model}>
                      <td>{PROVIDER[p.provider] || p.provider}</td><td>{p.model}</td><td className="num">{count(p.calls)}</td><td className="num">{share(p.ok, p.calls)}</td><td className="num">{count(p.fallbacks)}</td>
                      <td className="num">{seconds(p.typical_ms)}</td><td className="num">{count(Number(p.input_tokens || 0) + Number(p.output_tokens || 0))}</td><td className="num">{p.cost_usd === null ? "Not known" : `$${Number(p.cost_usd).toFixed(4)}`}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="none">No requests yet.</p>}
        </Load>
        <p className="quiet">“Took over” counts the times a service stepped in after another failed. The list price is an estimate of what the services charge Stable, not a bill.</p>
      </section>
      <Logs />
    </div>
  );
}

function Logs() {
  const { place } = useWorkspace();
  const [failed, setFailed] = useState(false);
  const logs = useQuery({ queryKey: ["logs", place.id, failed], queryFn: () => listLogs(failed) });
  const keys = useQuery({ queryKey: ["keys", place.id], queryFn: listKeys });
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Request log</h2>
        <div className="filters" role="group" aria-label="Show">
          {[[false, "All"], [true, "Refused or failed"]].map(([v, label]) => <button key={String(v)} type="button" aria-pressed={failed === v} onClick={() => setFailed(v as boolean)}>{label}</button>)}
          <button type="button" onClick={() => logs.refetch()}>Refresh</button>
        </div>
      </div>
      <Load query={logs} empty={failed ? "None. Every request worked." : "Requests from your apps appear here."}>
        {(rows) => (
          <div className="table-wrap tall">
            <table>
              <thead><tr><th>When</th><th>App</th><th>Request</th><th>Result</th><th className="num">Time</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.id}><td>{when(r.created_at)}</td><td>{keys.data?.find((k) => k.id === r.api_key_id)?.name || "–"}</td><td><code>{r.method} {r.path}</code></td><td>{r.status}{r.code && ` ${r.code}`}</td><td className="num">{seconds(r.time_ms)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </Load>
      <p className="quiet">The latest 50, kept for 30 days. Questions and answers are never in this log.</p>
    </section>
  );
}
