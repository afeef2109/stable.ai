import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { deleteCheck, getCheck, type Result, type Verdict } from "./api";
import { automationText, ConfirmButton, CopyButton, issueText, message, Notice } from "./parts";

const HEADLINE: Record<Verdict, string> = {
  passed: "Safe to show",
  corrected: "Use this instead",
  unverified: "Show it with a warning",
  blocked: "Don’t show this",
};
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The glass panes from the home page. How far the answer gets through them is the verdict. */
function Band({ state, children }: { state: Verdict | "checking"; children: ReactNode }) {
  return (
    <div className={`band ${state}`}>
      <div className="band-in">
        <div className="band-text">{children}</div>
        <div className="checks" aria-hidden="true"><i /><i /><i /><i /><b /></div>
      </div>
    </div>
  );
}

export function Checking({ prompt, full }: { prompt: string; full: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const t = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <Band state="checking">
      <h1 role="status">Checking…</h1>
      <p className="band-why">{full ? "Stable is answering three times, then comparing the answers." : "Stable is judging the answer."} This can take up to a minute.</p>
      <p className="band-asked">{prompt}</p>
      <p className="band-why" aria-hidden="true">{seconds} {seconds === 1 ? "second" : "seconds"}</p>
    </Band>
  );
}

export function CheckDetail({ id, userId, onNew, onDeleted }: { id: string; userId: string; onNew: () => void; onDeleted: () => void }) {
  const check = useQuery({ queryKey: ["check", userId, id], queryFn: () => getCheck(id) });
  const remove = useMutation({ mutationFn: () => deleteCheck(id), onSuccess: onDeleted });

  if (check.isPending) return <p className="col quiet">Loading…</p>;
  if (check.isError || !check.data) {
    return (
      <div className="col stack-gap">
        {check.isError ? <Notice tone="error">{message(check.error)}</Notice> : <Notice>This check was deleted, or it belongs to another account.</Notice>}
        <div><button type="button" className="btn-red" onClick={onNew}>Check an answer</button></div>
      </div>
    );
  }
  const c = check.data;
  return (
    <ResultView result={c} prompt={c.prompt} outputs={c.outputs}>
      <button type="button" className="btn-red" onClick={onNew}>Check another answer</button>
      <Link className="btn-text" to="/app/history">History</Link>
      <ConfirmButton label="Delete" question="Delete this check?" confirm="Delete" onConfirm={() => remove.mutate()} busy={remove.isPending} />
      <span className="quiet">{new Date(c.created_at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}{c.source === "api" && `, from ${c.app || "your app"}`}</span>
      {remove.isError && <Notice tone="error">{message(remove.error)}</Notice>}
    </ResultView>
  );
}

/** Marks the risky words the evaluator pointed at. */
function Marked({ text, highlight }: { text: string; highlight: string | null }) {
  const at = highlight ? text.indexOf(highlight) : -1;
  if (at < 0) return <>{text}</>;
  return <>{text.slice(0, at)}<mark>{highlight}</mark>{text.slice(at + highlight!.length)}</>;
}

/** One result, as a whole page. `children` are the actions at its end. */
export function ResultView({ result: r, prompt, outputs, children }: { result: Result; prompt: string; outputs: string[]; children: ReactNode }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { title.current?.focus({ preventScroll: true }); }, []);
  const ruleStop = r.score === null;
  const why = r.verdict === "passed"
    ? r.reason || issueText(r.issue)
    : `${issueText(r.issue)}${ruleStop ? ". Stopped before any AI saw it" : r.reason && r.verdict !== "unverified" ? `: ${r.reason}` : ""}`; // the judge found no mistake there, so its note would mislead
  const same = outputs.length === 1 && outputs[0] === r.show; // already in the band

  return (
    <article>
      <Band state={r.verdict}>
        <h1 ref={title} tabIndex={-1}>{ruleStop ? "Question blocked" : r.auto_fix === "fixed" ? "Fixed for you" : HEADLINE[r.verdict]}</h1>
        <p className="band-why">{capital(why)}</p>
        {r.show !== null && (
          <>
            <p className={r.show.length > 220 ? "band-show long" : "band-show"}>{r.show}</p>
            <CopyButton text={r.show} />
          </>
        )}
      </Band>

      <div className="col after">
        <div className="after-main">
          <section>
            <h2>Question</h2>
            <p className="said">{prompt}</p>
          </section>
          {outputs.length > 0 && !same && (
            <section>
              <h2>{r.kind === "answer" ? "The answer you sent" : outputs.length > 1 ? `What the AI said, asked ${outputs.length} times` : "What the AI said"}</h2>
              {outputs.map((o, i) => <p className="said" key={i}><Marked text={o} highlight={r.highlight} /></p>)}
            </section>
          )}
        </div>
        {(!ruleStop || !!r.removed?.length) && (
          <dl className="facts">
            {!ruleStop && <div><dt>{r.auto_fix === "fixed" ? "Score before the fix" : "Score"}</dt><dd>{r.score} of 100</dd></div>}
            {r.agreement !== null && <div><dt>Agreement</dt><dd>{r.agreement}% of words shared between the answers</dd></div>}
            {!ruleStop && r.time_ms !== null && <div><dt>Time</dt><dd>{(r.time_ms / 1000).toFixed(1)} seconds</dd></div>}
            {(r.auto_fix || r.alert) && <div><dt>Your rule</dt><dd>{automationText(r)}</dd></div>}
            {!!r.removed?.length && <div><dt>Removed first</dt><dd>{capital([...new Set(r.removed)].join(", "))}</dd></div>}
            {!!r.sources?.length && (
              <div>
                <dt>Compared with</dt>
                <dd>
                  {r.sources.filter((s) => s.url.startsWith("https://")).map((s) => (
                    <a key={s.url} className="inline-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        )}
        <footer className="after-foot">{children}</footer>
      </div>
    </article>
  );
}
