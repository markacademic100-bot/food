import { query } from "../../_lib/db.js";
import { json, adminUser } from "../../_lib/auth.js";
// Admin: list or delete uploaded photos/videos.
export async function onRequestGet({ request, env }) {
  if (!await adminUser(request, env)) return json({ error: "Sign in first" }, 401);
  const rows = await query(env, "SELECT key,type,size,name,created_at FROM media ORDER BY created_at DESC LIMIT 300");
  return json({ media: rows.map(r => ({ ...r, url: "/media/" + r.key })) });
}
export async function onRequestDelete({ request, env }) {
  if (!await adminUser(request, env)) return json({ error: "Sign in first" }, 401);
  const key = new URL(request.url).searchParams.get("key") || "";
  if (!/^[a-f0-9]{16}\.[a-z0-9]{3,4}$/.test(key)) return json({ error: "Bad file name" }, 400);
  if (env.PHOTOS) await env.PHOTOS.delete(key);
  await query(env, "DELETE FROM media WHERE key=?", [key]);
  return json({ ok: true });
}
