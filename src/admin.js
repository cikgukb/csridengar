import { initialDigest } from "./initial.js";
import { editor, images } from "./blog.js";
const enc = new TextEncoder();
const hex = (b) =>
  Array.from(new Uint8Array(b), (v) => v.toString(16).padStart(2, "0")).join(
    "",
  );
const sha = async (s) =>
  hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
const token = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const states = ["Baharu", "Dalam tindakan", "Selesai"];
async function derive(password, salt, pepper) {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password + "\0" + pepper),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  return hex(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: enc.encode(salt),
        iterations: 100000,
        hash: "SHA-256",
      },
      key,
      256,
    ),
  );
}
function same(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
const forbidden = (json) => json({ mesej: "Sila log masuk semula." }, 401);
const cookie = (value, age) => ({
  "Set-Cookie":
    "__Host-idengar=" +
    value +
    "; Secure; HttpOnly; Path=/; SameSite=Strict; Max-Age=" +
    age,
});
export async function adminApi(req, env, json) {
  const url = new URL(req.url),
    path = url.pathname,
    kv = env.PERMOHONAN;
  const post = req.method === "POST";
  if (
    !["idengar.marhakimgroup.workers.dev", "127.0.0.1", "localhost"].includes(
      url.hostname,
    )
  )
    return forbidden(json);
  if (!post && req.method !== "GET") return json({}, 405);
  if (
    post &&
    (req.headers.get("origin") !== url.origin ||
      req.headers.get("x-idengar") !== "1")
  )
    return json({ mesej: "Permintaan tidak sah." }, 403);
  if (Number(req.headers.get("content-length")) > 2500000)
    return json({ mesej: "Fail terlalu besar." }, 413);
  const auth = (await kv.get("panel:auth", "json")) || {
    digest: env.LOCAL_ADMIN_DIGEST || initialDigest,
    version: "init",
  };
  const auditKey =
    "panel:limit:" +
    (await sha(req.headers.get("cf-connecting-ip") || "local"));
  async function verify(pw) {
    const count = Number(await kv.get(auditKey));
    if (count >= 6)
      return json({ mesej: "Terlalu banyak cubaan. Tunggu 15 minit." }, 429);
    const digest =
      typeof pw === "string" && pw.length <= 128
        ? auth.salt
          ? await derive(pw, auth.salt, env.ADMIN_KEY || "")
          : await sha(pw)
        : "";
    if (!same(digest, auth.digest)) {
      await kv.put(auditKey, String(count + 1), { expirationTtl: 900 });
      return json({ mesej: "Nama pengguna atau kata laluan tidak sah." }, 401);
    }
  }
  if (path === "/api/login" && post) {
    const d = await req.json().catch(() => null);
    const fail = await verify(d?.user === "admin" ? d.password : null);
    if (fail) return fail;
    const id = token();
    await kv.put("panel:s:" + (await sha(id)), auth.version, {
      expirationTtl: 28800,
    });
    return json({ ok: true }, 200, cookie(id, 28800));
  }
  const id = req.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)__Host-idengar=([a-f0-9]{64})(?:;|$)/)?.[1];
  if (!id) return forbidden(json);
  const sk = "panel:s:" + (await sha(id));
  if (path === "/api/logout" && post) {
    await kv.delete(sk);
    return json({}, 200, cookie("", 0));
  }
  if ((await kv.get(sk)) !== auth.version) return forbidden(json);
  if (path === "/api/password" && post) {
    const d = await req.json().catch(() => null);
    const fail = await verify(d?.current);
    if (fail) return fail;
    if (
      typeof d.next !== "string" ||
      d.next.trim().length < 14 ||
      d.next.length > 128 ||
      d.next === d.current
    )
      return json(
        { mesej: "Pilih kata laluan baharu antara 14 hingga 128 aksara." },
        422,
      );
    const salt = token();
    await kv.put(
      "panel:auth",
      JSON.stringify({
        salt,
        digest: await derive(d.next, salt, env.ADMIN_KEY || ""),
        version: token(),
      }),
    );
    await kv.delete(sk);
    return json({}, 200, cookie("", 0));
  }
  if (path === "/api/blog") return editor(req, env, json);
  if (path === "/api/media") {
    if (post) {
      const buf = await req.arrayBuffer(),
        a = new Uint8Array(buf);
      const magic = (s, i) =>
        s.split("").every((c, j) => a[i + j] === c.charCodeAt(0));
      if (
        a.length > 2000000 ||
        a.length < 30 ||
        !magic("RIFF", 0) ||
        !magic("WEBPVP8", 8)
      )
        return json({ mesej: "Pilih gambar WebP sehingga 2 MB." }, 422);
      const name = crypto.randomUUID(),
        item = {
          name,
          label: (url.searchParams.get("name") || "Gambar").slice(0, 90),
          date: Date.now(),
        };
      await kv.put("photo:" + name, buf, { metadata: item });
      return json(item);
    }
    const list = await kv.list({
      prefix: "photo:",
      cursor: url.searchParams.get("cursor") || undefined,
    });
    return json({
      items: list.keys.map((k) => k.metadata),
      cursor: list.cursor,
      images,
    });
  }
  if (path === "/api/senarai") {
    if (post) {
      const d = await req.json().catch(() => null);
      if (
        !states.includes(d?.status) ||
        typeof d.key !== "string" ||
        !d.key.startsWith("mohon:") ||
        d.key.length > 180
      )
        return json({}, 422);
      const row = await kv.get(d.key, "json");
      if (!row) return json({}, 404);
      row.status = d.status;
      await kv.put(d.key, JSON.stringify(row), {
        metadata: {
          nama: row.nama,
          negeri: row.negeri,
          kategori: row.kategori,
          telefon: row.telefon,
        },
      });
      return json({ ok: true });
    }
    const list = await kv.list({
      prefix: "mohon:",
      limit: 50,
      cursor: url.searchParams.get("cursor") || undefined,
    });
    const rows = await Promise.all(
      list.keys.map(async (k) => {
        const row = await kv.get(k.name, "json");
        if (!row) return null;
        const {
          rujukan,
          dihantar_pada,
          nama,
          telefon,
          negeri,
          kategori,
          jenis,
          catatan,
          status,
        } = row;
        return {
          key: k.name,
          rujukan,
          dihantar_pada,
          nama,
          telefon,
          negeri,
          kategori,
          jenis,
          catatan,
          status: status || "Belum ditanda",
        };
      }),
    );
    return json({ items: rows.filter(Boolean), cursor: list.cursor });
  }
  return json({}, 404);
}
export async function photo(path, env) {
  const buf = await env.PERMOHONAN.get("photo:" + path.slice(7), "arrayBuffer");
  return buf
    ? new Response(buf, {
        headers: {
          "Content-Type": "image/webp",
          "X-Content-Type-Options": "nosniff",
          "Cache-Control": "public,max-age=31536000,immutable",
        },
      })
    : new Response("Tiada", { status: 404 });
}
