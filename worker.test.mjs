import test from "node:test";
import assert from "node:assert/strict";
import worker from "./src/index.mjs";

function client(...keys) {
  const bucket = {
    async head(key) { return keys.includes(key) ? { size: key.length } : null; },
    async get(key) { return keys.includes(key) ? { size: key.length, body: key } : null; },
  };
  return (path, method = "GET") => worker.fetch(
    new Request("https://share.example/" + path, { method }), { share_files: bucket });
}

test("aliases and malformed names never access storage", async () => {
  const calls = [];
  const env = { share_files: new Proxy({}, { get(_, key) { calls.push(key); } }) };
  for (const path of ["","talk","a/b","a.b.c","a%2Fb","x%2Epdf",".env","日本語.pdf"]) {
    const response = await worker.fetch(new Request("https://share.example/"+path), env);
    assert.equal(response.status,404);
    assert.match(await response.text(), /資料が見つかりません/);
  }
  assert.deepEqual(calls, []);
});

test("exact, case-sensitive reads and deletion", async () => {
  const read = client("A.pdf", "A.html");
  assert.equal(await (await read("A.pdf?x=1")).text(),"A.pdf");
  assert.equal(await (await read("A.html")).text(),"A.html");
  assert.equal((await read("a.pdf")).status,404);
  assert.equal((await client()("A.pdf")).status,404);
});

test("storage errors disclose no internal details",async()=>{
  for (const method of ["GET","HEAD"]) {
    const response=await worker.fetch(new Request("https://share.example/test.pdf",{method}),{});
    assert.equal(response.status,503);
    assert.equal(response.headers.get("cache-control"),"no-store");
    assert.equal(response.headers.get("x-robots-tag"),"noindex, nofollow, noarchive");
    if(method==="HEAD") assert.equal(response.body,null);
  }
});

test("read-only methods", async () => {
  const read = client();
  for (const method of ["PUT", "DELETE", "POST"]) {
    assert.equal((await read("a", method)).status, 405);
  }
});

test("HEAD and no-store on errors", async () => {
  const read = client("talk.html");
  for (const id of ["talk.html", "missing.pdf"]) {
    const response = await read(id, "HEAD");
    assert.equal(response.body, null);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  assert.equal((await read("talk.html","HEAD")).headers.get("content-length"), "9");
});

for (const [ext, mime] of Object.entries({html:"text/html",pdf:"application/pdf",
  PNG:"image/png",txt:"text/plain",zip:"application/octet-stream"})) {
  test("serve " + ext, async () => {
    const r = await client("talk." + ext)("talk."+ext);
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("content-type").split(";")[0], mime);
    assert.equal(r.headers.get("content-disposition").split(";")[0],
      ext === "zip" ? "attachment" : "inline");
    assert.equal(r.headers.get("cache-control"), "no-store");
  });
}
