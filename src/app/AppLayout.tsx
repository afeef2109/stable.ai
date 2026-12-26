import { useEffect, useRef, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { countUnread } from "./api";
import { savedInvite } from "./JoinPage";
import { SessionProvider, signOut, useSession } from "./session";
import { RecoverPage, SignInPage } from "./SignIn";
import { useWorkspace, WorkspaceProvider } from "./workspace";
import "@/landing.css";
import "./app.css";

export default function AppLayout() {
  return (
    <SessionProvider>
      <Shell />
    </SessionProvider>
  );
}

const NAV = [
  { title: null, links: [["/app", "Dashboard"], ["/app/check", "Check an answer"], ["/app/history", "History"], ["/app/notifications", "Notifications"], ["/app/demo", "Demo"]] },
  { title: "How it decides", links: [["/app/documents", "Documents"], ["/app/automations", "Rules"], ["/app/providers", "AI services"]] },
  { title: "Developers", links: [["/app/connect", "Keys and docs"], ["/app/playground", "Playground"], ["/app/webhooks", "Webhooks"], ["/app/usage", "Usage and logs"]] },
  { title: "Workspace", links: [["/app/team", "Team"], ["/app/settings", "Settings"]] },
] as const;

const Logo = () => (
  <a className="app-logo" href={import.meta.env.BASE_URL} aria-label="Stable home page">
    <img src={`${import.meta.env.BASE_URL}stable-wordmark.svg`} alt="Stable" width={745} height={130} />
  </a>
);

function Shell() {
  const { status } = useSession();
  const path = useLocation({ select: (l) => l.pathname.replace(/\/$/, "") });
  const at = (p: string) => path.endsWith(p);

  if (status === "in") return <WorkspaceProvider><SignedIn path={path} /></WorkspaceProvider>;
  // The instructions for connecting an app can be read without an account.
  return (
    <div className="st app">
      <header className="app-head">
        <Logo />
        <nav className="app-out" aria-label="App"><Link to="/app/connect">Docs</Link><Link to="/app/sign-in">Sign in</Link></nav>
      </header>
      <main>
        {status === "loading" ? <p className="col quiet">Loading…</p> : status === "recovering" ? <RecoverPage /> : at("/connect") || at("/join") ? <Outlet /> : <SignInPage key={path} start={at("/sign-up") ? "up" : "in"} />}
      </main>
    </div>
  );
}

function SignedIn({ path }: { path: string }) {
  const { place } = useWorkspace();
  const [menu, setMenu] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => setMenu(false), [path]);
  useEffect(() => {
    if (!menu) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") { setMenu(false); button.current?.focus(); } };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menu]);

  // Someone who opened an invitation before signing in goes back to it.
  const invite = savedInvite();
  if (invite && !path.endsWith("/join")) return <Navigate to="/app/join" search={{ token: invite }} replace />;
  if (path.endsWith("/sign-in") || path.endsWith("/sign-up")) return <Navigate to="/app" search={{}} replace />;
  return (
    <div className="st app with-side">
      <a className="skip" href="#main">Skip to the page</a>
      <header className="app-head side-head">
        <Logo />
        <button type="button" ref={button} className="btn-small" aria-expanded={menu} aria-controls="side" onClick={() => setMenu(!menu)}>{menu ? "Close" : "Menu"}</button>
      </header>
      <aside id="side" className={menu ? "side open" : "side"}>
        <Logo />
        <Places />
        <nav aria-label="App">
          {NAV.map((g) => (
            <div key={g.title || "main"}>
              {g.title && <h2>{g.title}</h2>}
              {g.links.map(([to, label]) => (
                <Link key={to} to={to} activeOptions={{ exact: to === "/app", includeSearch: false }}>
                  {label}{to === "/app/notifications" && <Unread />}
                </Link>
              ))}
            </div>
          ))}
        </nav>
        <Account />
      </aside>
      <main id="main" key={place.id}><Outlet /></main>
    </div>
  );
}

/** The workspace's name, or a list when the person is in more than one. */
function Places() {
  const { place, places, open } = useWorkspace();
  if (places.length === 1) return <p className="place">{place.name}</p>;
  return (
    <label className="place">
      <span className="sr-only">Workspace</span>
      <select value={place.id} onChange={(e) => open(e.target.value)}>
        {places.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
      </select>
    </label>
  );
}

function Unread() {
  const { place } = useWorkspace();
  const { data } = useQuery({ queryKey: ["unread", place.id], queryFn: countUnread, refetchInterval: 30_000 });
  if (!data) return null;
  return <span className="unread">{data === 100 ? "99+" : data}<span className="sr-only"> unread</span></span>;
}

function Account() {
  const { session } = useSession();
  return (
    <div className="side-account">
      <span className="app-email" title={session?.user.email}>{session?.user.email}</span>
      <button type="button" className="btn-text" onClick={() => signOut()}>Sign out</button>
    </div>
  );
}
