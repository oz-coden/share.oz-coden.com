import test from "node:test";
import assert from "node:assert/strict";
import worker from "./src/index.mjs";

function client(...keys) {
  const bucket = {
    async list({ prefix, cursor }) {
      const files = keys.filter(k => k.startsWith(prefix));
      const i = Number(cursor ?? 0);
      return { objects: files.slice(i, i + 1).map(key => ({ key })),
        truncated: i + 1 < files.length, cursor: String(i + 1) };
    },
    async head(key) { return keys.includes(key) ? { size: key.length } : null; },
    async get(key) { return keys.includes(key) ? { size: key.length, body: key } : null; },
  };
  return (path, method = "GET") => worker.fetch(
    new Request("https://share.example/" + path, { method }), { share_files: bucket });
}

test("unique alias, exact match and two pages of conflicts", async () => {
  const read = client("a.pdf", "a.html", "b.pdf", "b.html.bak", "b.x/nested.pdf");
  assert.equal((await read("a")).status, 409);
  assert.equal(await (await read("a.pdf")).text(), "a.pdf");
  assert.equal(await (await read("b?x=1")).text(), "b.pdf");
  assert.equal((await read("b.html")).status, 404);
});

test("deletion and missing keys", async () => {
  const read = client("20261006_pdf.pdf");
  assert.equal((await read("20261006_pdf")).status, 200);
  assert.equal((await client()("20261006_pdf")).status, 404);
});

test("no listing, nested paths or writes", async () => {
  const read = client();
  for (const path of ["", "a/b", "a.b.c", "a%2Fb", ".env"]) {
    assert.equal((await read(path)).status, 400);
  }
  for (const method of ["PUT", "DELETE", "POST"]) {
    assert.equal((await read("a", method)).status, 405);
  }
});

test("HEAD and no-store on errors", async () => {
  const read = client("talk.html");
  for (const id of ["talk", "missing"]) {
    const response = await read(id, "HEAD");
    assert.equal(response.body, null);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  assert.equal((await read("talk","HEAD")).headers.get("content-length"), "9");
});

for (const [ext, mime] of Object.entries({html:"text/html",pdf:"application/pdf",
  PNG:"image/png",txt:"text/plain",zip:"application/octet-stream"})) {
  test("serve " + ext, async () => {
    const r = await client("talk." + ext)("talk");
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("content-type").split(";")[0], mime);
    assert.equal(r.headers.get("content-disposition").split(";")[0],
      ext === "zip" ? "attachment" : "inline");
    assert.equal(r.headers.get("cache-control"), "no-store");
  });
}
