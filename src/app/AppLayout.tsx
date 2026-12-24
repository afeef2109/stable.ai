import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { ThemeToggle, useStableTheme } from "@/lib/theme";
import { SessionProvider, signOut, useSession } from "./session";
import { SignInPage } from "./SignIn";
import "@/landing.css";
import "./app.css";

export default function AppLayout() {
  return (
    <SessionProvider>
      <Shell />
    </SessionProvider>
  );
}

function Shell() {
  const { theme, flip } = useStableTheme();
  const { status, session } = useSession();
  // The instructions for connecting an app can be read without an account.
  const open = useLocation({ select: (l) => l.pathname.replace(/\/$/, "").endsWith("/connect") });

  return (
    <div className="st app">
      <header className="app-head">
        <a className="app-logo" href={import.meta.env.BASE_URL} aria-label="Stable home page">
          <img src={`${import.meta.env.BASE_URL}stable-wordmark.svg`} alt="Stable" width={745} height={130} />
        </a>
        <nav className="app-nav" aria-label="App">
          <Link to="/app" activeOptions={{ exact: true, includeSearch: false }}>Check</Link>
          <Link to="/app/history" activeOptions={{ includeSearch: false }}>History</Link>
          <Link to="/app/automations">Automations</Link>
          <Link to="/app/connect"><span className="long">Connect your app</span><span className="short">Connect</span></Link>
        </nav>
        <div className="app-account">
          {session && <span className="app-email">{session.user.email}</span>}
          <ThemeToggle theme={theme} onTheme={flip} />
          {session && <button type="button" className="btn-small" onClick={() => signOut()}>Sign out</button>}
        </div>
      </header>
      <main>
        {status === "loading" ? <p className="col quiet">Loading…</p> : status === "in" || open ? <Outlet /> : <SignInPage />}
      </main>
    </div>
  );
}
