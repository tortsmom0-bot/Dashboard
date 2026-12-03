// Shared by middleware (Edge runtime) and server actions (Node runtime): Web Crypto only.
export const SESSION_COOKIE = "pd_session";

export function authEnabled(): boolean {
  return Boolean(process.env.DASHBOARD_PASSWORD);
}

/** Session token = HMAC(AUTH_SECRET, DASHBOARD_PASSWORD). Changing either logs everyone out. */
export async function expectedToken(): Promise<string> {
  const secret = process.env.AUTH_SECRET || "dev-only-insecure-secret";
  const password = process.env.DASHBOARD_PASSWORD || "";
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`session:${password}`));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
