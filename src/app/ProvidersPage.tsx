import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getProviders, type Provider, type Settings } from "./api";
import { share } from "./DashboardPage";
import { count, Load, message, Notice, seconds, useTitle } from "./parts";
import { Choice, useSettings } from "./settings";
import { AdminOnly, useWorkspace } from "./workspace";

const STATE: Record<Provider["status"], string> = { working: "Working", resting: "Paused after errors", "not used yet": "Ready, not used yet", "not connected": "Not connected" };
const FREE: [Settings["free_ai"], string][] = [["no_documents", "Yes, but not with our documents"], ["allow", "Yes, for everything"], ["never", "No"]];

export default function ProvidersPage() {
  useTitle("AI services");
  const { place, admin } = useWorkspace();
  const queryClient = useQueryClient();
  const list = useQuery({ queryKey: ["providers", place.id], queryFn: getProviders, refetchInterval: 60_000 });
  const { query, now, save, locked } = useSettings();
  const set = (s: Partial<Settings>) => save.mutate(s, { onSuccess: () => queryClient.invalidateQueries({ queryKey: ["providers", place.id] }) });

  return (
    <div className="col flow">
      <h1>AI services</h1>
      <p className="lead">Stable asks these services to judge answers. When one fails, the next one takes over.</p>
      {!admin && <AdminOnly />}
      {save.isError && <Notice tone="error">{message(save.error)}</Notice>}
      <Load query={list}>
        {(p) => {
          const rank = (x: Provider) => { const i = now ? now.provider_order.indexOf(x.provider) : -1; return i < 0 ? 99 : i; };
          const on = p.providers.filter((x) => x.connected).sort((a, b) => rank(a) - rank(b) || Number(a.backup) - Number(b.backup));
          const off = p.providers.filter((x) => !x.connected);
          const move = (i: number, by: number) => {
            const order = on.map((x) => x.provider);
            [order[i], order[i + by]] = [order[i + by], order[i]];
            set({ provider_order: order });
          };
          return (
            <>
              {!p.available && <Notice tone="error">No AI service can be used right now, so checks will fail. Switch one on below, or ask the person who runs Stable to connect one.</Notice>}
              <section className="panel">
                <div className="panel-head">
                  <h2>Connected</h2>
                  {!!now?.provider_order.length && admin && <button type="button" className="btn-text" disabled={locked} onClick={() => set({ provider_order: [] })}>Let Stable choose the order</button>}
                </div>
                {on.length ? <ul className="people providers">{on.map((x, i) => (
                  <li key={x.provider} className="wide">
                    <div>
                      <strong>{x.name}</strong>
                      <p><span className={x.status === "resting" || !x.enabled ? "state bad" : "state"}>{x.enabled ? STATE[x.status] : "Switched off by you"}</span></p>
                      <p className="quiet">{[x.free && "Free plan", x.backup && !now?.provider_order.length && "Used only when no other service works"].filter(Boolean).join(". ")}</p>
                    </div>
                    {admin && now && (
                      <div className="actions">
                        {on.length > 1 && <button type="button" className="btn-small" disabled={locked || i === 0} aria-label={`Use ${x.name} earlier`} onClick={() => move(i, -1)}>Earlier</button>}
                        {on.length > 1 && <button type="button" className="btn-small" disabled={locked || i === on.length - 1} aria-label={`Use ${x.name} later`} onClick={() => move(i, 1)}>Later</button>}
                        <button type="button" className="btn-small" disabled={locked} aria-label={`${x.enabled ? "Switch off" : "Switch on"} ${x.name}`}
                          onClick={() => set({ providers_off: x.enabled ? [...now.providers_off, x.provider] : now.providers_off.filter((id) => id !== x.provider) })}>{x.enabled ? "Switch off" : "Switch on"}</button>
                      </div>
                    )}
                    <dl className="note-body">
                      <div><dt>Models</dt><dd>{[...new Set([...x.models.fast, ...x.models.strong])].join(", ")}</dd></div>
                      <div><dt>Your last {p.period_days} days</dt><dd>{x.requests ? `${count(x.requests)} requests, ${share(x.failed, x.requests)} failed, typically ${seconds(x.typical_ms)}` : "No requests"}</dd></div>
                      {!!x.took_over && <div><dt>Took over</dt><dd>{count(x.took_over)} times, after another failed</dd></div>}
                      {!!x.requests && <div><dt>List price</dt><dd>{x.cost_usd === null ? "Not known" : `$${Number(x.cost_usd).toFixed(4)} for ${count(x.tokens)} tokens`}</dd></div>}
                    </dl>
                  </li>
                ))}</ul> : <p className="none">None yet.</p>}
                <p className="quiet">Without an order of your own, Stable goes by what you chose in <Link className="inline-link" to="/app/settings">Settings</Link>: speed, price or fewest failures.</p>
              </section>
              <Load query={query}>
                {() => now && (
                  <section className="panel rules">
                    <h2>Privacy</h2>
                    <Choice name="May Stable use free AI plans?" value={now.free_ai} disabled={locked} onChange={(v) => set({ free_ai: v })} options={FREE}>
                      <p>Companies that offer free AI may learn from what they are sent. If you say no and only free services are connected, those checks are refused.</p>
                    </Choice>
                  </section>
                )}
              </Load>
              <section className="panel">
                <h2>Web search</h2>
                <p>{p.web_search ? `Connected: ${p.web_search === "tavily" ? "Tavily" : "SearXNG"}. Stable looks things up on the web and on Wikipedia, unless you have documents.` : "Not connected. Stable compares answers with your documents, or with Wikipedia when you have none. It does not search the rest of the web."}</p>
              </section>
              {off.length > 0 && (
                <section className="panel">
                  <h2>Not connected</h2>
                  <ul className="services">{off.map((x) => <li key={x.provider}><strong>{x.name}</strong><span className="quiet">Needs {x.needs.map((n, i) => <span key={n}>{i > 0 && ", "}<code>{n}</code></span>)}</span></li>)}</ul>
                  <p className="quiet">The person who runs Stable adds these on the server. Keys are never entered or shown on this website.</p>
                </section>
              )}
            </>
          );
        }}
      </Load>
    </div>
  );
}
