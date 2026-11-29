import { query } from "../_lib/db.js";
import { json, body } from "../_lib/auth.js";
// Public: save an order sent from the checkout. Prices are re-checked against the database when it has products.
export async function onRequestPost({ request, env }) {
  let b; try { b = await body(request); } catch { return json({ error: "Bad request" }, 400); }
  const no = String(b.no || "");
  if (!/^MM-\d{4}-[A-Z0-9]{4}$/.test(no)) return json({ error: "Bad order number" }, 400);
  const name = String(b.name || "").trim().slice(0, 80);
  const items = Array.isArray(b.items) ? b.items.slice(0, 60) : [];
  if (!name || !items.length) return json({ error: "Name and items are needed" }, 400);
  try {
    const known = new Map((await query(env, "SELECT id,name,price FROM products")).map(p => [p.id, p]));
    let total = 0, ask = 0, verified = known.size ? 1 : 0; const lines = [];
    for (const it of items) {
      const q = Math.floor(Number(it.qty)); if (!(q >= 1 && q <= 99)) return json({ error: "Bad quantity" }, 400);
      const p = known.get(String(it.id));
      if (known.size && !p) return json({ error: "Unknown product" }, 400);
      const price = p ? p.price : (it.price == null ? null : Math.min(Math.max(Number(it.price) || 0, 0), 5000));
      if (price == null) ask = 1; else total += price * q;
      lines.push({ id: String(it.id).slice(0, 40), name: String(p ? p.name : it.name).slice(0, 120), price, qty: q });
    }
    const data = { items: lines, address: String(b.address || "").slice(0, 300), pin: b.pin && typeof b.pin === "object" ? { lat: Number(b.pin.lat), lng: Number(b.pin.lng) } : null, notes: String(b.notes || "").slice(0, 500), text: String(b.text || "").slice(0, 12000) };
    await query(env, "INSERT OR IGNORE INTO orders(no,created_at,status,name,mode,method,total,ask,verified,data) VALUES(?,?,?,?,?,?,?,?,?,?)",
      [no, new Date().toISOString(), "new", name, b.mode === "Delivery" ? "Delivery" : "Pickup", b.method === "card" ? "card" : "etransfer", Math.round(total * 100) / 100, ask, verified, JSON.stringify(data)]);
    return json({ ok: true, no });
  } catch (e) { return json({ error: "Could not save the order" }, 500); }
}
