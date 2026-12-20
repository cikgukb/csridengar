import assert from "node:assert/strict";
import worker from "./src/worker.js";
import { seo, opsFor, videoID } from "./public/assets/js/article.js";
import { createHash } from "node:crypto";
const db = new Map(),
  password = crypto.randomUUID();
const env = {
  ADMIN_KEY: crypto.randomUUID(),
  LOCAL_ADMIN_DIGEST: createHash("sha256").update(password).digest("hex"),
  PERMOHONAN: {
    get: async (k, type) =>
      type === "json" ? JSON.parse(db.get(k) || "null") : db.get(k),
    put: async (k, v) => db.set(k, v),
    delete: async (k) => db.delete(k),
    list: async ({ prefix }) => ({
      keys: [...db.keys()]
        .filter((k) => k.startsWith(prefix))
        .map((name) => ({ name })),
    }),
  },
};
let cookie = "";
const origin = "https://localhost";
const call = (path, data, headers = {}) =>
  worker.fetch(
    new Request(origin + path, {
      method: data ? "POST" : "GET",
      headers: { cookie, origin, "x-idengar": "1", ...headers },
      body: data ? JSON.stringify(data) : undefined,
    }),
    env,
  );
const text = async (path) => (await call(path)).text();
for (const route of ["blog", "media", "senarai"])
  assert.equal(
    (await call("/api/" + route, undefined, { "x-admin-key": env.ADMIN_KEY }))
      .status,
    401,
  );
const login = async (pw) => {
  const r = await call("/api/login", { user: "admin", password: pw });
  if (r.ok) {
    const c = r.headers.get("set-cookie");
    assert.match(c, /HttpOnly/);
    cookie = c.split(";")[0];
  }
  return r.status;
};
assert.equal(await login("wrong"), 401);
assert.equal(await login(password), 200);
assert.equal(
  (await call("/api/blog", {}, { origin: "https://example.org" })).status,
  403,
);
const articles = await (await call("/api/blog")).json();
assert.equal(articles.length, 3);
assert(opsFor(articles[0]).some((o) => o.attributes?.header === 2));
assert.equal(videoID("https://youtu.be/abcdefghijk?t=1"), "abcdefghijk");
assert.equal(
  videoID("https://www.youtube.com/watch?v=abcdefghijk"),
  "abcdefghijk",
);
assert.equal(videoID("https://example.org/watch?v=abcdefghijk"), "");
const article = {
  topic: "Ujian",
  title: "Artikel ujian",
  summary: "Ringkasan",
  ops: [
    { insert: "<script>alert(1)</script>\n", attributes: { bold: true } },
    { insert: { youtube: "abcdefghijk" } },
    { insert: { photo: { name: "cerita-pasar", alt: "Gambar pasar" } } },
  ],
  image: "cerita-pasar",
  published: false,
};
assert.equal(
  (
    await call("/api/blog", {
      ...article,
      ops: [{ insert: "bad", attributes: { link: "javascript:alert(1)" } }],
    })
  ).status,
  422,
);
const save = async () => {
  let r = await call("/api/blog", article);
  assert.equal(r.status, 200);
  article.revision = (await r.json())[0].revision;
};
await save();
const path = "/blog/artikel-ujian";
assert.equal((await call(path)).status, 404);
assert.ok(!(await text("/sitemap.xml")).includes(path));
article.slug = "artikel-ujian";
article.published = true;
article.seoTitle = "Tajuk SEO";
article.description = "Deskripsi pilihan";
await save();
const live = await text(path);
assert.match(live, /&lt;script&gt;/);
assert.match(live, /youtube-nocookie.com\/embed\/abcdefghijk/);
assert.match(live, /alt="Gambar pasar"/);
assert.match(live, /<title>Tajuk SEO/);
assert.match(live, /Deskripsi pilihan/);
const sitemap = await text("/sitemap.xml");
assert(sitemap.includes(path));
article.published = false;
article.title = "Draf peribadi";
article.description = "Draf deskripsi";
await save();
assert.equal(await text(path), live);
assert.equal(await text("/sitemap.xml"), sitemap);
assert.equal(
  (await call("/api/blog", { ...article, revision: "stale" })).status,
  409,
);
article.published = true;
await save();
assert.match(await text(path), /Draf deskripsi/);
assert.equal((await text("/sitemap.xml")).split(path).length, 2);
assert(seo(article).score > 0);
const data = {
  nama: "Ujian",
  telefon: "0123456789",
  negeri: "Johor",
  kategori: "OKU berdaftar",
  setuju: true,
};
assert.equal((await call("/api/pertanyaan", data)).status, 422);
assert.equal(
  (await call("/api/pertanyaan", { ...data, jenis: "Ujian pendengaran" }))
    .status,
  200,
);
const rows = async () => (await (await call("/api/senarai")).json()).items;
const row = (await rows())[0];
assert.equal(row.status, "Baharu");
assert.equal(
  (await call("/api/senarai", { key: row.key, status: "Selesai" })).status,
  200,
);
assert.equal((await rows())[0].status, "Selesai");
const next = crypto.randomUUID();
assert.equal(
  (await call("/api/password", { current: password, next })).status,
  200,
);
assert.equal((await call("/api/blog")).status, 401);
assert.equal(await login(password), 401);
assert.equal(await login(next), 200);
await call("/api/logout", {});
assert.equal((await call("/api/senarai")).status, 401);
console.log(
  "Lulus: sesi, kata laluan, draf, terbit, SEO, media, pautan, pertanyaan dan status.",
);
