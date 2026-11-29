import { query } from "../../_lib/db.js";
import { json, body, adminUser } from "../../_lib/auth.js";
const STATUS = ["new", "confirmed", "paid", "ready", "done", "cancelled"];
export async function onRequestGet({ request, env }) {
  if (!await adminUser(request, env)) return json({ error: "Sign in first" }, 401);
  const rows = await query(env, "SELECT no,created_at,status,name,mode,method,total,ask,verified,data FROM orders ORDER BY created_at DESC LIMIT 300");
  return json({ orders: rows.map(r => ({ ...r, data: JSON.parse(r.data) })) });
}
export async function onRequestPatch({ request, env }) {
  if (!await adminUser(request, env)) return json({ error: "Sign in first" }, 401);
  let b; try { b = await body(request, 1000); } catch { return json({ error: "Bad request" }, 400); }
  if (!STATUS.includes(b.status) || !b.no) return json({ error: "Bad status" }, 400);
  await query(env, "UPDATE orders SET status=? WHERE no=?", [b.status, String(b.no)]);
  return json({ ok: true });
}
