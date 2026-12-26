import { supabase } from "@/lib/supabase";
import { signOut } from "./session";

export const ENGINE_URL = (
  (import.meta.env.VITE_STABLE_ENGINE_URL as string | undefined) || "https://ai-reliability-engine.vercel.app"
).replace(/\/$/, "");

export type Verdict = "passed" | "corrected" | "unverified" | "blocked";
/** Older checks have only a title and an address. A company's own document has no address. */
export type Source = { title: string; url: string | null; type?: string; authority?: "high" | "medium" | "low"; date?: string | null; retrieved_at?: string };
export type ClaimClass = "SUPPORTED" | "CONTRADICTED" | "INSUFFICIENT_EVIDENCE" | "OUTDATED" | "UNVERIFIABLE" | "NOT_A_FACTUAL_CLAIM";
export type Level = "fast" | "standard" | "deep";
export type ModelCall = { provider: string; model: string; task: string; ok: boolean; latency_ms: number; input_tokens: number | null; output_tokens: number | null; cost_usd: number | null; fallback: boolean };
export type Claim = {
  text: string;
  about: "company" | "general";
  status: "supported" | "contradicted" | "doubtful" | "unconfirmed";
  quote: string | null;
  source: Source | null;
  classification?: ClaimClass;
  confidence?: "high" | "medium" | "low" | null;
  note?: string;
  disagreement?: { quote: string; source: Source };
};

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
  evidence: "confirmed" | "partly" | "none" | "contradicted" | null;
  claims: Claim[] | null;
  correction_from: "source" | "ai" | null;
  removed: string[] | null;
  time_ms: number | null;
  auto_fix: "fixed" | "not_fixed" | null;
  alert: "sent" | "failed" | "limit" | null;
  correction_checked: boolean | null;
  second_opinion: boolean;
  cached: boolean;
};
export type CheckReply = Result & { id: string | null; saved: boolean; safe_to_show: boolean; model: string | null };
export type SavedCheck = Result & {
  id: string;
  created_at: string;
  prompt: string;
  outputs: string[];
  source: "dashboard" | "api";
  app: string | null;
  answer_model: string | null;
  provider: string | null;
  eval_model: string | null;
  // Missing until the newest database file is run, and on older checks.
  application_id?: string | null;
  verification_level?: Level | null;
  details?: { complete: boolean; checked_against: Record<string, string> | null; calls: ModelCall[] } | null;
};
export type CheckRow = Pick<SavedCheck, "id" | "created_at" | "prompt" | "verdict" | "issue" | "score" | "source" | "app" | "answer_model">;
export type Automated = Pick<SavedCheck, "auto_fix" | "alert">;
export type AutomatedRow = Automated & Pick<SavedCheck, "id" | "created_at" | "prompt" | "verdict" | "source" | "app">;
export type Role = "owner" | "admin" | "member";
export type Settings = {
  auto_fix: boolean;
  block_made_up: boolean;
  on_wrong: "correct" | "block";
  on_uncertain: "warn" | "block";
  email_alerts: boolean;
  dashboard_alerts: boolean;
  routing: "fastest" | "cheapest" | "reliable";
  retention_days: number | null;
  verification_level: Level;
  require_evidence: boolean;
  free_ai: "allow" | "no_documents" | "never";
  provider_order: string[];
  providers_off: string[];
  alert_events: string[];
};
/** What the engine does until the newest database file is run. */
const BEFORE = { verification_level: "standard", require_evidence: false, free_ai: "allow", provider_order: [], providers_off: [], alert_events: ["answer.incorrect"] };
export type Place = { id: string; name: string; role: Role };
export type Doc = { id: string; title: string; content: string; created_at: string };
export type ApiKey = { id: string; name: string; prefix: string; created_at: string; last_used_at: string | null; revoked_at: string | null };

/** Messages that are safe to show as they are. */
export class AppError extends Error {}

/* ------------------------------ workspace ------------------------------ */
// The workspace on screen. Every request names it, and every list is limited to it.
let org = "";
export const setOrg = (id: string) => { org = id; };

export async function listPlaces(userId: string): Promise<Place[]> {
  const [members, names] = await Promise.all([
    supabase!.from("organization_members").select("organization_id,role").eq("user_id", userId).order("created_at"),
    supabase!.from("organizations").select("id,name"),
  ]);
  if (members.error || names.error) throw fail("load your workspace");
  // A new account has none until the engine makes it.
  if (!members.data.length) return (await engine<{ workspaces: Place[] }>("/api/v1/workspace", "GET")).workspaces;
  return members.data.map((m) => ({ id: m.organization_id, role: m.role as Role, name: names.data.find((n) => n.id === m.organization_id)?.name || "Workspace" }));
}

