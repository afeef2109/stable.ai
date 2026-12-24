import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cancelInvitation, changeRole, invite, listInvitations, listTeam, removeMember, type Member, type Role } from "./api";
import { ConfirmButton, CopyButton, Load, message, Notice, useTitle, when } from "./parts";
import { useUser } from "./session";
import { AdminOnly, useWorkspace } from "./workspace";

const ROLE: Record<Role, string> = { owner: "Owner", admin: "Admin", member: "Member" };

export default function TeamPage() {
  useTitle("Team");
  const { place, admin } = useWorkspace();
  const team = useQuery({ queryKey: ["team", place.id], queryFn: listTeam });
  return (
    <div className="col flow">
      <h1>Team</h1>
      <p className="lead">Everyone here sees the checks, documents and numbers of {place.name}. Nobody outside it can.</p>
      <section className="panel">
        <h2>People</h2>
        <Load query={team}>{(people) => <ul className="people">{people.map((m) => <Person key={m.user_id} m={m} />)}</ul>}</Load>
        <ul className="hints">
          <li>Members can check answers and read everything except webhooks and the audit log.</li>
          <li>Admins can also change keys, documents, rules, webhooks and the team.</li>
          <li>Owners can also change other owners.</li>
        </ul>
      </section>
      {admin ? <Invites /> : <AdminOnly />}
    </div>
  );
}

function Person({ m }: { m: Member }) {
  const user = useUser();
  const { place, admin, open } = useWorkspace();
  const queryClient = useQueryClient();
  const self = m.user_id === user.id;
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["team", place.id] });
    if (self) queryClient.invalidateQueries({ queryKey: ["places", user.id] });
  };
  const role = useMutation({ mutationFn: (r: Role) => changeRole(m.user_id, r), onSuccess: refresh });
  const remove = useMutation({ mutationFn: () => removeMember(m.user_id), onSuccess: () => (self ? open("") : refresh()) });
  const canEdit = place.role === "owner" || (admin && m.role !== "owner");
  const failed = role.error || remove.error;
  return (
    <li>
      <div><strong>{m.email || "No email"}{self && " (you)"}</strong><p className="quiet">Joined {when(m.created_at)}</p></div>
      {canEdit ? (
        <select aria-label={`Role of ${m.email}`} value={role.isPending ? role.variables : m.role} disabled={role.isPending} onChange={(e) => role.mutate(e.target.value as Role)}>
          {(Object.keys(ROLE) as Role[]).filter((r) => r !== "owner" || place.role === "owner").map((r) => <option key={r} value={r}>{ROLE[r]}</option>)}
        </select>
      ) : <span>{ROLE[m.role]}</span>}
      {(canEdit || self) && <ConfirmButton label={self ? "Leave" : "Remove"} question={self ? `Leave ${place.name}?` : "They lose access at once. Their keys keep working until you switch them off."} confirm={self ? "Leave" : "Remove"} onConfirm={() => remove.mutate()} busy={remove.isPending} />}
      {failed && <Notice tone="error">{message(failed)}</Notice>}
    </li>
  );
}

function Invites() {
  const { place } = useWorkspace();
  const queryClient = useQueryClient();
  const [role, setRole] = useState<Role>("member");
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["invitations", place.id] });
  const list = useQuery({ queryKey: ["invitations", place.id], queryFn: listInvitations });
  const make = useMutation({ mutationFn: () => invite(role), onSuccess: refresh, gcTime: 0 });
  const cancel = useMutation({ mutationFn: cancelInvitation, onSuccess: () => { make.reset(); refresh(); } });
  const link = make.data && `${window.location.origin}${import.meta.env.BASE_URL}app/join?token=${make.data.token}`;
  return (
    <section className="panel">
      <h2>Invite someone</h2>
      <p>Make a link and send it to one person yourself. It works once, for 7 days. Whoever opens it first can join, so send it privately.</p>
      <div className="actions">
        <label className="pick"><span>Role</span>
          <select value={role} onChange={(e) => setRole(e.target.value as Role)}><option value="member">Member</option><option value="admin">Admin</option></select>
        </label>
        <button type="button" className="btn-red" disabled={make.isPending} onClick={() => make.mutate()}>{make.isPending ? "Making…" : "Make a link"}</button>
      </div>
      {link && <div className="secret"><p>Copy it now. It is shown only once.</p><code>{link}</code><CopyButton text={link} label="Copy link" /></div>}
      {(make.isError || cancel.isError) && <Notice tone="error">{message(make.error || cancel.error)}</Notice>}
      <Load query={list}>
        {(rows) => rows.length > 0 && (
          <>
            <h3>Not used yet</h3>
            <ul className="people">
              {rows.map((i) => (
                <li key={i.id}>
                  <div><strong>{ROLE[i.role]}</strong><p className="quiet">Made {when(i.created_at)}, works until {when(i.expires_at)}</p></div>
                  <ConfirmButton label="Cancel link" question="The link stops working." confirm="Cancel link" onConfirm={() => cancel.mutate(i.id)} busy={cancel.isPending && cancel.variables === i.id} />
                </li>
              ))}
            </ul>
          </>
        )}
      </Load>
    </section>
  );
}
