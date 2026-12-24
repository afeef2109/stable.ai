import { useState, type FormEvent, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { VerdictMorph } from "@/components/site/VerdictMorph";
import { EMAIL_SIGN_IN, googleIsOn } from "@/lib/supabase";
import { askReset, setPassword, signIn, signInWith, signUp, useSession, type Provider } from "./session";
import { message, Notice, useTitle } from "./parts";

/** Google, GitHub or Supabase sends people back with the reason in the address when sign-in fails. */
function returnedError() {
  const p = new URLSearchParams(`${window.location.search.slice(1)}&${window.location.hash.slice(1)}`);
  if (!p.get("error")) return null;
  return p.get("error") === "access_denied" ? "Sign-in was cancelled." : "That link did not work. It may be old, already used, or opened in another browser. Try again.";
}

const NAME: Record<Provider, string> = { google: "Google", github: "GitHub" };
const LOGO: Record<Provider, ReactNode> = {
  google: (
    <svg viewBox="0 0 48 48" aria-hidden="true" width="18" height="18">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  ),
  github: (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="currentColor">
      <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z" />
    </svg>
  ),
};

/** The Google and GitHub buttons, or the reason there are none. */
export function SignInButtons() {
  const { status } = useSession();
  const [error, setError] = useState(returnedError);
  const [busy, setBusy] = useState<Provider | null>(null);
  const { data: google } = useQuery({ queryKey: ["google-is-on"], queryFn: googleIsOn, staleTime: Infinity });
  const go = async (provider: Provider) => {
    setBusy(provider);
    setError(null);
    try {
      await signInWith(provider);
    } catch (e) {
      setError(message(e));
      setBusy(null);
    }
  };
  if (status === "not-configured") return <Notice>Accounts are not open yet. You can still try the demo on the home page.</Notice>;
  const providers: Provider[] = google ? ["google", "github"] : ["github"];
  return (
    <>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="signin-with">
        {providers.map((p) => (
          <button key={p} type="button" className="btn-plain" onClick={() => go(p)} disabled={busy !== null}>
            {LOGO[p]}
            <span>{busy === p ? `Opening ${NAME[p]}…` : `Continue with ${NAME[p]}`}</span>
          </button>
        ))}
      </div>
    </>
  );
}

type Mode = "in" | "up" | "forgot";
const TITLE: Record<Mode, string> = { in: "Sign in to Stable", up: "Create your account", forgot: "Reset your password" };

/** Sign in, sign up or ask for a password email. */
export function SignInPage({ start = "in", note }: { start?: Mode; note?: string }) {
  const { status } = useSession();
  const [mode, setMode] = useState<Mode>(start);
  const [email, setEmail] = useState("");
  const [password, setPasswordText] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const [busy, setBusy] = useState(false);
  useTitle(TITLE[mode]);
  const go = (m: Mode) => { setMode(m); setError(""); setSent(""); setPasswordText(""); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (mode === "in") await signIn(email.trim(), password);
      else if (mode === "up") {
        if (!(await signUp(email.trim(), password))) setSent(`Open the link we sent to ${email.trim()} to finish. Use this same browser.`);
      } else {
        await askReset(email.trim());
        setSent(`If ${email.trim()} has an account, a link is on its way. Open it in this same browser.`);
      }
    } catch (x) {
      setError(message(x));
    }
    setBusy(false);
  };

  return (
    <div className="gate">
      <div className="gate-art"><VerdictMorph /></div>
      <section className="gate-in">
        <h1>{TITLE[mode]}</h1>
        {note && !sent && <p>{note}</p>}
        {sent ? (
          <>
            <Notice>{sent}</Notice>
            <button type="button" className="btn-text" onClick={() => go("in")}>Back to sign in</button>
          </>
        ) : (
          <>
            {mode !== "forgot" && <SignInButtons />}
            {EMAIL_SIGN_IN && status !== "not-configured" && (
              <form className="gate-form" onSubmit={submit}>
                {mode !== "forgot" && <p className="quiet">Or use your email</p>}
                <label className="field"><span>Email</span>
                  <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </label>
                {mode !== "forgot" && (
                  <label className="field"><span>Password{mode === "up" && ", 10 characters or more"}</span>
                    <input type="password" required minLength={mode === "up" ? 10 : undefined} autoComplete={mode === "up" ? "new-password" : "current-password"} value={password} onChange={(e) => setPasswordText(e.target.value)} />
                  </label>
                )}
                {error && <Notice tone="error">{error}</Notice>}
                <button type="submit" className="btn-red" disabled={busy}>
                  {busy ? "One moment…" : mode === "in" ? "Sign in" : mode === "up" ? "Create account" : "Send the link"}
                </button>
              </form>
            )}
            {EMAIL_SIGN_IN ? (
              <p className="gate-links">
                {mode !== "in" && <button type="button" className="btn-text" onClick={() => go("in")}>I have an account</button>}
                {mode !== "up" && <button type="button" className="btn-text" onClick={() => go("up")}>Create an account</button>}
                {mode === "in" && <button type="button" className="btn-text" onClick={() => go("forgot")}>Forgot password</button>}
              </p>
            ) : status !== "not-configured" && <p className="quiet">This signs you in, or makes your account if you are new.</p>}
          </>
        )}
      </section>
    </div>
  );
}

/** One field that saves a new password. Used after a reset email and in Settings. */
export function NewPassword({ label, onDone }: { label: string; onDone: () => void }) {
  const [password, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await setPassword(password);
      setText("");
      onDone();
    } catch (x) {
      setError(message(x));
    }
    setBusy(false);
  };
  return (
    <form className="gate-form" onSubmit={submit}>
      <label className="field"><span>New password, 10 characters or more</span>
        <input type="password" required minLength={10} autoComplete="new-password" value={password} onChange={(e) => setText(e.target.value)} />
      </label>
      {error && <Notice tone="error">{error}</Notice>}
      <button type="submit" className="btn-red" disabled={busy || password.length < 10}>{busy ? "Saving…" : label}</button>
    </form>
  );
}

export function RecoverPage() {
  useTitle("New password");
  const { recovered } = useSession();
  return (
    <div className="gate">
      <div className="gate-art"><VerdictMorph /></div>
      <section className="gate-in">
        <h1>Choose a new password</h1>
        <NewPassword label="Save and continue" onDone={recovered} />
      </section>
    </div>
  );
}