/* ------------------------------- engine -------------------------------- */
export async function engineRaw(path: string, method: string, body?: unknown): Promise<{ status: number; reply: any }> {
  const { data } = await supabase!.auth.getSession();
  if (!data.session) throw new AppError("You are signed out. Sign in again.");
  let res: Response;
  try {
    res = await fetch(`${ENGINE_URL}${path}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.session.access_token}`, ...(org ? { "X-Stable-Workspace": org } : {}) },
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
  return { status: res.status, reply };
}
async function engine<T>(path: string, method: string, body?: unknown): Promise<T> {
  const { status, reply } = await engineRaw(path, method, body);
  if (status >= 400 || !reply) throw new AppError(reply?.error || "Stable did not finish this. Try again in a moment.");
  return reply as T;
}

export type Ask = { question: string; answer?: string; model?: string; context?: string; verification_level?: Level };
export const runCheck = (ask: Ask) => engine<CheckReply>("/api/v1/check", "POST", ask);
export const createKey = (name: string) => engine<ApiKey & { key: string }>("/api/v1/keys", "POST", { name });
export const revokeKey = (id: string) => engine<{ ok: true }>(`/api/v1/keys/${id}`, "DELETE");
export const changeWorkspace = (change: { name?: string; settings?: Partial<Settings> }) => engine<{ name: string; settings: Settings }>("/api/v1/workspace", "PATCH", change);

/* --------------------------------- team -------------------------------- */
export type Member = { user_id: string; role: Role; email: string | null; created_at: string };
export type Invitation = { id: string; role: Role; created_at: string; expires_at: string };
export async function listTeam(): Promise<Member[]> {
  const { data, error } = await supabase!.from("organization_members").select("user_id,role,email,created_at").eq("organization_id", org).order("created_at");
  if (error) throw fail("load your team");
  return data as Member[];
}
export async function listInvitations(): Promise<Invitation[]> {
  const { data, error } = await supabase!
    .from("organization_invitations").select("id,role,created_at,expires_at")
    .eq("organization_id", org).is("accepted_at", null).gte("expires_at", new Date().toISOString()).order("created_at", { ascending: false });
  if (error) throw fail("load your invitations");
  return data as Invitation[];
}
export const invite = (role: Role) => engine<Invitation & { token: string }>("/api/v1/team", "POST", { role });
export const cancelInvitation = (id: string) => engine("/api/v1/team?invitation=" + id, "DELETE");
export const changeRole = (user_id: string, role: Role) => engine("/api/v1/team", "PATCH", { user_id, role });
export const removeMember = (user_id: string) => engine("/api/v1/team?user_id=" + user_id, "DELETE");
export const join = (token: string) => engine<{ organization_id: string }>("/api/v1/team/join", "POST", { token });

/* ------------------------------- webhooks ------------------------------ */
export type Hook = { id: string; url: string; created_at: string; events?: string[] };
export type Delivery = { id: string; webhook_id: string; check_id: string | null; event: string; ok: boolean; status: number | null; attempts: number; error: string | null; created_at: string };
export async function listHooks(): Promise<Hook[]> {
  const { data, error } = await supabase!.from("webhooks").select("*").eq("organization_id", org).order("created_at");
  if (error) throw fail("load your webhooks");
  return data as Hook[];
}
export async function listDeliveries(): Promise<Delivery[]> {
  const { data, error } = await supabase!
    .from("webhook_deliveries").select("id,webhook_id,check_id,event,ok,status,attempts,error,created_at")
    .eq("organization_id", org).order("created_at", { ascending: false }).limit(20);
  if (error) throw fail("load the deliveries");
  return data as Delivery[];
}
export const createHook = (url: string, events?: string[]) => engine<Hook & { secret: string }>("/api/v1/webhooks", "POST", { url, events });
export const changeHook = (id: string, events: string[]) => engine<Hook>("/api/v1/webhooks/" + id, "PATCH", { events });
export const hookSecret = (id: string) => engine<{ secret: string }>("/api/v1/webhooks/" + id, "GET");
export const testHook = (id: string) => engine<{ ok: boolean; status: number | null; attempts: number; error: string | null }>("/api/v1/webhooks/" + id, "POST");
export const deleteHook = (id: string) => engine("/api/v1/webhooks/" + id, "DELETE");

/* --------------------------- numbers and logs -------------------------- */
export type Stats = {
  checked: number; passed: number; corrected: number; unverified: number; blocked: number;
  incorrect: number; from_api: number; cached: number;
  typical_ms: number | null; average_ms: number | null; slow_ms: number | null;
  days: ({ day: string } & Record<Verdict, number>)[];
  answer_models: { model: string; checked: number; incorrect: number }[];
  providers: { provider: string; model: string; calls: number; ok: number; fallbacks: number; typical_ms: number | null; input_tokens: number | null; output_tokens: number | null; cost_usd: number | null }[];
};
export async function getStats(from: Date, to: Date): Promise<Stats> {
  const { data, error } = await supabase!.rpc("workspace_stats", {
    p_organization: org, p_from: from.toISOString(), p_to: to.toISOString(), p_zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  });
  if (error) throw fail("load your numbers");
  return data as Stats;
}
export type Usage = { today: Record<"answer" | "full" | "fix" | "extra" | "email", { used: number; limit: number }>; resets_in_seconds: number; requests_per_minute: number };
export const getUsage = () => engine<Usage>("/api/v1/usage?days=1", "GET");
export type Health = { status: "ok" | "degraded" | "down"; database: string; providers: { provider: string; name: string; status: string; backup: boolean }[] };
export async function getHealth(): Promise<Health> {
  const res = await fetch(ENGINE_URL + "/api/v1/health").catch(() => null);
  const reply = await res?.json().catch(() => null);
  if (!reply?.status) throw new AppError("Could not reach Stable.");
  return reply;
}
export type Provider = {
  provider: string; name: string; backup: boolean; connected: boolean; free: boolean; enabled: boolean;
  status: "not connected" | "not used yet" | "working" | "resting"; models: { fast: string[]; strong: string[] }; needs: string[];
  requests: number; failed: number; error_rate: number | null; took_over: number; typical_ms: number | null; tokens: number; cost_usd: number | null;
};
export type Providers = { available: boolean; web_search: string | null; order: string[]; free_ai: Settings["free_ai"]; period_days: number; providers: Provider[] };
export const getProviders = () => engine<Providers>("/api/v1/providers?days=30", "GET");
export type LogRow = { id: number; api_key_id: string | null; method: string; path: string; status: number; code: string | null; time_ms: number; created_at: string };
export async function listLogs(failedOnly: boolean): Promise<LogRow[]> {
  let q = supabase!.from("request_logs").select("id,api_key_id,method,path,status,code,time_ms,created_at").eq("organization_id", org);
  if (failedOnly) q = q.gte("status", 400);
  const { data, error } = await q.order("created_at", { ascending: false }).limit(50);
  if (error) throw fail("load the request log");
  return data as LogRow[];
}
export type AuditRow = { id: number; actor: string | null; action: string; detail: string | null; created_at: string };
export async function listAudit(): Promise<AuditRow[]> {
  const { data, error } = await supabase!.from("audit_logs").select("id,actor,action,detail,created_at").eq("organization_id", org).order("created_at", { ascending: false }).limit(30);
  if (error) throw fail("load the audit log");
  return data as AuditRow[];
}

/* ----------------------------- notifications --------------------------- */
type NoteCheck = Pick<SavedCheck, "id" | "prompt" | "outputs" | "show" | "verdict" | "answer_model" | "app" | "source">;
export type Note = { id: string; check_id: string | null; issue: string; event?: string; detail?: string | null; created_at: string; read_at: string | null; check?: NoteCheck };
export async function listNotes(offset: number): Promise<Note[]> {
  const { data, error } = await supabase!
    .from("notifications").select("*").eq("organization_id", org)
    .order("created_at", { ascending: false }).order("id").range(offset, offset + PAGE - 1);
  if (error) throw fail("load your notifications");
  if (!data.length) return [];
  const ids = data.map((n) => n.check_id).filter(Boolean);
  if (!ids.length) return data;
  const checks = await supabase!.from("checks").select("id,prompt,outputs,show,verdict,answer_model,app,source").in("id", ids);
  if (checks.error) throw fail("load your notifications");
  return data.map((n) => ({ ...n, check: (checks.data as NoteCheck[]).find((c) => c.id === n.check_id) }));
}
/** How many are unread, up to 100. */
export async function countUnread(): Promise<number> {
  const { data, error } = await supabase!.from("notifications").select("id").eq("organization_id", org).is("read_at", null).limit(100);
  if (error) throw fail("load your notifications");
  return data.length;
}
export async function markRead(id?: string) {
  let q = supabase!.from("notifications").update({ read_at: new Date().toISOString() }).eq("organization_id", org).is("read_at", null);
  if (id) q = q.eq("id", id);
  const { error } = await q;
  if (error) throw fail("mark this as read");
}
/** What was sent out because of one check. */
export async function noticesFor(checkId: string) {
  const [notes, hooks] = await Promise.all([
    supabase!.from("notifications").select("id").eq("check_id", checkId),
    supabase!.from("webhook_deliveries").select("id,ok").eq("check_id", checkId),
  ]);
  if (notes.error || hooks.error) throw fail("load what was sent");
  return { notified: notes.data.length > 0, webhooks: hooks.data as { id: string; ok: boolean }[] };
}

/* ------------------------------- history ------------------------------- */
// The database only returns rows of workspaces the person is in; these ask for the open one.
export const PAGE = 25;
const fail = (what: string) => new AppError(`Could not ${what}. Try again.`);

export type Find = { only?: Verdict; q?: string; from?: string; to?: string; by?: "oldest" | "score"; source?: "api" | "dashboard" };
const LIST = "id,created_at,prompt,verdict,issue,score,source,app,answer_model";

function find(fields: string, { only, q, from, to, by, source }: Find) {
  let query = supabase!.from("checks").select(fields).eq("organization_id", org);
  if (only) query = query.eq("verdict", only);
  if (source) query = query.eq("source", source);
  if (from) query = query.gte("created_at", new Date(`${from}T00:00:00`).toISOString());
  if (to) query = query.lt("created_at", new Date(new Date(`${to}T00:00:00`).getTime() + 86_400_000).toISOString());
  if (q) query = query.ilike("prompt", `%${q.replace(/[\\%_]/g, "\\$&")}%`);
  if (by === "score") query = query.order("score", { ascending: true, nullsFirst: true });
  return query.order("created_at", { ascending: by === "oldest" }).order("id");
}
export async function listChecks(offset: number, what: Find): Promise<CheckRow[]> {
  const { data, error } = await find(LIST, what).range(offset, offset + PAGE - 1);
  if (error) throw fail("load your history");
  return data as unknown as CheckRow[];
}

const COLUMNS = ["created_at", "id", "prompt", "outputs", "verdict", "issue", "show", "reason", "score", "evidence", "answer_model", "provider", "time_ms", "source", "app"] as const;
// A cell that starts like a formula could run in a spreadsheet, so it is made plain text.
const cell = (v: unknown) => {
  const t = v === null || v === undefined ? "" : Array.isArray(v) ? v.join("\n---\n") : String(v);
  return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replaceAll('"', '""')}"`;
};
export const MAX_EXPORT = 5000;
export async function exportChecks(what: Find): Promise<{ csv: string; rows: number }> {
  const rows: Record<string, unknown>[] = [];
  while (rows.length < MAX_EXPORT) {
    const { data, error } = await find(COLUMNS.join(","), what).range(rows.length, rows.length + 499);
    if (error) throw fail("export your history");
    rows.push(...(data as unknown as Record<string, unknown>[]));
    if (data.length < 500) break;
  }
  return { csv: [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => cell(r[c])).join(","))].join("\r\n"), rows: rows.length };
}

