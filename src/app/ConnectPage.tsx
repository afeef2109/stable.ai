import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createKey, ENGINE_URL, listKeys, revokeKey, type ApiKey } from "./api";
import { ConfirmButton, CopyButton, message, Notice, useTitle, when } from "./parts";
import { useSession } from "./session";
import { SignInButton } from "./SignIn";

const ENDPOINT = `${ENGINE_URL}/api/v1/check`;

const CODE = {
  JavaScript: `const reply = await fetch("${ENDPOINT}", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: \`Bearer \${process.env.STABLE_KEY}\`
  },
  body: JSON.stringify({
    prompt: "What is the capital of Australia?",
    answer: "The capital is Sydney."
  }),
  signal: AbortSignal.timeout(65000)
});
const check = await reply.json();
if (!reply.ok) throw new Error(check.error);

if (check.safe_to_show) {
  console.log(check.show); // show this text to your user
} else {
  console.log("Withheld:", check.issue);
}`,
  Python: `# First: pip install requests
import os, requests

reply = requests.post(
    "${ENDPOINT}",
    headers={"Authorization": f"Bearer {os.environ['STABLE_KEY']}"},
    json={
        "prompt": "What is the capital of Australia?",
        "answer": "The capital is Sydney.",
    },
    timeout=65,
)
check = reply.json()
if not reply.ok:
    raise RuntimeError(check["error"])

if check["safe_to_show"]:
    print(check["show"])  # show this text to your user
else:
    print("Withheld:", check["issue"])`,
  curl: `curl ${ENDPOINT} \\
  -H "Authorization: Bearer $STABLE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"prompt": "What is the capital of Australia?", "answer": "The capital is Sydney."}'`,
};
type Lang = keyof typeof CODE;

export default function ConnectPage() {
  useTitle("Connect your app");
  const { session } = useSession();
  return (
    <div className="col connect">
      <header>
        <h1>Connect your app</h1>
        <p className="lead">Your app sends each AI answer to Stable and gets back the text that is safe to show.</p>
      </header>
      {session ? <Keys userId={session.user.id} /> : (
        <section className="setup setup-key">
          <h2>1. Make a key</h2>
          <p>You need an account first.</p>
          <SignInButton />
        </section>
      )}
      <Code />
      <Reference />
    </div>
  );
}

/* --------------------------------- keys --------------------------------- */
function Keys({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const keys = useQuery({
    queryKey: ["keys", userId],
    queryFn: listKeys,
    // While a key is waiting for its first check, look again every few seconds.
    refetchInterval: (q) => (q.state.data?.some((k) => !k.revoked_at && !k.last_used_at) ? 4000 : false),
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["keys", userId] });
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
        {create.data ? (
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
          <ul className="apps">{[...active, ...off].map((k) => <App key={k.id} k={k} onOff={refresh} />)}</ul>
        )}
      </section>
    </>
  );
}

function App({ k, onOff }: { k: ApiKey; onOff: () => void }) {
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
      {!k.revoked_at && (
        <ConfirmButton label="Switch off" question="Apps using this key stop working." confirm="Switch off" onConfirm={() => revoke.mutate()} busy={revoke.isPending} />
      )}
    </li>
  );
}

/* --------------------------------- code --------------------------------- */
function Code() {
  const [lang, setLang] = useState<Lang>("JavaScript");
  return (
    <section className="setup setup-code">
      <h2>2. Copy the code</h2>
      <div className="code-box">
        <div className="code-head">
          <div role="group" aria-label="Language">
            {(Object.keys(CODE) as Lang[]).map((l) => (
              <button key={l} type="button" aria-pressed={l === lang} onClick={() => setLang(l)}>{l}</button>
            ))}
          </div>
          <CopyButton key={lang} text={CODE[lang]} label="Copy code" />
        </div>
        <pre tabIndex={0}><code>{CODE[lang]}</code></pre>
      </div>
    </section>
  );
}

/* ------------------------------- reference ------------------------------ */
const SENT: [string, string][] = [
  ["prompt", "The question your user asked. Required, up to 4,000 characters."],
  ["answer", "Your AI's answer, up to 4,000 characters. Leave it out and Stable answers the question itself, three times, and compares the answers. That is slower."],
];
const BACK: [string, string][] = [
  ["safe_to_show", "true when there is something safe to show your user."],
  ["show", "The text to show: your answer, a corrected one, or your answer with a warning. Empty (null) when nothing is safe."],
  ["verdict", "passed, corrected, unverified or blocked."],
  ["issue", "What was wrong, for example IncorrectFact. Pass when nothing was."],
  ["reason", "A short explanation from the evaluator."],
  ["highlight", "The risky words in the answer, when Stable can point at them."],
  ["score", "0 to 100. Empty when a rule stopped the check before any AI was used."],
  ["removed", "Kinds of personal data that were removed first."],
  ["auto_fix", "fixed or not_fixed when your rule tried to fix the answer. Otherwise null."],
  ["alert", "sent, failed or limit when your rule blocked a made-up answer. It is about the email. Otherwise null."],
  ["id, saved", "The check in your history. saved is false if it could not be stored."],
];
const ERRORS: [string, string][] = [
  ["400", "Something in the request is missing or too long. The message says what."],
  ["401", "The key is missing, wrong or switched off."],
  ["429", "Your daily limit is used up. It resets at midnight UTC."],
  ["502, 503", "Stable could not finish, and the check was not counted. Wait a little and try again."],
];
const Defs = ({ rows }: { rows: [string, string][] }) => (
  <dl className="defs">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
);

function Reference() {
  return (
    <section className="reference">
      <h2>Details for developers</h2>
      <details><summary>What to send</summary><Defs rows={SENT} /></details>
      <details><summary>What comes back</summary><Defs rows={BACK} /></details>
      <details>
        <summary>When it does not work</summary>
        <p>The reply has an <code>error</code> message and one of these numbers. The safest choice then is not to show the unchecked answer.</p>
        <Defs rows={ERRORS} />
      </details>
      <details>
        <summary>Limits and privacy</summary>
        <ul>
          <li>Each account has 100 answer checks and 20 full checks a day.</li>
          <li>A check can take up to a minute.</li>
          <li>Emails and card, bank account, phone and ID numbers are removed before checking and saving. Names and addresses are not.</li>
          <li>Stable uses AI to judge AI, so it can be wrong. Do not rely on it alone for medical, legal or money decisions.</li>
        </ul>
      </details>
    </section>
  );
}
