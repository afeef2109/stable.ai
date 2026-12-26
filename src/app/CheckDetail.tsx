import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { deleteCheck, getCheck, type Claim, type ClaimClass, type Result, type SavedCheck, type Source, type Verdict } from "./api";
import { PROVIDER } from "./DashboardPage";
import { automationText, ConfirmButton, CopyButton, issueText, LEVELS, message, Notice, seconds as timeText, when } from "./parts";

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

export function CheckDetail({ id, orgId, onNew, onDeleted }: { id: string; orgId: string; onNew: () => void; onDeleted: () => void }) {
  const check = useQuery({ queryKey: ["check", orgId, id], queryFn: () => getCheck(id) });
  const remove = useMutation({ mutationFn: () => deleteCheck(id), onSuccess: onDeleted });

  if (check.isPending) return <p className="col quiet">Loading…</p>;
  if (check.isError || !check.data) {
    return (
      <div className="col stack-gap">
        {check.isError ? <Notice tone="error">{message(check.error)}</Notice> : <Notice>This check was deleted, or it belongs to another workspace.</Notice>}
        <div><button type="button" className="btn-red" onClick={onNew}>Check an answer</button></div>
      </div>
    );
  }
  const c = check.data;
  return (
    <ResultView result={c} prompt={c.prompt} outputs={c.outputs} model={c.answer_model} judge={c.eval_model} saved={c}>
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

const EVIDENCE: Record<NonNullable<Result["evidence"]>, string> = {
  confirmed: "A source confirms every claim.",
  partly: "A source confirms some of the claims.",
  none: "No source confirms this answer.",
  contradicted: "A source says something different.",
};
const CLAIM: Record<Claim["status"], string> = {
  supported: "Confirmed",
  contradicted: "Wrong",
  doubtful: "Looks wrong",
  unconfirmed: "Not confirmed",
};

const CLASS: Record<ClaimClass, string> = {
  SUPPORTED: "Confirmed", CONTRADICTED: "Wrong", OUTDATED: "Out of date", INSUFFICIENT_EVIDENCE: "Not confirmed", UNVERIFIABLE: "Cannot be checked", NOT_A_FACTUAL_CLAIM: "Opinion",
};
const claimWord = (c: Claim) => (c.status === "doubtful" || !c.classification ? CLAIM[c.status] : CLASS[c.classification]);
const TYPE: Record<string, string> = {
  company_document: "your document", calculation: "worked out by Stable", encyclopedia: "Wikipedia", official: "official source", university: "university", publication: "known publication", website: "unknown website",
};
const WHERE: Record<string, string> = { company_documents: "your documents", calculation: "a calculation", wikipedia: "Wikipedia", web_search: "the web" };

function Quote({ quote, source: s }: { quote: string; source: Source }) {
  const facts = [s.type ? TYPE[s.type] || s.type : s.url && "Wikipedia", s.date && `last changed ${s.date}`, s.retrieved_at && `read ${when(s.retrieved_at)}`].filter(Boolean);
  return (
    <blockquote>
      <p>{quote}</p>
      <footer>
        {s.url && /^https?:\/\//.test(s.url) ? <a className="inline-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> : s.title}
        {facts.length > 0 && `, ${facts.join(", ")}`}
      </footer>
    </blockquote>
  );
}

/** Each claim in the answer, with the line that proves it right or wrong. */
function Evidence({ result: r }: { result: Result }) {
  if (!r.evidence) return null;
  const missing = r.claims?.some((c) => c.about === "company" && c.status === "unconfirmed");
  return (
    <section className="evidence">
      <h2>Evidence</h2>
      <p className="evidence-sum">
        {EVIDENCE[r.evidence]}
        {r.evidence === "none" && r.verdict === "passed" && " It passed because the checking AI found no mistake, which is weaker than proof."}
      </p>
      {!!r.claims?.length && (
        <ul className="claims">
          {r.claims.map((c, i) => (
            <li key={i} className={c.status}>
              <span className="claim-status">{claimWord(c)}</span>
              <div>
                <p className="claim-text">{c.text}</p>
                {c.quote && c.source && <Quote quote={c.quote} source={c.source} />}
                {c.disagreement && <Quote quote={c.disagreement.quote} source={c.disagreement.source} />}
                {c.note && <p className="quiet">{c.note}</p>}
                {c.status === "doubtful" && !c.quote && <p className="quiet">The checking AI thinks this is false. No source was found.</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {missing && <p className="quiet">Some claims are about the company, and no document mentions them. <Link className="inline-link" to="/app/documents">Add your documents</Link></p>}
    </section>
  );
}

/** Which AI models were asked, and how each did. */
function Calls({ saved }: { saved?: SavedCheck }) {
  const d = saved?.details;
  if (!d) return null;
  const state = (s: string) => Object.entries(d.checked_against || {}).filter(([, v]) => v === s).map(([k]) => WHERE[k] || k);
  const looked = state("used");
  const failed = state("failed");
  return (
    <section className="evidence">
      <h2>How it was checked</h2>
      {!d.complete && <Notice>This check is not complete: the second opinion could not be done.</Notice>}
      <p>{looked.length ? `Compared with ${looked.join(" and ")}.` : "Not compared with any source."}{failed.length > 0 && ` Looking on ${failed.join(" and ")} failed.`}{d.checked_against?.web_search === "not_configured" && d.checked_against.company_documents !== "used" && d.checked_against.calculation !== "used" && " The web was not searched, because no search service is connected."}</p>
      {d.calls.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Task</th><th>Service</th><th>Model</th><th>Result</th><th className="num">Time</th></tr></thead>
            <tbody>{d.calls.map((c, i) => <tr key={i}><td>{TASK[c.task] || c.task}</td><td>{PROVIDER[c.provider] || c.provider}</td><td>{c.model}</td><td>{c.ok ? "Answered" : "Failed"}</td><td className="num">{timeText(c.latency_ms)}</td></tr>)}</tbody>
          </table>
        </div>
      )}
    </section>
  );
}
const TASK: Record<string, string> = { judge: "Judge", "judge again": "Second opinion", "check correction": "Check of the correction", fix: "Rewrite", write: "Answer" };

/** One result, as a whole page. `children` are the actions at its end. */
export function ResultView({ result: r, prompt, outputs, model, judge, saved, children }: { result: Result; prompt: string; outputs: string[]; model?: string | null; judge?: string | null; saved?: SavedCheck; children: ReactNode }) {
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
            {r.correction_from && <p className="band-from">{r.correction_from === "source" ? "Taken from a source" : "From the AI’s own knowledge, with no source"}{r.correction_checked && ". It passed a check of its own"}</p>}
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
          <Evidence result={r} />
          <Calls saved={saved} />
        </div>
        {(!ruleStop || !!r.removed?.length) && (
          <dl className="facts">
            {!ruleStop && <div><dt>{r.auto_fix === "fixed" ? "Score before the fix" : "Score"}</dt><dd>{r.score} of 100</dd></div>}
            {r.agreement !== null && <div><dt>Agreement</dt><dd>{r.agreement}% of words shared between the answers</dd></div>}
            {!ruleStop && r.time_ms !== null && <div><dt>Time</dt><dd>{(r.time_ms / 1000).toFixed(1)} seconds</dd></div>}
            {saved?.verification_level && !ruleStop && r.kind === "answer" && <div><dt>Level</dt><dd>{LEVELS.find(([l]) => l === saved.verification_level)?.[1]}</dd></div>}
            {saved?.application_id && <div><dt>Your app’s name for it</dt><dd>{saved.application_id}</dd></div>}
            {model && <div><dt>Written by</dt><dd>{model}</dd></div>}
            {judge && <div><dt>Judged by</dt><dd>{judge}{r.second_opinion && ", after a second opinion"}</dd></div>}
            {r.cached && <div><dt>Reused</dt><dd>The same check was done in the last day</dd></div>}
            {r.correction_checked === false && <div><dt>Correction</dt><dd>None could be confirmed, so none is shown</dd></div>}
            {(r.auto_fix || r.alert) && <div><dt>Your rule</dt><dd>{automationText(r)}</dd></div>}
            {!!r.removed?.length && <div><dt>Removed first</dt><dd>{capital([...new Set(r.removed)].join(", "))}</dd></div>}
            {!!r.sources?.length && (
              <div>
                <dt>Compared with</dt>
                <dd>
                  {r.sources.map((s) => s.url && /^https?:\/\//.test(s.url)
                    ? <a key={s.url} className="inline-link" href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a>
                    : <span key={s.title}>{s.title}</span>)}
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