export async function getCheck(id: string): Promise<SavedCheck | null> {
  const { data, error } = await supabase!
    .from("checks")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw fail("load this check");
  return data as SavedCheck | null;
}

export async function deleteCheck(id: string) {
  const { error } = await supabase!.from("checks").delete().eq("id", id);
  if (error) throw fail("delete this check");
}

export async function deleteAllChecks() {
  const { error } = await supabase!.from("checks").delete().eq("organization_id", org);
  if (error) throw fail("delete your history");
}

/* ----------------------------- automations ----------------------------- */
export async function getSettings(): Promise<Settings> {
  const { data, error } = await supabase!
    .from("organization_settings").select("*")
    .eq("organization_id", org).maybeSingle();
  if (error || !data) throw fail("load your settings");
  return { ...BEFORE, ...data } as Settings;
}

/** The latest checks where a rule did something. */
export async function listAutomated(): Promise<AutomatedRow[]> {
  const { data, error } = await supabase!
    .from("checks")
    .select("id,created_at,prompt,verdict,source,app,auto_fix,alert")
    .eq("organization_id", org)
    .eq("automated", true)
    .order("created_at", { ascending: false })
    .limit(PAGE);
  if (error) throw fail("load what Stable did");
  return data as AutomatedRow[];
}

/* ------------------------------ documents ------------------------------ */
export const MAX_DOCUMENTS = 10; // the same limits as the database
export const MAX_DOCUMENT_CHARS = 20_000;

export async function listDocuments(): Promise<Doc[]> {
  const { data, error } = await supabase!.from("documents").select("id,title,content,created_at").eq("organization_id", org).order("created_at", { ascending: false });
  if (error) throw fail("load your documents");
  return data as Doc[];
}

export async function addDocument(title: string, content: string) {
  const { error } = await supabase!.from("documents").insert({ title, content, organization_id: org });
  if (error) throw fail("add this document");
}

export async function deleteDocument(id: string) {
  const { error } = await supabase!.from("documents").delete().eq("id", id);
  if (error) throw fail("delete this document");
}

/* --------------------------------- keys -------------------------------- */
export async function listKeys(): Promise<ApiKey[]> {
  const { data, error } = await supabase!
    .from("api_keys")
    .select("id,name,prefix,created_at,last_used_at,revoked_at")
    .eq("organization_id", org)
    .order("created_at", { ascending: false });
  if (error) throw fail("load your keys");
  return data as ApiKey[];
}
