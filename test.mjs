import assert from "node:assert/strict";
import worker from "./src/worker.js";
const db = new Map();
const env = {
  ADMIN_KEY: crypto.randomUUID(),
  PERMOHONAN: {
    get: async (k, type) =>
      type === "json" ? JSON.parse(db.get(k) || "null") : db.get(k),
    put: async (k, v) => db.set(k, v),
  },
};
const call = (path, data, auth = false) =>
  worker.fetch(
    new Request("https://example.com" + path, {
      method: data ? "POST" : "GET",
      headers: auth ? { "x-admin-key": env.ADMIN_KEY } : {},
      body: JSON.stringify(data),
    }),
    env,
  );
const text = async (path) => (await call(path)).text();
assert.equal((await call("/api/blog")).status, 401);
const article = {
  topic: "Ujian",
  title: "Artikel ujian",
  summary: "Ringkasan",
  body: "<script>alert(1)</script>",
  image: "cerita-pasar",
  published: false,
};
assert.equal((await call("/api/blog", article, true)).status, 200);
const path = "/blog/artikel-ujian";
assert.equal((await call(path)).status, 404);
assert.ok(!(await text("/sitemap.xml")).includes(path));
article.slug = "artikel-ujian";
article.published = true;
article.title = "Suntingan";
assert.equal((await call("/api/blog", article, true)).status, 200);
assert.match(await text(path), /Suntingan/);
assert.match(await text(path), /&lt;script&gt;/);
assert.ok((await text("/sitemap.xml")).includes(path));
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
assert.ok([...db.values()].some((v) => v.includes("OKU berdaftar")));
console.log(
  "Lulus: akses, draf, suntingan, penerbitan, sitemap, teks selamat dan pertanyaan.",
);
