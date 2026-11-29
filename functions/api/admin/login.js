import { query } from "../../_lib/db.js";
import { json, body, hashPassword, checkPassword, makeSession, cookie, same } from "../../_lib/auth.js";
// First ever login: the username/password come from the ADMIN_USERNAME / ADMIN_PASSWORD secrets, then they are stored hashed in the database.
export async function onRequestPost({ request, env }) {
  let b; try { b = await body(request, 2000); } catch { return json({ error: "Bad request" }, 400); }
  const user = String(b.username || "").trim().toLowerCase(), pass = String(b.password || "");
  const fail = async () => { await new Promise(r => setTimeout(r, 700)); return json({ error: "Wrong username or password." }, 401); };
  if (!user || !pass) return fail();
  try {
    const rows = await query(env, "SELECT username,pass FROM admins");
    let ok = false;
    if (!rows.length) {
      const first = String(env.ADMIN_USERNAME || "admin").toLowerCase();
      if (env.ADMIN_PASSWORD && same(user, first) && same(pass, env.ADMIN_PASSWORD)) {
        await query(env, "INSERT INTO admins(username,pass,updated_at) VALUES(?,?,?)", [user, await hashPassword(pass), new Date().toISOString()]);
        ok = true;
      }
    } else {
      const row = rows.find(r => r.username === user);
      ok = !!row && await checkPassword(pass, row.pass);
    }
    if (!ok) return fail();
    return json({ ok: true, user }, 200, { "Set-Cookie": cookie(await makeSession(env, user), 14 * 86400) });
  } catch (e) { return json({ error: "Server is not set up yet: " + e.message }, 500); }
}
