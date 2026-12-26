import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { changeHook, createHook, deleteHook, hookSecret, listDeliveries, listHooks, testHook, type Hook } from "./api";
import { CodeBox } from "./CodeBox";
import { ConfirmButton, CopyButton, EVENTS, Load, message, Notice, Ticks, useTitle, when } from "./parts";
import { AdminOnly, useWorkspace } from "./workspace";

const VERIFY = {
  JavaScript: `import { createHmac, timingSafeEqual } from "node:crypto";

// rawBody: the request's text exactly as it arrived, before JSON.parse
export function fromStable(rawBody, signatureHeader, secret) {
  const [, t, sent] = signatureHeader?.match(/^t=(\\d+),v1=([0-9a-f]{64})$/) || [];
  if (!t || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const good = createHmac("sha256", secret).update(\`\${t}.\${rawBody}\`).digest();
  return timingSafeEqual(good, Buffer.from(sent, "hex"));
}`,
  Python: `import hashlib, hmac, re, time

# raw_body: the request's bytes exactly as they arrived
def from_stable(raw_body, signature_header, secret):
    m = re.fullmatch(r"t=(\\d+),v1=([0-9a-f]{64})", signature_header or "")
    if not m or abs(time.time() - int(m[1])) > 300:
        return False
    good = hmac.new(secret.encode(), m[1].encode() + b"." + raw_body, hashlib.sha256)
    return hmac.compare_digest(good.hexdigest(), m[2])`,
  "Other events": `{
  "event": "answer.blocked",
  "created_at": "...",
  "verification": {
    "verification_id": "...",
    "status": "blocked",
    "issue": "UnsafeOutput",
    "confidence": 4,
    "application_id": "support-bot",
    "model": "the name your app sent"
  }
}`,
  "Wrong answer": `{
  "event": "answer.incorrect",
  "created_at": "...",
  "verification": {
    "verification_id": "...",
    "decision": "use_this_instead",
    "question": "What is the capital of Australia?",
    "original_answer": "Sydney.",
    "corrected_answer": "The capital of Australia is Canberra.",
    "model": "the name your app sent",
    "claims": [ ... ]
  }
}`,
};

// A webhook that does not work cannot be told so.
const CHOICES = Object.entries(EVENTS).filter(([id]) => id !== "webhook.failed");

export default function WebhooksPage() {
  useTitle("Webhooks");
  const { admin } = useWorkspace();
  return (
    <div className="col flow">
      <h1>Webhooks</h1>
      <p className="lead">Stable calls your server when something happens, so your team or your software can react.</p>
      {admin ? <Hooks /> : <AdminOnly />}
      <section className="panel">
        <h2>Check that it came from Stable</h2>
        <p>Every call has a <code>Stable-Signature</code> header, made with the webhook’s secret. Refuse calls that do not match.</p>
        <CodeBox samples={VERIFY} />
        <ul className="hints">
          <li>Only <code>answer.incorrect</code> carries the question and the answer, with personal numbers removed. The other events carry ids and results.</li>
          <li>Reply with any 2xx status within 5 seconds. Otherwise Stable tries up to three times over a few seconds.</li>
          <li>The same event can arrive twice. Use <code>verification_id</code> to spot repeats.</li>
        </ul>
      </section>
    </div>
  );
}

