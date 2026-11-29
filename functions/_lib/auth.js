// Passwords (PBKDF2) and signed login cookie. Secret: SESSION_SECRET (a long random text).
const te = new TextEncoder();
const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
export const same = (a, b) => { a = String(a); b = String(b); let d = a.length ^ b.length; for (let i = 0; i < Math.max(a.length, b.length); i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0); return d === 0; };

async function pbkdf2(pw, salt) {
  const k = await crypto.subtle.importKey("raw", te.encode(pw), "PBKDF2", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: 100000 }, k, 256));
}
export async function hashPassword(pw) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return "pbkdf2$" + b64(salt) + "$" + b64(await pbkdf2(pw, salt));
}
export async function checkPassword(pw, stored) {
  const [t, s, h] = String(stored).split("$");
  return t === "pbkdf2" && same(b64(await pbkdf2(pw, unb64(s))), h);
}
async function hmac(env, data) {
  const k = await crypto.subtle.importKey("raw", te.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64(await crypto.subtle.sign("HMAC", k, te.encode(data)));
}
export async function makeSession(env, user) {
  if (!env.SESSION_SECRET || env.SESSION_SECRET.length < 20) throw new Error("SESSION_SECRET is missing or too short");
  const body = b64(te.encode(JSON.stringify({ u: user, e: Date.now() + 14 * 864e5 })));
  return body + "." + await hmac(env, body);
}
export async function adminUser(request, env) {
  const m = (request.headers.get("Cookie") || "").match(/(?:^|; )mimi_admin=([^;]+)/);
  if (!m || !env.SESSION_SECRET) return null;
  const [body, sig] = m[1].split(".");
  if (!body || !sig || !same(await hmac(env, body), sig)) return null;
  try { const p = JSON.parse(new TextDecoder().decode(unb64(body))); return p.e > Date.now() ? p.u : null; } catch { return null; }
}
export const cookie = (v, max) => `mimi_admin=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${max}`;
export const json = (o, status = 200, h = {}) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...h } });
export async function body(request, max = 30000) {
  const t = await request.text(); if (t.length > max) throw new Error("Too big");
  return JSON.parse(t);
}
