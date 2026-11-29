// Public: serves uploaded photos and videos from R2 (supports video seeking with Range requests).
export async function onRequestGet({ request, env }) {
  const nf = () => new Response("Not found", { status: 404 });
  if (!env.PHOTOS) return nf();
  const key = new URL(request.url).pathname.replace(/^\/media\//, "");
  if (!/^[a-f0-9]{16}\.[a-z0-9]{3,4}$/.test(key)) return nf();
  const obj = await env.PHOTOS.get(key, { range: request.headers, onlyIf: request.headers });
  if (!obj) return nf();
  const h = new Headers();
  obj.writeHttpMetadata(h);
  h.set("ETag", obj.httpEtag);
  h.set("Accept-Ranges", "bytes");
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Cache-Control", "public, max-age=31536000, immutable");
  if (!("body" in obj)) return new Response(null, { status: 304, headers: h }); // browser already has it
  if (obj.range && request.headers.has("Range")) {
    const off = obj.range.offset || 0, len = obj.range.length == null ? obj.size - off : obj.range.length;
    h.set("Content-Range", `bytes ${off}-${off + len - 1}/${obj.size}`); h.set("Content-Length", String(len));
    return new Response(obj.body, { status: 206, headers: h });
  }
  h.set("Content-Length", String(obj.size));
  return new Response(obj.body, { headers: h });
}