function Hooks() {
  const { place } = useWorkspace();
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const [events, setEvents] = useState(["answer.incorrect"]);
  const hooks = useQuery({ queryKey: ["hooks", place.id], queryFn: listHooks });
  const sent = useQuery({ queryKey: ["deliveries", place.id], queryFn: listDeliveries });
  const refresh = () => { queryClient.invalidateQueries({ queryKey: ["hooks", place.id] }); queryClient.invalidateQueries({ queryKey: ["deliveries", place.id] }); };
  const add = useMutation({ mutationFn: () => createHook(url.trim(), events.join() === "answer.incorrect" ? undefined : events), onSuccess: () => { setUrl(""); refresh(); } });
  const submit = (e: FormEvent) => { e.preventDefault(); if (url.trim()) add.mutate(); };
  const host = (id: string) => { const h = hooks.data?.find((x) => x.id === id); return h ? new URL(h.url).host : "Deleted"; };
  return (
    <>
      <section className="panel">
        <h2>Your webhooks</h2>
        <form className="key-form" onSubmit={submit}>
          <label className="field"><span>Address on your server</span><input type="url" value={url} maxLength={500} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/stable" /></label>
          <Ticks legend="Call it when" options={CHOICES} value={events} disabled={add.isPending} onChange={setEvents} />
          <button type="submit" className="btn-red" disabled={!url.trim() || !events.length || add.isPending}>{add.isPending ? "Adding…" : "Add"}</button>
        </form>
        {add.isError && <Notice tone="error">{message(add.error)}</Notice>}
        <Load query={hooks} empty="None yet.">{(rows) => <ul className="people">{rows.map((h) => <Row key={h.id} h={h} onChange={refresh} />)}</ul>}</Load>
      </section>
      <section className="panel">
        <div className="panel-head"><h2>Latest calls</h2><button type="button" className="btn-text" onClick={() => sent.refetch()}>Refresh</button></div>
        <Load query={sent} empty="Stable has not called your server yet.">
          {(rows) => (
            <div className="table-wrap tall">
              <table>
                <thead><tr><th>When</th><th>Where</th><th>Event</th><th>Result</th><th className="num">Tries</th></tr></thead>
                <tbody>{rows.map((d) => <tr key={d.id}><td>{when(d.created_at)}</td><td>{host(d.webhook_id)}</td><td>{d.event === "test" ? "Test" : EVENTS[d.event] || d.event}</td><td>{d.ok ? `Arrived (${d.status})` : `Failed: ${d.error}`}</td><td className="num">{d.attempts}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </Load>
      </section>
    </>
  );
}

function Row({ h, onChange }: { h: Hook; onChange: () => void }) {
  const secret = useMutation({ mutationFn: () => hookSecret(h.id), gcTime: 0 });
  const test = useMutation({ mutationFn: () => testHook(h.id), onSuccess: onChange });
  const remove = useMutation({ mutationFn: () => deleteHook(h.id), onSuccess: onChange });
  const [picked, setPicked] = useState<string[] | null>(null);
  const change = useMutation({ mutationFn: (v: string[]) => changeHook(h.id, v), onSuccess: () => { setPicked(null); onChange(); } });
  const failed = change.error || secret.error || test.error || remove.error;
  return (
    <li className="wide">
      <div><strong>{h.url}</strong><p className="quiet">Added {when(h.created_at)}. {(h.events || ["answer.incorrect"]).map((e) => EVENTS[e] || e).join("; ")}.</p></div>
      <div className="actions">
        <button type="button" className="btn-small" disabled={test.isPending} onClick={() => test.mutate()}>{test.isPending ? "Sending…" : "Send a test"}</button>
        <button type="button" className="btn-small" onClick={() => (secret.data ? secret.reset() : secret.mutate())}>{secret.data ? "Hide secret" : "Show secret"}</button>
        <button type="button" className="btn-small" onClick={() => setPicked(picked ? null : h.events || ["answer.incorrect"])}>{picked ? "Cancel" : "Change events"}</button>
        <ConfirmButton label="Delete" question="Stable stops calling it." confirm="Delete" onConfirm={() => remove.mutate()} busy={remove.isPending} />
      </div>
      {picked && (
        <div className="notice">
          <Ticks legend="Call it when" options={CHOICES} value={picked} disabled={change.isPending} onChange={setPicked} />
          <button type="button" className="btn-small" disabled={!picked.length || change.isPending} onClick={() => change.mutate(picked)}>{change.isPending ? "Saving…" : "Save events"}</button>
        </div>
      )}
      {secret.data && <div className="secret"><p>Keep this on your server only.</p><code>{secret.data.secret}</code><CopyButton text={secret.data.secret} /></div>}
      {test.data && <Notice tone={test.data.ok ? "info" : "error"}>{test.data.ok ? `It arrived. Your server replied ${test.data.status}.` : `It did not arrive: ${test.data.error}, after ${test.data.attempts} ${test.data.attempts === 1 ? "try" : "tries"}.`}</Notice>}
      {failed && <Notice tone="error">{message(failed)}</Notice>}
    </li>
  );
}
