import { useState, type FormEvent } from "react";
import { getRouteApi, Link } from "@tanstack/react-router";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getHealth, getStats, listChecks, type Stats } from "./api";
import { CheckRows } from "./CheckRows";
import { DaysChart } from "./DaysChart";
import { count, Load, seconds, useTitle } from "./parts";
import { dayName, addDays, PERIODS, range } from "./period";
import { useWorkspace } from "./workspace";

const route = getRouteApi("/app/");
export const share = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "–");
export const PROVIDER: Record<string, string> = { openai: "OpenAI", anthropic: "Anthropic", gemini: "Google Gemini", openrouter: "OpenRouter", groq: "Groq", mistral: "Mistral", deepseek: "DeepSeek", ollama: "Ollama", compatible: "Other provider" };

export default function DashboardPage() {
  useTitle("Dashboard");
  const { place } = useWorkspace();
  const { period = "30", from, to } = route.useSearch();
  const navigate = route.useNavigate();
  const [q, setQ] = useState("");
  const at = range(period, from, to);
  const span = [dayName(at.from), dayName(addDays(at.to, -1))];
  const stats = useQuery({ queryKey: ["stats", place.id, ...span], queryFn: () => getStats(at.from, at.to), placeholderData: keepPreviousData, refetchInterval: 60_000 });
  const recent = useQuery({ queryKey: ["checks", place.id, "recent", ...span], queryFn: () => listChecks(0, { from: span[0], to: span[1] }), placeholderData: keepPreviousData });
  const search = (e: FormEvent) => {
    e.preventDefault();
    navigate({ to: "/app/history", search: { q: q.trim() || undefined, from: span[0], to: span[1] } });
  };

  return (
    <div className="col flow">
      <div className="page-head">
        <h1>Dashboard</h1>
        <Link className="btn-red" to="/app/check">Check an answer</Link>
      </div>
      <div className="toolbar">
        <div className="filters" role="group" aria-label="Period">
          {PERIODS.map((p) => (
            <button key={p.id} type="button" aria-pressed={period === p.id}
              onClick={() => navigate({ search: p.id === "custom" ? { period: "custom", from: span[0], to: span[1] } : { period: p.id }, replace: true })}>{p.label}</button>
          ))}
        </div>
        {period === "custom" && (
          <div className="dates">
            <label><span>From</span><input type="date" value={span[0]} max={span[1]} onChange={(e) => e.target.value && navigate({ search: (s) => ({ ...s, from: e.target.value }), replace: true })} /></label>
            <label><span>To</span><input type="date" value={span[1]} max={dayName(new Date())} onChange={(e) => e.target.value && navigate({ search: (s) => ({ ...s, to: e.target.value }), replace: true })} /></label>
          </div>
        )}
        <form className="search" role="search" onSubmit={search}>
          <label><span className="sr-only">Search questions</span><input type="search" value={q} maxLength={100} onChange={(e) => setQ(e.target.value)} placeholder="Search questions" /></label>
        </form>
      </div>
      <Load query={stats}>
        {(s) => (
          <div className={stats.isPlaceholderData ? "flow stale" : "flow"}>
            {!s.checked && (
              <section className="panel start">
                <h2>No checks in this period</h2>
                <p>Your numbers appear here as soon as Stable checks something.</p>
                <div className="actions">
                  <Link className="btn-small" to="/app/check">Check an answer</Link>
                  <Link className="btn-small" to="/app/demo">See the demo</Link>
                  <Link className="btn-small" to="/app/connect">Connect your app</Link>
                </div>
              </section>
            )}
            <Tiles s={s} />
            {s.checked > 0 && <DaysChart days={s.days} from={at.from} to={at.to} />}
          </div>
        )}
      </Load>
      <section className="panel">
        <div className="panel-head"><h2>Recent checks</h2><Link className="btn-text" to="/app/history" search={{ from: span[0], to: span[1] }}>See all</Link></div>
        <Load query={recent} empty="None yet.">{(rows) => <CheckRows rows={rows.slice(0, 8)} />}</Load>
      </section>
      {stats.data && stats.data.checked > 0 && <Models s={stats.data} />}
    </div>
  );
}

function Tiles({ s }: { s: Stats }) {
  const health = useQuery({ queryKey: ["health"], queryFn: getHealth, refetchInterval: 60_000 });
  const up = health.data?.providers.filter((p) => p.status !== "resting").length;
  const calls = s.providers.reduce((n, p) => n + Number(p.calls), 0);
  const failed = calls - s.providers.reduce((n, p) => n + Number(p.ok), 0);
  const priced = s.providers.filter((p) => p.cost_usd !== null);
  const cost = priced.reduce((n, p) => n + Number(p.cost_usd), 0);
  const of = (n: number) => (s.checked ? `${share(n, s.checked)} of all checks` : "None yet");
  const tiles: [string, string, string][] = [
    ["Answers checked", count(s.checked), Number(s.cached) ? `${count(s.cached)} reused from the last day` : "Each one is in History"],
    ["Sent by your apps", count(s.from_api), "Through the API"],
    ["Safe to show", count(s.passed), of(s.passed)],
    ["Wrong or made up", count(s.incorrect), of(s.incorrect)],
    ["Corrected", count(s.corrected), "Shown with better text"],
    ["Blocked", count(s.blocked), "Never shown"],
    ["Not confirmed", count(s.unverified), "Shown with a warning"],
    ["AI services", health.isError ? "Unknown" : health.data ? `${up} of ${health.data.providers.length} up` : "…", health.isError ? "Could not ask Stable" : up === 0 ? "Checks will fail right now" : "Right now"],
    ["AI requests that failed", calls ? share(failed, calls) : "–", calls ? `${count(failed)} of ${count(calls)} requests` : "No requests yet"],
    ["AI cost, list price", priced.length ? `$${cost.toFixed(cost < 1 ? 4 : 2)}` : "–", !calls ? "No requests yet" : priced.length < s.providers.length ? "Some prices are not known" : "An estimate, not a bill"],
    ["Average check time", seconds(s.average_ms), "Includes slow ones"],
    ["Typical check time", seconds(s.typical_ms), s.slow_ms === null ? "No timed checks yet" : `95% finish within ${seconds(s.slow_ms)}`],
  ];
  return <dl className="tiles">{tiles.map(([k, v, note]) => <div key={k}><dt>{k}</dt><dd>{v}</dd><dd className="quiet">{note}</dd></div>)}</dl>;
}

function Models({ s }: { s: Stats }) {
  return (
    <section className="panel">
      <h2>How your AI models did</h2>
      {s.answer_models.length ? (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Model</th><th className="num">Checked</th><th className="num">Wrong or made up</th><th className="num">Share wrong</th></tr></thead>
            <tbody>{s.answer_models.map((m) => <tr key={m.model}><td>{m.model}</td><td className="num">{count(m.checked)}</td><td className="num">{count(m.incorrect)}</td><td className="num">{share(m.incorrect, m.checked)}</td></tr>)}</tbody>
          </table>
        </div>
      ) : <p className="quiet">Send the name of your model as <code>model</code> with each check, and you can compare models here.</p>}
      <p className="quiet">The AI services Stable itself used are under <Link className="inline-link" to="/app/providers">AI services</Link>. These shares count what Stable found, and Stable can be wrong.</p>
    </section>
  );
}
