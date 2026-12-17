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

// Only top-level files with one extension are public.
const fileName = /^([A-Za-z0-9_-]+)\.([A-Za-z0-9]+)$/;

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

    const key = new URL(request.url).pathname.slice(1);
    if (!fileName.test(key)) return error(404);
    let object;
    try {
      const bucket = env.share_files;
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
