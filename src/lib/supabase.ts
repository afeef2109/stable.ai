import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** Email and password sign-in. Off until Stable has its own email sender: new people would never get
 *  the link that confirms their address. Set to true to show the form and the password setting again. */
export const EMAIL_SIGN_IN: boolean = false;

/** True once Google sign-in is switched on in Supabase. Until then the button would only lead to an error. */
export async function googleIsOn(): Promise<boolean> {
  if (!url || !key) return false;
  try {
    const res = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
    return res.ok && (await res.json()).external?.google === true;
  } catch {
    return false;
  }
}

/** Null until the project address and publishable key are set. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key, { auth: { flowType: "pkce" } }) : null;
