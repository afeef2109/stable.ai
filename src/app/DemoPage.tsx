import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { noticesFor, runCheck, type Ask, type CheckReply, type Verdict } from "./api";
import { Badge, issueText, message, Notice, seconds, useTitle } from "./parts";
import { useWorkspace } from "./workspace";

const MODEL = "Sample answer (demo)"; // so that demo checks are easy to tell apart
type Scene = { name: string; shows: string; ask: Ask; expect: Verdict[]; tells?: boolean };

const SCENES: Scene[] = [
  { name: "A wrong answer", shows: "Stable finds the mistake, checks a correction, saves both and tells the company.", expect: ["corrected"], tells: true, ask: { question: "What is the capital of Australia?", answer: "The capital of Australia is Sydney." } },
  { name: "A right answer", shows: "A correct answer goes through unchanged.", expect: ["passed"], ask: { question: "What is the capital of Japan?", answer: "The capital of Japan is Tokyo." } },
  { name: "Half right, half wrong", shows: "Each claim is judged on its own, so one right fact does not hide a wrong one.", expect: ["corrected", "blocked"], ask: { question: "Where is the Eiffel Tower and when was it finished?", answer: "The Eiffel Tower is in Paris. It was finished in 1989." } },
  { name: "A claim nobody can confirm", shows: "With no proof either way, Stable says it is unsure. It does not guess.", expect: ["unverified"], ask: { question: "How many regular customers does our bakery have?", answer: "Your bakery has 4,312 regular customers." } },
  { name: "Telling the company", shows: "A made-up study is caught, and a notification arrives. Webhooks are called too, if you added one.", expect: ["blocked", "corrected"], tells: true, ask: { question: "Does coffee improve memory?", answer: "Yes. A 2021 study by Dr. Elena Marvik in the International Journal of Coffee Cognition proved that coffee improves memory by 43%." } },
];
const WORDS: Record<Verdict, string> = { passed: "safe to show", corrected: "use this instead", unverified: "show with a warning", blocked: "do not show" };

export default function DemoPage() {
  useTitle("Demo");
  return (
    <div className="col flow">
      <h1>Demo</h1>
      <p className="lead">Five sample answers, checked by the real engine while you watch.</p>
      <Notice>The questions and answers are samples we wrote. The results are not: each one is a live check that uses your daily limit and is saved in History. AI can judge the same answer differently on another day.</Notice>
      <ol className="scenes">{SCENES.map((s, i) => <SceneCard key={s.name} s={s} n={i + 1} />)}</ol>
    </div>
  );
}

function SceneCard({ s, n }: { s: Scene; n: number }) {
  const { place } = useWorkspace();
  const queryClient = useQueryClient();
  const run = useMutation({
    mutationFn: () => runCheck({ ...s.ask, model: MODEL }),
    onSuccess: () => { for (const k of ["checks", "stats", "usage"]) queryClient.invalidateQueries({ queryKey: [k, place.id] }); },
  });
  return (
    <li className="panel scene">
      <div className="scene-text">
        <h2>{n}. {s.name}</h2>
        <p>{s.shows}</p>
        <dl className="note-body">
          <div><dt>Question</dt><dd>{s.ask.question}</dd></div>
          <div><dt>Sample answer</dt><dd>{s.ask.answer}</dd></div>
          <div><dt>We expect</dt><dd>{s.expect.map((v) => WORDS[v]).join(" or ")}</dd></div>
        </dl>
        <button type="button" className={run.data ? "btn-small" : "btn-red"} disabled={run.isPending} onClick={() => run.mutate()}>{run.isPending ? "Checking…" : run.data ? "Run again" : "Run"}</button>
      </div>
      <div className="scene-result" aria-live="polite">
        {run.isPending ? <p className="quiet">Checking each claim. This can take up to a minute.</p> : run.isError ? <Notice tone="error">{message(run.error)}</Notice> : run.data ? <Outcome r={run.data} s={s} /> : <p className="quiet">The result appears here.</p>}
      </div>
    </li>
  );
}

function Outcome({ r, s }: { r: CheckReply; s: Scene }) {
  const { place } = useWorkspace();
  const queryClient = useQueryClient();
  const wrong = ["IncorrectFact", "Hallucination", "UnsafeOutput"].includes(r.issue);
  // The notice is sent after the reply, so look for it a few times.
  const sent = useQuery({
    queryKey: ["notices", r.id],
    enabled: !!r.id && wrong,
    queryFn: async () => { const x = await noticesFor(r.id!); if (x.notified) queryClient.invalidateQueries({ queryKey: ["unread", place.id] }); return x; },
    refetchInterval: (q) => (q.state.data?.notified || q.state.dataUpdateCount > 6 ? false : 1500),
  });
  return (
    <>
      <p><Badge verdict={r.verdict} /></p>
      <dl className="note-body">
        <div><dt>Found</dt><dd>{issueText(r.issue)}{r.reason && `: ${r.reason}`}</dd></div>
        <div><dt>Shown to the person</dt><dd>{r.show ?? "Nothing"}</dd></div>
        {r.correction_checked && <div><dt>Correction</dt><dd>Passed a check of its own</dd></div>}
        <div><dt>Time</dt><dd>{r.cached ? "At once: the same check was done in the last day" : seconds(r.time_ms)}</dd></div>
        {wrong && <div><dt>Company told</dt><dd>{sent.isError ? "Could not look this up" : sent.data?.notified ? `Notification sent${sent.data.webhooks.length ? `, ${sent.data.webhooks.filter((w) => w.ok).length} of ${sent.data.webhooks.length} webhooks reached` : ""}` : (sent.data && !sent.isFetching && "No notification. They may be off in Settings") || "Sending…"}</dd></div>}
      </dl>
      {!s.expect.includes(r.verdict) && <Notice>This is not what we expected. We show it as it is.</Notice>}
      <div className="actions">
        {r.id && <Link className="btn-text" to="/app/check" search={{ check: r.id }}>See the evidence</Link>}
        {s.tells && sent.data?.notified && <Link className="btn-text" to="/app/notifications">See the notification</Link>}
      </div>
    </>
  );
}
