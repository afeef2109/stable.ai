import { useId, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getRules, listAutomated, setRule, todaysAutomated, type Automated, type Rules } from "./api";
import { automationText, Badge, message, Notice, useTitle, when } from "./parts";
import { useUser } from "./session";

export default function AutomationsPage() {
  useTitle("Automations");
  const user = useUser();
  const queryClient = useQueryClient();
  const key = ["rules", user.id];
  const rules = useQuery({ queryKey: key, queryFn: getRules });
  const save = useMutation({
    mutationFn: (change: Partial<Rules>) => setRule(user.id, change),
    onSuccess: (_, change) => queryClient.setQueryData(key, (old?: Rules) => old && { ...old, ...change }),
  });
  // While saving, the switch already shows where it is going.
  const now = rules.data && { ...rules.data, ...(save.isPending ? save.variables : {}) };
  const change = (c: Partial<Rules>) => { if (!save.isPending) save.mutate(c); };

  return (
    <div className="col automations">
      <h1>Automations</h1>
      <p className="lead">Switch a rule on once. Stable then follows it for every check, here and in your connected apps.</p>

      {rules.isError ? (
        <Notice tone="error">{message(rules.error)} <button type="button" className="btn-text" onClick={() => rules.refetch()}>Try again</button></Notice>
      ) : !now ? <p className="quiet">Loading…</p> : (
        <div className="rules">
          <Rule name="Fix wrong answers" on={now.auto_fix} onChange={(v) => change({ auto_fix: v })}>
            <p>When an answer is wrong, vague or made up, AI rewrites it and Stable checks the new one. If it still fails, nothing is shown.</p>
            <p className="quiet">Two tries per answer, 30 tries a day. Fixing makes a check slower.</p>
          </Rule>
          <Rule name="Block made-up answers" on={now.block_made_up} onChange={(v) => change({ block_made_up: v })}>
            <p>When an answer is made up, Stable blocks it and emails you at {user.email}. It is not rewritten, even when the rule above is on.</p>
            <p className="quiet">Up to 5 emails a day. Blocking has no limit of its own.</p>
          </Rule>
        </div>
      )}
      {save.isError && <Notice tone="error">{message(save.error)}</Notice>}

      <Activity userId={user.id} anyOn={!!now && (now.auto_fix || now.block_made_up)} />
    </div>
  );
}

function Rule({ name, on, onChange, children }: { name: string; on: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  const id = useId();
  return (
    <section className="rule">
      <div>
        <h2 id={id}>{name}</h2>
        {children}
      </div>
      <button type="button" role="switch" className="switch" aria-checked={on} aria-labelledby={id} onClick={() => onChange(!on)}>
        <i aria-hidden="true" /><span aria-hidden="true">{on ? "On" : "Off"}</span>
      </button>
    </section>
  );
}

const answers = (n: number) => `${n} ${n === 1 ? "answer" : "answers"}`;

function Activity({ userId, anyOn }: { userId: string; anyOn: boolean }) {
  const list = useQuery({ queryKey: ["checks", userId, "automated"], queryFn: listAutomated });
  const today = useQuery({ queryKey: ["today", userId, "automated"], queryFn: todaysAutomated });
  const count = (f: (a: Automated) => boolean) => today.data?.filter(f).length || 0;
  const fixed = count((a) => a.auto_fix === "fixed");
  const blocked = count((a) => a.auto_fix !== "fixed");
  const total = [fixed && `fixed ${answers(fixed)}`, blocked && `blocked ${answers(blocked)}`].filter(Boolean).join(" and ");

  return (
    <section className="activity">
      <h2>What Stable did</h2>
      {total && <p className="lead">Today Stable {total} for you.</p>}
      {list.isError ? <Notice tone="error">{message(list.error)}</Notice> : list.isPending ? <p className="quiet">Loading…</p> : list.data.length ? (
        <ul className="rows">
          {list.data.map((r) => (
            <li key={r.id}>
              <Link to="/app" search={{ check: r.id }} className="row">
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
      ) : (
        <p className="none">{anyOn ? <>Nothing yet. <Link className="inline-link" to="/app">Try a wrong answer</Link> to see it work.</> : "Nothing yet. Switch on a rule to start."}</p>
      )}
    </section>
  );
}
