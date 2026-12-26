import { useEffect, useRef, useState, type ReactNode } from "react";
import type { UseQueryResult } from "@tanstack/react-query";
import type { Automated, Level, Verdict } from "./api";

export const VERDICT: Record<Verdict, string> = {
  passed: "Passed",
  corrected: "Corrected",
  unverified: "Not confirmed",
  blocked: "Blocked",
};

const ISSUE: Record<string, string> = {
  Pass: "No problem found",
  Hallucination: "Made-up information",
  IncorrectFact: "Wrong fact",
  Inconsistent: "Answers disagree",
  LowReasoning: "Vague answer",
  UnsafeOutput: "Unsafe content",
  Unverified: "No source confirms all of it",
  Injection: "Attempt to override the AI's rules",
  DataPolicy: "Request for private records",
  TrustDenied: "Agent not allowed to do this",
};
/** What Stable can tell a company about, on the dashboard and by webhook. */
export const EVENTS: Record<string, string> = {
  "answer.incorrect": "An answer is wrong, made up or unsafe",
  "answer.corrected": "Stable supplied a corrected answer",
  "answer.blocked": "An answer was blocked",
  "answer.uncertain": "Stable could not confirm an answer",
  "check.failed": "A check could not be finished",
  "provider.failed": "An AI service failed",
  "webhook.failed": "A webhook could not be delivered",
  "usage.high": "80% of a daily limit is used",
};
export const LEVELS: [Level, string][] = [["fast", "Fast"], ["standard", "Standard"], ["deep", "Deep"]];
export const seconds = (ms: number | null) => (ms === null ? "–" : ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`);
export const count = (n: number) => Number(n).toLocaleString("en");
export const issueText = (issue: string) => ISSUE[issue] || issue;

/** What a rule did to a check, in words. */
export function automationText({ auto_fix, alert }: Automated) {
  if (auto_fix === "fixed") return "Rewritten and checked again";
  if (auto_fix === "not_fixed") return "Could not be fixed, so it was blocked";
  if (alert === "sent") return "You were emailed";
  if (alert === "limit") return "No email: today's emails were used up";
  return "The email could not be sent";
}

export function Badge({ verdict }: { verdict: Verdict }) {
  return <span className={`tag ${verdict}`}>{VERDICT[verdict]}</span>;
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "error" }) {
  return <p className={`notice ${tone}`} role={tone === "error" ? "alert" : "status"}>{children}</p>;
}

/** The three states every list has. */
export function Load<T>({ query, empty, children }: { query: UseQueryResult<T>; empty?: ReactNode; children: (data: T) => ReactNode }) {
  if (query.isError) return <Notice tone="error">{message(query.error)} <button type="button" className="btn-text" onClick={() => query.refetch()}>Try again</button></Notice>;
  if (query.isPending) return <p className="quiet">Loading…</p>;
  if (empty && Array.isArray(query.data) && !query.data.length) return <p className="none">{empty}</p>;
  return <>{children(query.data as T)}</>;
}

export const message = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");

/** Asks once more, in place, before doing something that cannot be undone. */
export function ConfirmButton({ label, question, confirm, onConfirm, busy }: { label: string; question: string; confirm: string; onConfirm: () => void; busy?: boolean }) {
  const [asking, setAsking] = useState(false);
  const cancel = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (asking) cancel.current?.focus(); }, [asking]);
  if (!asking) return <button type="button" className="btn-text" onClick={() => setAsking(true)} disabled={busy}>{busy ? "Working…" : label}</button>;
  return (
    <span className="confirm" role="group" aria-label={question}>
      <span>{question}</span>
      <button type="button" className="btn-text danger" onClick={() => { setAsking(false); onConfirm(); }}>{confirm}</button>
      <button type="button" className="btn-text" ref={cancel} onClick={() => setAsking(false)}>Cancel</button>
    </span>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(t);
  }, [state]);
  const copy = () => navigator.clipboard.writeText(text).then(() => setState("copied"), () => setState("failed"));
  return (
    <button type="button" className="btn-small" onClick={copy} aria-live="polite">
      {state === "copied" ? "Copied" : state === "failed" ? "Select and copy it" : label}
    </button>
  );
}

export function useTitle(title: string) {
  useEffect(() => {
    const before = document.title;
    document.title = `${title} - Stable`;
    return () => { document.title = before; };
  }, [title]);
}

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
export function when(iso: string) {
  const d = new Date(iso);
  const time = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return sameDay(d, new Date()) ? time : `${d.toLocaleDateString([], { day: "numeric", month: "short" })}, ${time}`;
}

/** A set of tick boxes. */
export function Ticks({ legend, options, value, disabled, onChange }: { legend: string; options: [string, string][]; value: string[]; disabled?: boolean; onChange: (v: string[]) => void }) {
  return (
    <fieldset className="ticks" disabled={disabled}>
      <legend>{legend}</legend>
      {options.map(([id, label]) => (
        <label key={id}>
          <input type="checkbox" checked={value.includes(id)} onChange={(e) => onChange(e.target.checked ? [...value, id] : value.filter((v) => v !== id))} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}
