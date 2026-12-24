import { useEffect } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { join } from "./api";
import { message, Notice, useTitle } from "./parts";
import { useSession } from "./session";
import { SignInPage } from "./SignIn";
import { useMaybeWorkspace } from "./workspace";

const route = getRouteApi("/app/join");
const KEY = "stable-invite"; // kept while the person signs in or confirms their email
export const savedInvite = () => localStorage.getItem(KEY);

export default function JoinPage() {
  useTitle("Join a workspace");
  const { status } = useSession();
  const work = useMaybeWorkspace();
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const token = search.token;
  useEffect(() => {
    // Once signed in, the address holds the invitation, so the saved one must not bring the person back here.
    if (status === "in") localStorage.removeItem(KEY);
    else if (token) localStorage.setItem(KEY, token);
  }, [status, token]);
  const leave = () => navigate({ to: "/app", search: {}, replace: true });
  const accept = useMutation({
    mutationFn: () => join(token!),
    onSuccess: async (r) => { await leave(); work?.open(r.organization_id); },
  });

  if (status !== "in") return <SignInPage start="up" note={token ? "You were invited to a team on Stable. Create an account or sign in to join it." : undefined} />;
  return (
    <div className="col narrow stack-gap">
      <h1>Join a workspace</h1>
      {!token ? <Notice>This link has no invitation in it. Ask for a new one.</Notice> : (
        <p className="lead">You were invited to a team on Stable. You will see its checks, documents and numbers. Your own workspace stays as it is.</p>
      )}
      {accept.isError && <Notice tone="error">{message(accept.error)}</Notice>}
      <div className="actions">
        {token && !accept.isError && <button type="button" className="btn-red" disabled={accept.isPending} onClick={() => accept.mutate()}>{accept.isPending ? "Joining…" : "Join"}</button>}
        <button type="button" className="btn-small" onClick={leave}>{token && !accept.isError ? "Not now" : "Go to Stable"}</button>
      </div>
    </div>
  );
}
