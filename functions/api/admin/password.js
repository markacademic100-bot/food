import { query } from "../../_lib/db.js";
import { json, body, adminUser, hashPassword, checkPassword } from "../../_lib/auth.js";
export async function onRequestPost({ request, env }) {
  const u = await adminUser(request, env); if (!u) return json({ error: "Sign in first" }, 401);
  let b; try { b = await body(request, 2000); } catch { return json({ error: "Bad request" }, 400); }
  if (String(b.next || "").length < 8) return json({ error: "Use at least 8 characters" }, 400);
  const [row] = await query(env, "SELECT pass FROM admins WHERE username=?", [u]);
  if (!row || !await checkPassword(String(b.current || ""), row.pass)) return json({ error: "Current password is wrong" }, 401);
  await query(env, "UPDATE admins SET pass=?,updated_at=? WHERE username=?", [await hashPassword(b.next), new Date().toISOString(), u]);
  return json({ ok: true });
}
