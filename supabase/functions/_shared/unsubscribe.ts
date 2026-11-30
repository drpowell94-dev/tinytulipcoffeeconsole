// Unsubscribe links for campaign emails (CAN-SPAM; GDPR/ePrivacy for any EU recipient).
// Each link carries the address and an HMAC of it, so only links we sent can unsubscribe
// someone. Secret: UNSUBSCRIBE_SECRET if set, otherwise the service role key (never sent
// to the browser either way).

const FUNCTIONS_URL = () => `${Deno.env.get("SUPABASE_URL")}/functions/v1`;

// The postal address every campaign email must carry (CAN-SPAM). BUSINESS_POSTAL_ADDRESS
// overrides it if the business moves.
export const POSTAL_ADDRESS = () =>
  Deno.env.get("BUSINESS_POSTAL_ADDRESS") ||
  "Tiny Tulip Coffee · 101 W Morehead St, Charlotte, NC 28202, United States";

function secret(): string {
  const s = Deno.env.get("UNSUBSCRIBE_SECRET") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!s) throw new Error("No secret for unsubscribe links");
  return s;
}

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

async function hmac(text: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(sig)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export async function unsubscribeUrl(email: string): Promise<string> {
  const e = normalizeEmail(email);
  return `${FUNCTIONS_URL()}/email-unsubscribe?e=${encodeURIComponent(e)}&t=${await hmac(e)}`;
}

export async function validToken(email: string, token: string): Promise<boolean> {
  const expected = await hmac(normalizeEmail(email));
  if (expected.length !== token.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
  return diff === 0;
}
