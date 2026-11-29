import { queries } from "../_lib/db.js";
import { json } from "../_lib/auth.js";
// Public: the shop's products, reviews and settings. Falls back to data/store.json until the database has data.
export async function onRequestGet({ request, env }) {
  try {
    const [s, p, r] = await queries(env, [["SELECT key,value FROM settings"], ["SELECT data FROM products ORDER BY sort"], ["SELECT data FROM reviews ORDER BY sort"]]);
    if (s.length || p.length) {
      return json({ settings: Object.fromEntries(s.map(x => [x.key, JSON.parse(x.value)])), products: p.map(x => JSON.parse(x.data)), reviews: r.map(x => JSON.parse(x.data)) }, 200, { "X-Source": "database" });
    }
  } catch (e) { /* database down or not set up: use the file below so the shop keeps working */ }
  const f = await env.ASSETS.fetch(new URL("/data/store.json", request.url));
  return new Response(f.body, { status: f.status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Source": "file" } });
}
