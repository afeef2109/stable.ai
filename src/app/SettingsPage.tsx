import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { EMAIL_SIGN_IN } from "@/lib/supabase";
import { changeWorkspace, listAudit, listTeam } from "./api";
import { ConfirmButton, EVENTS, LEVELS, Load, message, Notice, Ticks, useTitle, when } from "./parts";
import { signOut, useUser } from "./session";
import { Choice, Switch, useSettings } from "./settings";
import { NewPassword } from "./SignIn";
import { AdminOnly, useWorkspace } from "./workspace";

const KEEP: [string, string][] = [["", "Until I delete them"], ["365", "1 year"], ["90", "90 days"], ["30", "30 days"], ["7", "7 days"]];

export default function SettingsPage() {
  useTitle("Settings");
  const user = useUser();
  const { admin, place } = useWorkspace();
  const { query, now, save, locked } = useSettings();
  const set = save.mutate;
  return (
    <div className="col flow">
      <h1>Settings</h1>
      {!admin && <AdminOnly />}
      <section className="panel">
        <h2>Workspace</h2>
        <Name />
        <p className="quiet">Workspace id: <code>{place.id}</code></p>
      </section>
      <Load query={query}>
        {() => now && (
          <>
            <section className="panel rules">
              <h2>Notifications</h2>
              <Switch name="In the dashboard" on={now.dashboard_alerts} disabled={locked} onChange={(v) => set({ dashboard_alerts: v })}><p>They appear under Notifications.</p></Switch>
              {now.dashboard_alerts && <Ticks legend="Tell us when" options={Object.entries(EVENTS)} value={now.alert_events} disabled={locked} onChange={(v) => set({ alert_events: v })} />}
              <Switch name="By email" on={now.email_alerts} disabled={locked} onChange={(v) => set({ email_alerts: v })}><p>For wrong, made-up or unsafe answers. Up to 5 a day, to the person whose key or account ran the check. The email has a link, not the text of the answer.</p></Switch>
              <p>To tell your own server, add a <Link className="inline-link" to="/app/webhooks">webhook</Link>.</p>
            </section>
            <section className="panel rules">
              <h2>Checking and data</h2>
              <Choice name="How carefully to check" value={now.verification_level} disabled={locked} onChange={(v) => set({ verification_level: v })} options={LEVELS}>
                <p>Fast asks one AI once, looks nothing up outside your documents, and says “not confirmed” when it has no proof. Standard adds sources, and a second opinion when the first AI is unsure. Deep always asks a second AI and only passes what a source proves. An app can choose another level for one request.</p>
              </Choice>
              <Switch name="Pass only what a source proves" on={now.require_evidence} disabled={locked} onChange={(v) => set({ require_evidence: v })}><p>Without this, the Standard level also passes common knowledge that no source mentions. More right answers will get a warning.</p></Switch>
              <Choice name="Choose the checking AI by" value={now.routing} disabled={locked} onChange={(v) => set({ routing: v })} options={[["fastest", "Speed"], ["cheapest", "Price"], ["reliable", "Fewest failures"]]}>
                <p>Stable compares the AI services it can use by how they really did in the last day.</p>
              </Choice>
              <Choice name="Keep checks for" value={String(now.retention_days ?? "")} disabled={locked} onChange={(v) => set({ retention_days: v ? Number(v) : null })} options={KEEP}>
                <p>Older checks are deleted for good, some time after your next checks. You cannot get them back.</p>
              </Choice>
            </section>
          </>
        )}
      </Load>
      {save.isError && <Notice tone="error">{message(save.error)}</Notice>}
      <section className="panel">
        <h2>Your account</h2>
        <p>{user.email}</p>
        {EMAIL_SIGN_IN && <Password />}
        <ConfirmButton label="Sign out on every device" question="You will need to sign in again everywhere." confirm="Sign out" onConfirm={() => signOut(true)} />
      </section>
      {admin && <Audit />}
    </div>
  );
}

function Name() {
  const user = useUser();
  const { place, admin } = useWorkspace();
  const queryClient = useQueryClient();
  const [name, setName] = useState(place.name);
  const save = useMutation({ mutationFn: () => changeWorkspace({ name: name.trim() }), onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["places", user.id] }); queryClient.invalidateQueries({ queryKey: ["audit", place.id] }); } });
  const submit = (e: FormEvent) => { e.preventDefault(); save.mutate(); };
  return (
    <form className="key-form" onSubmit={submit}>
      <label className="field"><span>Company or team name</span><input value={name} maxLength={80} disabled={!admin} onChange={(e) => setName(e.target.value)} /></label>
      <button type="submit" className="btn-red" disabled={!admin || !name.trim() || name.trim() === place.name || save.isPending}>{save.isPending ? "Saving…" : "Save"}</button>
      {save.isError && <Notice tone="error">{message(save.error)}</Notice>}
    </form>
  );
}

function Password() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  if (saved) return <Notice>Your password is saved.</Notice>;
  if (!open) return <div><button type="button" className="btn-small" onClick={() => setOpen(true)}>Set a password</button></div>;
  return <NewPassword label="Save password" onDone={() => setSaved(true)} />;
}

const ACTION: Record<string, string> = {
  "key.created": "Made a key", "key.revoked": "Switched off a key", "settings.changed": "Changed settings", "workspace.renamed": "Renamed the workspace",
  "webhook.created": "Added a webhook", "webhook.deleted": "Deleted a webhook", "webhook.changed": "Changed a webhook", "team.invited": "Made an invitation", "team.invitation_cancelled": "Cancelled an invitation",
  "team.joined": "Joined the team", "team.role_changed": "Changed a role", "team.removed": "Removed someone", "team.left": "Left the team",
};

function Audit() {
  const { place } = useWorkspace();
  const log = useQuery({ queryKey: ["audit", place.id], queryFn: listAudit });
  const team = useQuery({ queryKey: ["team", place.id], queryFn: listTeam });
  const name = (id: string | null) => team.data?.find((m) => m.user_id === id)?.email || "Someone who left";
  // Details can hold a person's id; show the email instead.
  const detail = (t: string | null) => t?.replace(/^[0-9a-f-]{36}/, (id) => name(id)) || "";
  return (
    <section className="panel">
      <h2>Audit log</h2>
      <Load query={log} empty="No changes yet.">
        {(rows) => (
          <div className="table-wrap tall">
            <table>
              <thead><tr><th>When</th><th>Who</th><th>What</th><th>Details</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r.id}><td>{when(r.created_at)}</td><td>{name(r.actor)}</td><td>{ACTION[r.action] || r.action}</td><td>{detail(r.detail)}</td></tr>)}</tbody>
            </table>
          </div>
        )}
      </Load>
    </section>
  );
}
