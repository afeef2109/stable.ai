import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

/* "recovering": the person came from a password email and must choose a new one. */
type State = { status: "loading" | "out" | "in" | "recovering" | "not-configured"; session: Session | null };
const Ctx = createContext<State & { recovered: () => void }>({ status: "loading", session: null, recovered: () => {} });

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<State>({ status: supabase ? "loading" : "not-configured", session: null });

  useEffect(() => {
    if (!supabase) return;
    // Fires once at the start with the stored session, then on every change.
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (!session) queryClient.clear(); // nothing of this person stays behind
      setState((old) => ({
        status: !session ? "out" : event === "PASSWORD_RECOVERY" || old.status === "recovering" ? "recovering" : "in",
        session,
      }));
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return <Ctx.Provider value={{ ...state, recovered: () => setState((s) => ({ ...s, status: "in" })) }}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);

/** Only for pages shown to signed-in people. */
export function useUser(): User {
  const { session } = useSession();
  if (!session) throw new Error("useUser needs a signed-in person");
  return session.user;
}

// Every email, Google and GitHub return to this one address.
const home = () => `${window.location.origin}${import.meta.env.BASE_URL}app`;

export type Provider = "google" | "github";
export async function signInWith(provider: Provider) {
  const { error } = await supabase!.auth.signInWithOAuth({ provider, options: { redirectTo: home() } });
  if (error) throw error;
}

const WORDS: Record<string, string> = {
  invalid_credentials: "That email and password do not match.",
  email_not_confirmed: "Confirm your email first. The link is in the message we sent you.",
  user_already_exists: "There is already an account with this email. Sign in instead.",
  email_exists: "There is already an account with this email. Sign in instead.",
  weak_password: "Choose a longer password that is harder to guess.",
  same_password: "Choose a password you have not used here before.",
  over_email_send_rate_limit: "Too many emails were sent just now. Wait an hour, or continue with GitHub.",
  over_request_rate_limit: "Too many tries. Wait a few minutes.",
  email_provider_disabled: "Email sign-in is not switched on. Continue with GitHub.",
  signup_disabled: "New accounts are closed right now.",
  email_address_invalid: "That email address does not look right.",
  email_address_not_authorized: "We cannot send email to this address yet. Continue with GitHub.",
};
const check = (error: { code?: string } | null) => {
  if (error) throw new Error(WORDS[error.code || ""] || "That did not work. Try again in a moment.");
};

export const signIn = async (email: string, password: string) => check((await supabase!.auth.signInWithPassword({ email, password })).error);
/** True when the person is signed in at once, false when they must confirm their email. */
export async function signUp(email: string, password: string) {
  const { data, error } = await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: home() } });
  check(error);
  return !!data.session;
}
export const askReset = async (email: string) => check((await supabase!.auth.resetPasswordForEmail(email, { redirectTo: home() })).error);
export const setPassword = async (password: string) => check((await supabase!.auth.updateUser({ password })).error);

/** Signs out of this browser, or everywhere. */
export const signOut = (everywhere = false) => supabase?.auth.signOut({ scope: everywhere ? "global" : "local" });
