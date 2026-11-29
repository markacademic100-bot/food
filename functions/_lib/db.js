// Tiny Turso client over HTTP (no packages, no build step).
// Secrets (set in Cloudflare, never in the code): TURSO_URL, TURSO_AUTH_TOKEN
const enc = v => v == null ? { type: "null" }
  : typeof v === "number" ? (Number.isInteger(v) ? { type: "integer", value: String(v) } : { type: "float", value: v })
  : { type: "text", value: String(v) };
const dec = c => c.type === "null" ? null : (c.type === "integer" || c.type === "float") ? Number(c.value) : c.value;
const stmt = ([sql, args = []]) => ({ sql, args: args.map(enc) });

async function pipe(env, requests) {
  if (!env.TURSO_URL || !env.TURSO_AUTH_TOKEN) throw new Error("Database is not configured");
  const base = String(env.TURSO_URL).replace(/^libsql:\/\//, "https://").replace(/\/+$/, "");
  const r = await fetch(base + "/v2/pipeline", {
    method: "POST",
    headers: { Authorization: "Bearer " + env.TURSO_AUTH_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify({ requests: [...requests, { type: "close" }] })
  });
  if (!r.ok) throw new Error("Database error " + r.status);
  return (await r.json()).results;
}
const rowsOf = res => {
  if (res.type === "error") throw new Error(res.error.message);
  const x = res.response.result;
  return x.rows.map(row => Object.fromEntries(x.cols.map((c, i) => [c.name, dec(row[i])])));
};

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY, sort INTEGER NOT NULL, cat TEXT, name TEXT, price REAL, hidden INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS reviews(id TEXT PRIMARY KEY, sort INTEGER NOT NULL, data TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS orders(no TEXT PRIMARY KEY, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', name TEXT, mode TEXT, method TEXT, total REAL, ask INTEGER NOT NULL DEFAULT 0, verified INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS orders_created ON orders(created_at)",
  "CREATE TABLE IF NOT EXISTS media(key TEXT PRIMARY KEY, type TEXT NOT NULL, size INTEGER NOT NULL, name TEXT, created_at TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS admins(username TEXT PRIMARY KEY, pass TEXT NOT NULL, updated_at TEXT NOT NULL)"
];
let ready = false;
async function ensure(env) {
  if (ready) return;
  const res = await pipe(env, SCHEMA.map(sql => ({ type: "execute", stmt: stmt([sql]) })));
  res.forEach(r => { if (r.type === "error") throw new Error(r.error.message); });
  ready = true;
}

// Run several reads in one round trip: returns an array of row arrays.
export async function queries(env, list) {
  await ensure(env);
  const res = await pipe(env, list.map(s => ({ type: "execute", stmt: stmt(s) })));
  return res.slice(0, list.length).map(rowsOf); // the last result is the "close" reply
}
export async function query(env, sql, args) { return (await queries(env, [[sql, args]]))[0]; }

// All-or-nothing: either every statement is saved or none is.
export async function tx(env, list) {
  await ensure(env);
  const n = list.length, steps = [{ stmt: stmt(["BEGIN"]) }];
  list.forEach((s, i) => steps.push({ stmt: stmt(s), condition: { type: "ok", step: i } }));
  steps.push({ stmt: stmt(["COMMIT"]), condition: { type: "ok", step: n } });
  steps.push({ stmt: stmt(["ROLLBACK"]), condition: { type: "not", cond: { type: "ok", step: n + 1 } } });
  const [res] = await pipe(env, [{ type: "batch", batch: { steps } }]);
  if (res.type === "error") throw new Error(res.error.message);
  const bad = res.response.result.step_errors.slice(0, n + 2).find(Boolean);
  if (bad) throw new Error(bad.message);
}
