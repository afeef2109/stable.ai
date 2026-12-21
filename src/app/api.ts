import { supabase } from "@/lib/supabase";
import { signOut } from "./session";

export const ENGINE_URL = (
  (import.meta.env.VITE_STABLE_ENGINE_URL as string | undefined) || "https://ai-reliability-engine.vercel.app"
).replace(/\/$/, "");

export type Verdict = "passed" | "corrected" | "unverified" | "blocked";
export type Source = { title: string; url: string };

/** What every check has, whether it was just run or loaded from history. */
export type Result = {
  kind: "full" | "answer";
  verdict: Verdict;
  issue: string;
  show: string | null;
  reason: string | null;
  highlight: string | null;
  score: number | null;
  label: string | null;
  agreement: number | null;
  sources: Source[] | null;
  removed: string[] | null;
  time_ms: number | null;
  auto_fix: "fixed" | "not_fixed" | null;
  alert: "sent" | "failed" | "limit" | null;
};
export type CheckReply = Result & { id: string | null; saved: boolean; safe_to_show: boolean };
export type SavedCheck = Result & {
  id: string;
  created_at: string;
  prompt: string;
  outputs: string[];
  source: "dashboard" | "api";
  app: string | null;
};
export type CheckRow = Pick<SavedCheck, "id" | "created_at" | "prompt" | "verdict" | "issue" | "score" | "source" | "app">;
export type Automated = Pick<SavedCheck, "auto_fix" | "alert">;
export type AutomatedRow = Automated & Pick<SavedCheck, "id" | "created_at" | "prompt" | "verdict" | "source" | "app">;
export type Rules = { auto_fix: boolean; block_made_up: boolean };
export type ApiKey = { id: string; name: string; prefix: string; created_at: string; last_used_at: string | null; revoked_at: string | null };

/** Messages that are safe to show as they are. */
export class AppError extends Error {}

/* ------------------------------- engine -------------------------------- */
async function engine<T>(path: string, method: string, body?: unknown): Promise<T> {
  const { data } = await supabase!.auth.getSession();
  if (!data.session) throw new AppError("You are signed out. Sign in again.");
  let res: Response;
  try {
    res = await fetch(`${ENGINE_URL}${path}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new AppError("Could not reach Stable. Check your internet connection and try again.");
  }
  const reply = await res.json().catch(() => null);
  if (res.status === 401) {
    await signOut();
    throw new AppError("You are signed out. Sign in again.");
  }
  if (!res.ok || !reply) throw new AppError(reply?.error || "Stable did not finish this. Try again in a moment.");
  return reply as T;
}

export const runCheck = (prompt: string, answer?: string) =>
  engine<CheckReply>("/api/v1/check", "POST", answer === undefined ? { prompt } : { prompt, answer });
export const createKey = (name: string) => engine<ApiKey & { key: string }>("/api/v1/keys", "POST", { name });
export const revokeKey = (id: string) => engine<{ ok: true }>(`/api/v1/keys?id=${encodeURIComponent(id)}`, "DELETE");

/* ------------------------------- history ------------------------------- */
// The database only ever returns the signed-in person's own rows.
export const PAGE = 25;
const fail = (what: string) => new AppError(`Could not ${what}. Try again.`);

export async function listChecks(offset: number, { only, q }: { only?: Verdict; q?: string }): Promise<CheckRow[]> {
  let query = supabase!.from("checks").select("id,created_at,prompt,verdict,issue,score,source,app");
  if (only) query = query.eq("verdict", only);
  if (q) query = query.ilike("prompt", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range(offset, offset + PAGE - 1);
  if (error) throw fail("load your history");
  return data as CheckRow[];
}

export async function getCheck(id: string): Promise<SavedCheck | null> {
  const { data, error } = await supabase!
    .from("checks")
    .select("id,created_at,kind,prompt,outputs,verdict,issue,show,reason,highlight,score,label,agreement,sources,removed,time_ms,auto_fix,alert,source,app")
    .eq("id", id)
    .maybeSingle();
  if (error) throw fail("load this check");
  return data as SavedCheck | null;
}

/** Midnight where the person is. */
function midnight() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

export async function todaysVerdicts(): Promise<Verdict[]> {
  const { data, error } = await supabase!.from("checks").select("verdict").gte("created_at", midnight());
  if (error) throw fail("load today's totals");
  return (data as { verdict: Verdict }[]).map((r) => r.verdict);
}

export async function deleteCheck(id: string) {
  const { error } = await supabase!.from("checks").delete().eq("id", id);
  if (error) throw fail("delete this check");
}

export async function deleteAllChecks(userId: string) {
  const { error } = await supabase!.from("checks").delete().eq("user_id", userId);
  if (error) throw fail("delete your history");
}

/* ----------------------------- automations ----------------------------- */
export async function getRules(): Promise<Rules> {
  const { data, error } = await supabase!.from("automations").select("auto_fix,block_made_up").maybeSingle();
  if (error) throw fail("load your rules");
  return (data as Rules | null) || { auto_fix: false, block_made_up: false };
}

export async function setRule(userId: string, change: Partial<Rules>) {
  const { error } = await supabase!.from("automations").upsert({ user_id: userId, ...change }, { onConflict: "user_id" });
  if (error) throw fail("save this rule");
}

/** The latest checks where a rule did something. */
export async function listAutomated(): Promise<AutomatedRow[]> {
  const { data, error } = await supabase!
    .from("checks")
    .select("id,created_at,prompt,verdict,source,app,auto_fix,alert")
    .eq("automated", true)
    .order("created_at", { ascending: false })
    .limit(PAGE);
  if (error) throw fail("load what Stable did");
  return data as AutomatedRow[];
}

export async function todaysAutomated(): Promise<Automated[]> {
  const { data, error } = await supabase!.from("checks").select("auto_fix,alert").eq("automated", true).gte("created_at", midnight());
  if (error) throw fail("load today's totals");
  return data as Automated[];
}

/* --------------------------------- keys -------------------------------- */
export async function listKeys(): Promise<ApiKey[]> {
  const { data, error } = await supabase!
    .from("api_keys")
    .select("id,name,prefix,created_at,last_used_at,revoked_at")
    .order("created_at", { ascending: false });
  if (error) throw fail("load your keys");
  return data as ApiKey[];
}
