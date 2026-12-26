import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createKey, ENGINE_URL, listKeys, revokeKey, type ApiKey } from "./api";
import { ConfirmButton, CopyButton, message, Notice, useTitle, when } from "./parts";
import { CodeBox } from "./CodeBox";
import { useMaybeWorkspace } from "./workspace";
import { SignInButtons } from "./SignIn";

const ENDPOINT = `${ENGINE_URL}/api/v1/check`;

const CODE = {
  JavaScript: `const reply = await fetch("${ENDPOINT}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: \`Bearer \${process.env.STABLE_KEY}\`
  },
  body: JSON.stringify({
    question: "What is the capital of Australia?",
    answer: "The capital is Sydney.",
    model: "my-model"
  }),
  signal: AbortSignal.timeout(65000)
});
const check = await reply.json();
if (!reply.ok) throw new Error(check.error);

if (check.final_answer !== null) {
  console.log(check.final_answer); // show this text to your user
} else {
  console.log("Withheld:", check.explanation);
}`,
  TypeScript: `type Check = {
  verification_id: string;
  status: "passed" | "corrected" | "blocked" | "uncertain";
  final_answer: string | null; // null: show nothing
  verified: boolean;
  explanation: string;
};

export async function checkAnswer(question: string, answer: string): Promise<Check> {
  const reply = await fetch("${ENDPOINT}", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: \`Bearer \${process.env.STABLE_KEY}\`
    },
    body: JSON.stringify({ question, answer, application_id: "support-bot" }),
    signal: AbortSignal.timeout(65000)
  });
  const check = await reply.json();
  if (!reply.ok) throw new Error(\`\${check.code}: \${check.error}\`);
  return check as Check;
}`,
  "Node.js": `// A small server between your app and your AI. Node 20 or newer, nothing to install.
import http from "node:http";

async function askYourAI(question) {
  return "The capital is Sydney."; // call your own model here
}

http.createServer(async (req, res) => {
  const question = new URL(req.url, "http://localhost").searchParams.get("q") || "";
  let text = "Sorry, I cannot answer that right now.";
  try {
    const answer = await askYourAI(question);
    const reply = await fetch("${ENDPOINT}", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: \`Bearer \${process.env.STABLE_KEY}\`
      },
      body: JSON.stringify({ question, answer }),
      signal: AbortSignal.timeout(65000)
    });
    const check = await reply.json();
    // When Stable cannot answer, the unchecked text is not shown.
    if (reply.ok && check.final_answer !== null) text = check.final_answer;
  } catch (e) {
    console.error("Not checked:", e.message);
  }
  res.end(text);
}).listen(8080);`,
  Python: `# First: pip install requests
import os, requests

reply = requests.post(
    "${ENDPOINT}",
    headers={"Authorization": f"Bearer {os.environ['STABLE_KEY']}"},
    json={
        "question": "What is the capital of Australia?",
        "answer": "The capital is Sydney.",
        "model": "my-model",
    },
    timeout=65,
)
check = reply.json()
if not reply.ok:
    raise RuntimeError(check["error"])

if check["final_answer"] is not None:
    print(check["final_answer"])  # show this text to your user
else:
    print("Withheld:", check["explanation"])`,
  curl: `curl ${ENDPOINT} \\
  -H "Authorization: Bearer $STABLE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"question": "What is the capital of Australia?", "answer": "The capital is Sydney."}'`,
};

export default function ConnectPage() {
  useTitle("Keys and docs");
  const work = useMaybeWorkspace();
  return (
    <div className="col connect">
      <header>
        <h1>Connect your app</h1>
        <p className="lead">Your app sends each AI answer to Stable and gets back the text that is safe to show.</p>
      </header>
      {work ? <Keys orgId={work.place.id} admin={work.admin} /> : (
        <section className="setup setup-key">
          <h2>1. Make a key</h2>
          <p>You need an account first.</p>
          <SignInButtons />
        </section>
      )}
      <Code />
      <Reference />
    </div>
  );
}

