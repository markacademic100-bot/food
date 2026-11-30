import { json } from "../_lib/auth.js";
// Public: keeps the PDF of an order so the WhatsApp message can link to it.
// The browser holds a random secret; the link is a hash of it, so only that browser can replace its own copy.
const MAX = 8 * 1024 * 1024;
export async function onRequestGet({ env }) { return json({ ready: !!env.PHOTOS }); }
export async function onRequestPost({ request, env }) {
  if (!env.PHOTOS) return json({ error: "File storage is not set up" }, 503);
  const origin = request.headers.get("Origin");
  if (!origin || origin !== new URL(request.url).origin) return json({ error: "Not allowed" }, 403);
  const secret = request.headers.get("X-Order-Key") || "";
  if (!/^[a-f0-9]{32}$/.test(secret)) return json({ error: "Bad request" }, 400);
  if (Number(request.headers.get("Content-Length") || 0) > MAX) return json({ error: "File too large" }, 413);
  const data = await request.arrayBuffer();
  if (data.byteLength > MAX) return json({ error: "File too large" }, 413);
  if (new TextDecoder().decode(data.slice(0, 5)) !== "%PDF-") return json({ error: "Not a PDF" }, 400);
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret));
  const key = Array.from(new Uint8Array(hash).slice(0, 16), b => b.toString(16).padStart(2, "0")).join("");
  await env.PHOTOS.put(`orders/${key}.pdf`, data, { httpMetadata: { contentType: "application/pdf", contentDisposition: 'inline; filename="order.pdf"' } });
  return json({ url: `/media/orders/${key}.pdf` });
}
