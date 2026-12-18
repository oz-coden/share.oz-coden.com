import test from "node:test";
import assert from "node:assert/strict";
import worker from "./src/index.mjs";

function client(...keys) {
  const bucket = {
    async list({prefix,cursor}) {
      const all = keys.filter(key => key.startsWith(prefix));
      const index = Number(cursor ?? 0);
      return { objects: all.slice(index,index+1).map(key=>({key})),
        truncated: index+1<all.length, cursor: String(index+1) };
    },
    async head(key) { return keys.includes(key) ? { size: key.length } : null; },
    async get(key) { return keys.includes(key) ? { size: key.length, body: key } : null; },
  };
  return (path, method = "GET") => worker.fetch(
    new Request("https://share.example/" + path, { method }), { share_files: bucket });
}

test("Worker fallback for unmatched and malformed names never accesses storage", async () => {
  const calls = [];
  const env = { share_files: new Proxy({}, { get(_, key) { calls.push(key); } }) };
  for (const path of ["","a/b","a.b.c","a%2Fb","x%2Epdf",".env","日本語.pdf"]) {
    const response = await worker.fetch(new Request("https://share.example/"+path), env);
    assert.equal(response.status,404);
    const html=await response.text();
    assert.match(html, /資料が見つかりません/);
    assert(html.includes('href="https://play.oz-coden.com/errors/404/"'));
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

test("single match across pages, matching case, no redirect, and deletion", async () => {
  const read = client("talk.pdf.bak", "talk.x/private.pdf", "talk.PDF", "talks.txt");
  const response = await read("talk?source=short");
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "application/pdf");
  assert.equal(await response.text(), "talk.PDF");
  const head = await read("talk", "HEAD");
  assert.equal(head.body, null);
  assert.equal(head.headers.get("content-length"), "8");
  assert.equal((await read("Talk")).status, 404);
  assert.equal((await client()("talk")).status, 404);
});

test("ambiguous and missing aliases return identical public responses", async () => {
  const read = client("demo.pdf", "demo.txt.bak", "demo.zip");
  for(const method of ["GET","HEAD"]) {
    const r = await read("demo",method);
    const missing = await read("missing",method);
    assert.equal(r.status,404);
    assert.equal(r.status,missing.status);
    assert.deepEqual([...r.headers],[...missing.headers]);
    assert.equal(r.headers.get("cache-control"),"no-store");
    if(method==="HEAD") assert.equal(r.body,null);
    assert.equal(await r.text(),await missing.text());
  }
  assert.equal((await read("demo.zip")).status,200);
});

test("explicit extensions do not list or fall back to other files",async()=>{
  const env={share_files:{get:async()=>null}};
  assert.equal((await worker.fetch(new Request("https://share.example/demo.pdf"),env)).status,404);
});

test("static routes serve the current home page and leave R2 names untouched", async () => {
  const {readFile, readdir} = await import('node:fs/promises');
  const {homePage} = await import('./src/errors.mjs');
  const config = JSON.parse(await readFile('wrangler.json','utf8'));
  assert.deepEqual(config.assets, {
    directory: './public', html_handling: 'none', not_found_handling: 'none', run_worker_first: false
  });
  assert.equal(await readFile('public/_redirects','utf8'), redirects);
  assert.equal(await readFile('public/_share/home.html','utf8'), homePage());
  assert.match(homePage(), /受け取ったリンク/);
  assert.match(await readFile('public/_headers','utf8'), /X-Robots-Tag: noindex/);
  const names = (await readdir('public')).filter(name => !name.startsWith('_')).sort();
  assert.deepEqual(names, ['apple-touch-icon.png','favicon.ico','robots.txt']);
  for (const name of names) {
    const id = name.split('.')[0];
    assert.equal((await client(name)(id)).status, 404);
    assert.equal(await (await client(name,id+'.pdf')(id)).text(),id+'.pdf');
  }
  assert.equal(await (await client('index.html')('index')).text(), 'index.html');
});

import {patterns, redirects, gamePath} from './src/decoys.mjs';

test('decoys cover non-document paths only and cannot redirect themselves', async () => {
  const {readFile} = await import('node:fs/promises');
  const matches = path => patterns.some(rule => path.startsWith(rule.slice(0,-1)));
  assert(patterns.length < 100);
  for (const rule of patterns) {
    assert.match(rule, /^\/(?:\.[\w.-]+|[\w/-]+\/)\*$/);
    assert(redirects.includes(rule+' '+gamePath+' 302\n'));
  }
  for (const path of ['/.env','/.env.local','/.EnV.local','/.Git/config','/.git/config','/.AWS/credentials','/.svn/entries','/backup/db']) assert(matches(path));
  for (const path of [gamePath,'/','/.well-known/security.txt','/env','/backup.pdf','/notes.env','/vendor','/20261222']) assert(!matches(path));
  assert.equal(gamePath, 'https://play.oz-coden.com/errors/nice-try/');
  assert(!redirects.includes('/_share/nice-try.html'));
  assert(!((await readFile('public/_share/home.html','utf8')).includes(gamePath)));
  for (const path of ['env.pdf','backup.pdf','notes.env','vendor.txt']) {
    assert.equal(await (await client(path)(path)).text(), path);
  }
});
