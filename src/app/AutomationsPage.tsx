import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { listAutomated } from "./api";
import { automationText, Badge, Load, message, Notice, useTitle, when } from "./parts";
import { Choice, Switch, useSettings } from "./settings";
import { AdminOnly, useWorkspace } from "./workspace";

export default function AutomationsPage() {
  useTitle("Rules");
  const { query, now, save, locked, admin } = useSettings();
  const set = save.mutate;
  return (
    <div className="col flow">
      <h1>Rules</h1>
      <p className="lead">Every answer is always checked. These rules decide what happens after the check, here and in your connected apps.</p>
      {!admin && <AdminOnly />}
      <Load query={query}>
        {() => now && (
          <section className="panel rules">
            <Choice name="When an answer is wrong" value={now.on_wrong} disabled={locked} onChange={(v) => set({ on_wrong: v })} options={[["correct", "Show a corrected answer"], ["block", "Show nothing"]]}>
              <p>A correction is only shown when it passes a check of its own. Otherwise nothing is shown.</p>
            </Choice>
            <Choice name="When Stable cannot confirm an answer" value={now.on_uncertain} disabled={locked} onChange={(v) => set({ on_uncertain: v })} options={[["warn", "Show it with a warning"], ["block", "Show nothing"]]}>
              <p>No proof does not mean the answer is false. Choose “Show nothing” when a mistake would be costly.</p>
            </Choice>
            <Switch name="Try harder to fix answers" on={now.auto_fix} disabled={locked} onChange={(v) => set({ auto_fix: v })}>
              <p>When there is no good correction, AI rewrites the answer up to twice, and each try is checked. This makes a check slower.</p>
            </Switch>
            <Switch name="Always block made-up answers" on={now.block_made_up} disabled={locked} onChange={(v) => set({ block_made_up: v })}>
              <p>Invented facts, studies or sources are blocked, never rewritten.</p>
            </Switch>
          </section>
        )}
      </Load>
      {save.isError && <Notice tone="error">{message(save.error)}</Notice>}
      <Activity />
    </div>
  );
}

function Activity() {
  const { place } = useWorkspace();
  const list = useQuery({ queryKey: ["checks", place.id, "automated"], queryFn: listAutomated });
  return (
    <section className="panel">
      <h2>What Stable did on its own</h2>
      <Load query={list} empty="Nothing yet.">
        {(rows) => (
          <ul className="rows">
            {rows.map((r) => (
              <li key={r.id}>
                <Link to="/app/check" search={{ check: r.id }} className="row">
                  <Badge verdict={r.verdict} />
                  <span className="row-text">
                    <span className="row-prompt">{r.prompt}</span>
                    <span className="row-sub">{automationText(r)}{r.source === "api" && `. From ${r.app || "your app"}`}</span>
                  </span>
                  <time dateTime={r.created_at}>{when(r.created_at)}</time>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Load>
    </section>
  );
}
