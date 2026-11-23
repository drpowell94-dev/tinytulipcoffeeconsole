// Shared guard for every /api route. Files prefixed with "_" are not exposed
// as routes by Vercel.
//
// The browser sends the signed-in Supabase session token as
// `Authorization: Bearer <access_token>`. We ask Supabase who that token
// belongs to, then confirm the user is on the coffee team (coffee.is_member()).
// Origin/Referer checks are NOT auth — any script can set those headers.

const SUPABASE_URL = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL ?? "";
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY ?? process.env.VITE_SUPABASE_ANON_KEY ?? "";

/**
 * Returns null when the caller is an authenticated coffee-team member,
 * otherwise a ready-to-return error Response.
 */
export async function requireTeamMember(request: Request): Promise<Response | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return Response.json({ error: "Auth not configured" }, { status: 500 });
  }

  const header = request.headers.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return Response.json({ error: "Unauthorized" }, { status: 401 });

  try {
    // 1. Is this a real, unexpired session?
    const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
    });
    if (!userRes.ok) return Response.json({ error: "Unauthorized" }, { status: 401 });

    // 2. Is that user on the coffee team? Runs as the caller, so RLS applies.
    const memberRes = await fetch(`${SUPABASE_URL}/rest/v1/rpc/is_member`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Content-Profile": "coffee",
        "Accept-Profile": "coffee",
      },
      body: "{}",
    });
    if (!memberRes.ok || (await memberRes.json()) !== true) {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }
    return null;
  } catch {
    return Response.json({ error: "Auth check failed" }, { status: 502 });
  }
}
