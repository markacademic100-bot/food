import { query } from "../../_lib/db.js";
import { json, adminUser } from "../../_lib/auth.js";
// Admin: upload one photo or video to R2 (binding: PHOTOS). Send the raw file as the request body with its Content-Type.
const str = (b, from, to) => String.fromCharCode(...b.slice(from, to));
const TYPES = {
  "image/jpeg": { ext: "jpg", max: 3e6, ok: b => b[0] === 0xFF && b[1] === 0xD8 },
  "image/png": { ext: "png", max: 3e6, ok: b => b[0] === 0x89 && str(b, 1, 4) === "PNG" },
  "image/webp": { ext: "webp", max: 3e6, ok: b => str(b, 0, 4) === "RIFF" && str(b, 8, 12) === "WEBP" },
  "video/mp4": { ext: "mp4", max: 25e6, ok: b => str(b, 4, 8) === "ftyp" },
  "video/quicktime": { ext: "mov", max: 25e6, ok: b => str(b, 4, 8) === "ftyp" },
  "video/webm": { ext: "webm", max: 25e6, ok: b => b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3 }
};
export async function onRequestPost({ request, env }) {
  if (!await adminUser(request, env)) return json({ error: "Sign in first" }, 401);
  if (!env.PHOTOS) return json({ error: "Photo storage is not connected yet" }, 503);
  const type = String(request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  const t = TYPES[type];
  if (!t) return json({ error: "Use a JPG, PNG or WebP photo, or an MP4, MOV or WebM video" }, 415);
  if (Number(request.headers.get("Content-Length")) > t.max) return json({ error: "File too big (photos 3 MB, videos 25 MB)" }, 413);
  const data = new Uint8Array(await request.arrayBuffer());
  if (!data.length || data.length > t.max) return json({ error: "File too big (photos 3 MB, videos 25 MB)" }, 413);
  if (!t.ok(data)) return json({ error: "That file is not a real " + type.split("/")[0] }, 400);
  const key = crypto.randomUUID().replace(/-/g, "").slice(0, 16) + "." + t.ext;
  await env.PHOTOS.put(key, data, { httpMetadata: { contentType: type } });
  const name = String(request.headers.get("X-Filename") || "").slice(0, 100);
  await query(env, "INSERT INTO media(key,type,size,name,created_at) VALUES(?,?,?,?,?)", [key, type, data.length, name, new Date().toISOString()]);
  return json({ ok: true, key, url: "/media/" + key, type: type.split("/")[0] });
}