/* --------------------------------- keys --------------------------------- */
function Keys({ orgId, admin }: { orgId: string; admin: boolean }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const keys = useQuery({
    queryKey: ["keys", orgId],
    queryFn: listKeys,
    // While a key is waiting for its first check, look again every few seconds.
    refetchInterval: (q) => (q.state.data?.some((k) => !k.revoked_at && !k.last_used_at) ? 4000 : false),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["keys", orgId] });
  // gcTime 0: the full key is forgotten as soon as this page closes.
  const create = useMutation({ mutationFn: () => createKey(name.trim()), onSuccess: () => { setName(""); refresh(); }, gcTime: 0 });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim() && !create.isPending) create.mutate();
  };
  const active = keys.data?.filter((k) => !k.revoked_at) || [];
  const off = keys.data?.filter((k) => k.revoked_at) || [];

  return (
    <>
      <section className="setup setup-key">
        <h2>1. Make a key</h2>
        {!admin ? <Notice>Only an owner or admin of this workspace can make a key.</Notice> : create.data ? (
          <div className="new-key">
            <h3>Copy the key for {create.data.name} now. It is shown only once.</h3>
            <code>{create.data.key}</code>
            <div className="new-key-end">
              <CopyButton text={create.data.key} label="Copy key" />
              <button type="button" className="btn-text" onClick={() => create.reset()}>I have saved it</button>
            </div>
          </div>
        ) : (
          <form className="key-form" onSubmit={submit}>
            <label className="field">
              <span>App name</span>
              <input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Support bot" disabled={create.isPending} />
            </label>
            <button type="submit" className="btn-red" disabled={!name.trim() || create.isPending}>{create.isPending ? "Making…" : "Make key"}</button>
          </form>
        )}
        {create.isError && <Notice tone="error">{message(create.error)}</Notice>}
        <p className="quiet">Keep it on your server as <code>STABLE_KEY</code>. Never put it in a website or mobile app, where anyone can read it.</p>
      </section>

      <section className="setup setup-apps">
        <h2>3. See it connect</h2>
        {keys.isError ? <Notice tone="error">{message(keys.error)}</Notice> : keys.isPending ? <p className="quiet">Loading…</p> : !keys.data.length ? (
          <p className="quiet">Your apps appear here after you make a key.</p>
        ) : (
          <ul className="apps">{[...active, ...off].map((k) => <App key={k.id} k={k} canStop={admin} onOff={refresh} />)}</ul>
        )}
      </section>
    </>
  );
}

function App({ k, canStop, onOff }: { k: ApiKey; canStop: boolean; onOff: () => void }) {
  const revoke = useMutation({ mutationFn: () => revokeKey(k.id), onSuccess: onOff });
  const state = k.revoked_at ? "off" : k.last_used_at ? "on" : "waiting";
  return (
    <li className={state}>
      <i className="lamp" aria-hidden="true" />
      <div>
        <strong>{k.name}</strong>
        <p className="quiet" aria-live="polite">
          {k.revoked_at ? `Switched off ${when(k.revoked_at)}`
            : k.last_used_at ? <>Connected. Last check {when(k.last_used_at)}. <Link className="inline-link" to="/app/history">See checks</Link></>
              : "Waiting for its first check"}
        </p>
        <p className="quiet"><code>{k.prefix}…</code></p>
        {revoke.isError && <Notice tone="error">{message(revoke.error)}</Notice>}
      </div>
      {!k.revoked_at && canStop && (
        <ConfirmButton label="Switch off" question="Apps using this key stop working." confirm="Switch off" onConfirm={() => revoke.mutate()} busy={revoke.isPending} />
      )}
    </li>
  );
}

/* --------------------------------- code --------------------------------- */
function Code() {
  return (
    <section className="setup setup-code">
      <h2>2. Copy the code</h2>
      <CodeBox samples={CODE} />
    </section>
  );
}

