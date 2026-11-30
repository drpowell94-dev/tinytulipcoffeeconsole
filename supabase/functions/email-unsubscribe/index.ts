// The unsubscribe link in every campaign email. Public (no login): a GET from the link,
// or the one-click POST mail apps send (List-Unsubscribe-Post). The signed token proves
// the link came from one of our emails. The address goes on email_unsubscribes, and
// send-campaign-email skips it from then on.
// Deploy without JWT checks: supabase functions deploy email-unsubscribe --no-verify-jwt
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.38.0";
import { normalizeEmail, validToken } from "../_shared/unsubscribe.ts";

const page = (title: string, text: string, status = 200) =>
  new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>` +
      `<body style="margin:0;background:#fffbf4;color:#3d2013;font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh">` +
      `<main style="max-width:28rem;padding:2rem;text-align:center"><h1 style="font-size:1.4rem">${title}</h1><p>${text}</p></main></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );

export const handler = async (req: Request): Promise<Response> => {
  if (req.method !== "GET" && req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const url = new URL(req.url);
  const email = url.searchParams.get("e") ?? "";
  const token = url.searchParams.get("t") ?? "";
  if (!email || !token || !(await validToken(email, token))) {
    return page("Link not recognized", "This unsubscribe link isn’t valid. Reply to any of our emails and we’ll take you off the list.", 400);
  }

  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { error } = await supabase
    .from("email_unsubscribes")
    .upsert({ email: normalizeEmail(email) }, { onConflict: "email", ignoreDuplicates: true });
  if (error) {
    console.error("Unsubscribe failed:", error);
    return page("Something went wrong", "We couldn’t update your preferences. Please try the link again in a minute.", 500);
  }
  if (req.method === "POST") return new Response(null, { status: 200 });
  return page("You’re unsubscribed", "You won’t get any more emails from Tiny Tulip Coffee.");
};

Deno.serve(handler);
