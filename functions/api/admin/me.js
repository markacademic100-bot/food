import { json, adminUser, cookie } from "../../_lib/auth.js";
export async function onRequestGet({ request, env }) {
  const u = await adminUser(request, env);
  return u ? json({ user: u }) : json({ error: "Sign in" }, 401);
}
export async function onRequestDelete() { return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) }); } // sign out
