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

async function resolveKey(bucket, id) {
  if (fileName.test(id)) return id;
  if (!/^[A-Za-z0-9_-]+$/.test(id)) return 400;

  let found, cursor;
  do {
    const page = await bucket.list({ prefix: id + ".", cursor });
    for (const { key } of page.objects) {
      if (fileName.exec(key)?.[1] !== id) continue;
      if (found) return 409;
      found = key;
    }
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
  return found ?? 404;
}

export default {
  async fetch(request, env) {
    const head = request.method === "HEAD";
    const headers = new Headers({
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    });
    const error = (status, message) =>
      new Response(head ? null : message, { status, headers });

    if (!head && request.method !== "GET") {
      headers.set("Allow", "GET, HEAD");
      return error(405, "Method not allowed");
    }

    const id = new URL(request.url).pathname.slice(1);
    const bucket = env.share_files;
    const key = await resolveKey(bucket, id);
    if (key === 400) return error(400, "Invalid file ID");
    if (key === 404) return error(404, "Not found");
    if (key === 409) return error(409, "Multiple files match. Include the file extension.");

    const object = head ? await bucket.head(key) : await bucket.get(key);
    if (!object) return error(404, "Not found");

    const type = types.get(key.split(".")[1].toLowerCase());
    const disposition = type ? "inline" : "attachment";
    headers.set("Content-Type", type ?? "application/octet-stream");
    headers.set("Content-Disposition", `${disposition}; filename="${key}"`);
    headers.set("Content-Length", String(object.size));
    return new Response(head ? null : object.body, { headers });
  },
};
