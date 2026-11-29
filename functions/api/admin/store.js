import { tx } from "../../_lib/db.js";
import { json, body, adminUser } from "../../_lib/auth.js";
// Admin: replace the shop's products, reviews and settings in one safe step.
export async function onRequestPut({ request, env }) {
  if (!await adminUser(request, env)) return json({ error: "Sign in first" }, 401);
  let b; try { b = await body(request, 900000); } catch { return json({ error: "Bad data" }, 400); }
  if (!b || typeof b.settings !== "object" || !Array.isArray(b.products) || !Array.isArray(b.reviews)) return json({ error: "Bad data" }, 400);
  const ids = new Set(); for (const [i, p] of b.products.entries()) { const id = String(p.id || "p" + i); if (ids.has(id)) return json({ error: "Two products share the id " + id }, 400); ids.add(id); }
  const ops = [["DELETE FROM settings"], ["DELETE FROM products"], ["DELETE FROM reviews"]];
  Object.entries(b.settings).forEach(([k, v]) => ops.push(["INSERT INTO settings(key,value) VALUES(?,?)", [k, JSON.stringify(v)]]));
  b.products.forEach((p, i) => ops.push(["INSERT INTO products(id,sort,cat,name,price,hidden,data) VALUES(?,?,?,?,?,?,?)", [String(p.id || "p" + i), i, p.cat || null, p.name || null, p.price == null ? null : Number(p.price), p.hidden ? 1 : 0, JSON.stringify(p)]]));
  b.reviews.forEach((r, i) => ops.push(["INSERT INTO reviews(id,sort,data) VALUES(?,?,?)", ["r" + i, i, JSON.stringify(r)]]));
  try { await tx(env, ops); return json({ ok: true }); } catch (e) { return json({ error: "Could not save: " + e.message }, 500); }
}
