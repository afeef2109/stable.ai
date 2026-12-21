import { useState } from "react";
import { signIn, useSession } from "./session";
import { message, Notice, useTitle } from "./parts";

/** GitHub or Supabase sends people back with the reason in the address when sign-in fails. */
function returnedError() {
  const p = new URLSearchParams(`${window.location.search.slice(1)}&${window.location.hash.slice(1)}`);
  if (!p.get("error")) return null;
  return p.get("error") === "access_denied" ? "Sign-in was cancelled." : "GitHub sign-in did not finish. Try again.";
}

/** The button, or the reason there is none. */
export function SignInButton() {
  const { status } = useSession();
  const [error, setError] = useState(returnedError);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn();
    } catch (e) {
      setError(message(e));
      setBusy(false);
    }
  };
  if (status === "not-configured") return <Notice>Accounts are not open yet. You can still try the demo on the home page.</Notice>;
  return (
    <>
      {error && <Notice tone="error">{error}</Notice>}
      <button type="button" className="pill signin-github" onClick={go} disabled={busy}>
        <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="currentColor">
          <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z" />
        </svg>
        <span>{busy ? "Opening GitHub…" : "Continue with GitHub"}</span>
      </button>
    </>
  );
}

export function SignInPage() {
  useTitle("Sign in");
  return (
    <div className="gate">
      <div className="gate-art" style={{ backgroundImage: `url(${import.meta.env.BASE_URL}hero-poster.jpg)` }} />
      <section className="gate-in">
        <h1>Check what your AI says before anyone sees it</h1>
        <p>Stable marks wrong answers, suggests better ones, and tells you what is safe to show.</p>
        <SignInButton />
        <p className="quiet">Your checks are saved to your account. Delete them at any time.</p>
      </section>
    </div>
  );
}
