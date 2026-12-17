import { errorPage } from "./errors.mjs";

const types = new Map([
  ["pdf", "application/pdf"],
  ["html", "text/html; charset=utf-8"],
  ["png", "image/png"],
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
  ["webp", "image/webp"],
  ["txt", "text/plain; charset=utf-8"],
]);

// Static paths must not expose a shadowed R2 object through a short URL.
const reserved = new Set(['robots.txt', 'favicon.ico', 'apple-touch-icon.png']);

// Only top-level files with one extension are public.
const fileName = /^([A-Za-z0-9_-]+)\.([A-Za-z0-9]+)$/;

// An extensionless ID is usable only while it has a single public match.
async function resolveKey(bucket, id) {
  if (reserved.has(id)) return 404;
  if (fileName.test(id)) return id;
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return 404;
  let match, cursor;
  do {
    const page = await bucket.list({ prefix: id + ".", cursor });
    for (const { key } of page.objects) {
      if (reserved.has(key) || fileName.exec(key)?.[1] !== id) continue;
      if (match) return 404;
      match = key;
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return match ?? 404;
}

export default {
  async fetch(request, env) {
    const head = request.method === "HEAD";
    const headers = new Headers({
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    });
    headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    const error = status => {
      headers.set("Content-Type", "text/html; charset=utf-8");
      return new Response(head ? null : errorPage(status), { status, headers });
    };
    if (!head && request.method !== "GET") {
      headers.set("Allow", "GET, HEAD");
      return error(405);
    }

    const id = new URL(request.url).pathname.slice(1);
    let key, object;
    try {
      const bucket = env.share_files;
      key = await resolveKey(bucket, id);
      if (typeof key === "number") return error(key);
      object = head ? await bucket.head(key) : await bucket.get(key);
    } catch {
      return error(503);
    }
    if (!object) return error(404);

    const type = types.get(key.split(".")[1].toLowerCase());
    const disposition = type ? "inline" : "attachment";
    headers.set("Content-Type", type ?? "application/octet-stream");
    headers.set("Content-Disposition", `${disposition}; filename="${key}"`);
    headers.set("Content-Length", String(object.size));
    return new Response(head ? null : object.body, { headers });
  },
};
