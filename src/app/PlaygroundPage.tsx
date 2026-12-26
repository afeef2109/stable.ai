import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { engineRaw } from "./api";
import { CopyButton, message, Notice, seconds, useTitle } from "./parts";
import { useWorkspace } from "./workspace";

const START = JSON.stringify({
  question: "What is the capital of Australia?",
  answer: "The capital of Australia is Sydney.",
  model: "my-model",
  context: "The person is planning a trip.",
  application_id: "playground",
  verification_level: "standard",
  verification_policy: { on_wrong: "correct", on_uncertain: "warn" },
}, null, 2);

export default function PlaygroundPage() {
  useTitle("Playground");
  const { place } = useWorkspace();
  const queryClient = useQueryClient();
  const [text, setText] = useState(START);
  let body: unknown;
  let wrong = "";
  try { body = JSON.parse(text); } catch (e) { wrong = `This is not valid JSON: ${message(e)}`; }
  const send = useMutation({
    mutationFn: async () => { const t = performance.now(); const r = await engineRaw("/api/v1/check", "POST", body); return { ...r, ms: performance.now() - t }; },
    onSuccess: () => { for (const k of ["checks", "stats", "usage", "unread"]) queryClient.invalidateQueries({ queryKey: [k, place.id] }); },
  });
  const reply = send.data && JSON.stringify(send.data.reply, null, 2);
  return (
    <div className="col flow">
      <h1>Playground</h1>
      <p className="lead">Send a real request and read the real reply. It uses your daily limit and is saved in History.</p>
      <div className="two">
        <section className="panel">
          <div className="panel-head"><h2>POST /api/v1/check</h2><button type="button" className="btn-text" onClick={() => setText(START)}>Reset</button></div>
          <label><span className="sr-only">Request body</span><textarea className="editor" rows={16} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} /></label>
          {wrong && <Notice tone="error">{wrong}</Notice>}
          <div><button type="button" className="btn-red" disabled={!!wrong || send.isPending} onClick={() => send.mutate()}>{send.isPending ? "Checking…" : "Send"}</button></div>
        </section>
        <section className="panel" aria-live="polite">
          <div className="panel-head"><h2>Reply</h2>{reply && <CopyButton text={reply} />}</div>
          {send.isError ? <Notice tone="error">{message(send.error)}</Notice> : send.data ? (
            <>
              <p className={send.data.status < 300 ? "state" : "state bad"}>{send.data.status} in {seconds(send.data.ms)}</p>
              <pre className="reply" tabIndex={0}><code>{reply || "The reply could not be read."}</code></pre>
            </>
          ) : <p className="quiet">{send.isPending ? "This can take up to a minute." : "Press Send to see it."}</p>}
        </section>
      </div>
    </div>
  );
}
