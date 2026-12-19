// Single-password gate. The cookie holds an HMAC of a fixed label keyed by APP_PASSWORD,
// never the password itself. Changing APP_PASSWORD signs everyone out.
export const COOKIE = "ms_session";

async function hmacHex(key: string, msg: string): Promise<string> {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function timingSafeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export const sessionToken = (password: string) => hmacHex(password, "morningstar-session-v1");

/** "open" = no password configured in development; "locked" = production without a password (fail closed). */
export function authMode(): "password" | "open" | "locked" {
  if (process.env.APP_PASSWORD) return "password";
  return process.env.NODE_ENV === "production" ? "locked" : "open";
}
