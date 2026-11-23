import { supabase } from "@/services/supabase";

/**
 * fetch() for this app's own /api routes. Attaches the signed-in Supabase
 * session token so the server can verify the caller is on the coffee team.
 */
export async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  const token = data?.session?.access_token;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}
