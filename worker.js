// Cloudflare Worker entry: serves the /api/* routes and hands everything else to the static site.
// The route handlers live in functions/ (same code works as Pages Functions too).
import * as store from "./functions/api/store.js";
import * as orders from "./functions/api/orders.js";
import * as login from "./functions/api/admin/login.js";
import * as me from "./functions/api/admin/me.js";
import * as adminStore from "./functions/api/admin/store.js";
import * as adminOrders from "./functions/api/admin/orders.js";
import * as password from "./functions/api/admin/password.js";

const routes = {
  "/api/store": store, "/api/orders": orders,
  "/api/admin/login": login, "/api/admin/me": me, "/api/admin/store": adminStore,
  "/api/admin/orders": adminOrders, "/api/admin/password": password
};
const reply = (o, status) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      const mod = routes[url.pathname.replace(/\/+$/, "")];
      if (!mod) return reply({ error: "Not found" }, 404);
      const m = request.method === "HEAD" ? "GET" : request.method;
      const handler = mod["onRequest" + m.charAt(0) + m.slice(1).toLowerCase()];
      if (!handler) return reply({ error: "Method not allowed" }, 405);
      try { return await handler({ request, env, ctx }); } catch (e) { return reply({ error: "Server error" }, 500); }
    }
    return env.ASSETS.fetch(request);
  }
};
