import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";

type State = { status: "loading" | "out" | "in" | "not-configured"; session: Session | null };
const Ctx = createContext<State>({ status: "loading", session: null });

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<State>({ status: supabase ? "loading" : "not-configured", session: null });

  useEffect(() => {
    if (!supabase) return;
    // Fires once at the start with the stored session, then on every change.
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) queryClient.clear(); // nothing of this person stays behind
      setState({ status: session ? "in" : "out", session });
    });
    return () => data.subscription.unsubscribe();
  }, [queryClient]);

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>;
}

export const useSession = () => useContext(Ctx);

/** Only for pages shown to signed-in people. */
export function useUser(): User {
  const { session } = useSession();
  if (!session) throw new Error("useUser needs a signed-in person");
  return session.user;
}

export async function signIn() {
  const { error } = await supabase!.auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: `${window.location.origin}${import.meta.env.BASE_URL}app` },
  });
  if (error) throw error;
}

/** Signs out of this browser only. */
export const signOut = () => supabase?.auth.signOut({ scope: "local" });