/* ------------------------------- reference ------------------------------ */
type Rows = [string, string][];
const SENT: Rows = [
  ["question", "What your user asked. Required, up to 4,000 characters. \"prompt\" also works."],
  ["answer", "Your AI's answer, up to 4,000 characters. Leave it out and Stable answers the question itself, three times, and compares the answers. That is slower."],
  ["model", "Optional: the model that wrote the answer. It is shown in your numbers, and Stable tries to have another company's AI judge it."],
  ["context", "Optional: what was said before, as text or as a list of { role, content }. Up to 4,000 characters."],
  ["documents", "Optional: up to 10 texts to compare the answer with, each { title, text }, 20,000 characters together. Your saved documents are always used too."],
  ["verification_level", "Optional: fast, standard or deep. Fast asks one AI once and looks nothing up outside your documents. Standard adds sources, and a second opinion when the first AI is unsure. Deep always asks a second AI and only passes what a source proves. Without it, your workspace's setting is used."],
  ["application_id", "Optional: your own name for the app or feature, up to 100 characters. You can filter your history by it."],
  ["allow_free_ai", "Optional: true lets this request's documents go to free AI services, which may learn from what they are sent. Without it, your workspace's setting is used."],
  ["verification_policy", "Optional: { on_wrong: correct or block, on_uncertain: warn or block }. Replaces your saved rules for this request."],
  ["organization_id", "Optional: your workspace id. The request is refused when the key belongs to another workspace."],
];
const BACK: Rows = [
  ["verification_id", "The check in your history."],
  ["status", "passed, corrected, blocked or uncertain. uncertain means that Stable could not confirm the answer, or that it is wrong and no correction could be confirmed."],
  ["decision", "safe_to_show, use_this_instead, show_with_warning or do_not_show."],
  ["final_answer", "The text to show your user. null when nothing is safe to show."],
  ["original_answer", "The answer you sent, with personal numbers removed."],
  ["corrected_answer", "The better text, when the decision is use_this_instead. It passed a check of its own."],
  ["confidence", "0 to 100: how reliable the answer you sent looks. null when a rule stopped the check before any AI was used. It is an estimate, not a promise."],
  ["explanation", "Why Stable decided this."],
  ["verified", "true only when a source proves what is shown. An answer can pass without proof, when no mistake was found. note then says so."],
  ["claims", "Each claim in the answer: its text, status, the quote and source, and a classification: SUPPORTED, CONTRADICTED, OUTDATED, INSUFFICIENT_EVIDENCE, UNVERIFIABLE or NOT_A_FACTUAL_CLAIM."],
  ["evidence_items", "Each line of a source that says something about a claim: claim, stance (supports, contradicts or disputed), title, url, excerpt, source_type, authority, date, retrieved_at and confidence."],
  ["checked_against", "Where Stable looked: company_documents, calculation, wikipedia and web_search. Each is used, not_used, nothing_found or failed. web_search is not_configured when no search service is connected."],
  ["corrections", "The original and corrected text, its source, and whether it passed a check of its own."],
  ["verification_level, complete", "The level that was used. complete is false when a deep check could not get its second opinion. It is then never passed."],
  ["model_usage", "Each request to an AI service: provider, model, task, ok, latency_ms, tokens and cost_usd. cost_usd is an estimate, or null when the price is not known."],
  ["application_id, created_at", "What you sent, and when the check was done."],
  ["evidence", "confirmed when a source backs every claim, partly, none, or contradicted. null when there was nothing to compare."],
  ["issue", "What was wrong: IncorrectFact, Hallucination, UnsafeOutput, Unverified and others. Pass when nothing was."],
  ["correction_from", "source when the corrected text comes from a source, ai when it is the AI's own knowledge."],
  ["second_opinion", "true when the first AI was unsure and a stronger one decided."],
  ["cached", "true when the same check was done in the last day and its result was used again."],
  ["latency_ms", "How long the check took."],
  ["saved", "false if the check could not be stored in your history."],
];
const PATHS: Rows = [
  ["POST /check", "Checks an answer."],
  ["GET /check/{id}", "Reads one check again."],
  ["GET /history", "Your checks, newest first. Add limit, cursor, status, q, application_id, from or to. next_cursor in the reply gets the next page."],
  ["GET /providers", "The AI services: which are connected, how they did for you, and what the others need."],
  ["GET /usage", "Today's limits and your totals. Add ?days=7 for another period, up to 90."],
  ["GET /health", "Whether Stable is working. Needs no key."],
  ["GET /webhooks", "Your webhooks and the events they can listen to. Webhooks and keys can only be managed by a signed-in owner or admin, never with a key."],
  ["POST /webhooks", "Adds one: { url, events }. The reply holds its signing secret. GET, PATCH, POST (a test call) and DELETE /webhooks/{id} manage it."],
  ["GET /keys", "Your keys, without the keys themselves."],
  ["POST /keys", "Makes a key. Only for a signed-in owner or admin, never with a key."],
  ["DELETE /keys/{id}", "Switches a key off. Also only for a signed-in owner or admin."],
];
const ERRORS: Rows = [
  ["400", "Something in the request is missing or too long. The message says what."],
  ["401", "The key is missing, wrong or switched off."],
  ["403", "The key belongs to another workspace, or your role does not allow this. free_ai_not_allowed: only free AI services are connected, and your settings keep your documents from them."],
  ["404", "There is nothing with that id in your workspace."],
  ["429", "rate_limit: too many requests this minute. daily_limit: today's limit is used up. Wait as long as the Retry-After header says."],
  ["503 no_provider", "Every connected AI service is switched off in your workspace."],
  ["502, 503", "Stable could not finish, and the check was not counted. Wait a little and try again."],
];
const Defs = ({ rows }: { rows: Rows }) => (
  <dl className="defs">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
);

function Reference() {
  return (
    <section className="reference">
      <h2>API reference</h2>
      <details open><summary>Addresses</summary><p>All start with <code>{ENGINE_URL}/api/v1</code>. The version is in the address, so a later version will not break your app.</p><Defs rows={PATHS} /></details>
      <details><summary>What to send</summary><Defs rows={SENT} /></details>
      <details><summary>What comes back</summary><Defs rows={BACK} /><p className="quiet">The first version’s names (prompt, show, verdict, score, reason, safe_to_show, id, time_ms, processing_time_ms) still work.</p></details>
      <details>
        <summary>When it does not work</summary>
        <p>The reply has an <code>error</code> message for people and a <code>code</code> for your program. The safest choice then is not to show the unchecked answer.</p>
        <Defs rows={ERRORS} />
      </details>
      <details>
        <summary>Limits and privacy</summary>
        <ul>
          <li>Each workspace has 100 answer checks and 20 full checks a day, and each key 60 requests a minute.</li>
          <li>A check can take up to a minute.</li>
          <li>Emails and card, bank account, phone and ID numbers and secret keys are removed before checking and saving. This works by pattern and can miss some. Names and addresses are not removed.</li>
          <li>Unless you have documents, the main words of a question are looked up on Wikipedia, and on the web if a search service is connected.</li>
          <li>Stable uses AI to judge AI, so it can be wrong. Do not rely on it alone for medical, legal or money decisions.</li>
        </ul>
      </details>
    </section>
  );
}
