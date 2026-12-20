import { site } from "./site.js";
import { adminApi, photo } from "./admin.js";
const NEGERI = new Set([
  "Johor",
  "Kedah",
  "Kelantan",
  "Melaka",
  "Negeri Sembilan",
  "Pahang",
  "Perak",
  "Perlis",
  "Pulau Pinang",
  "Sabah",
  "Sarawak",
  "Selangor",
  "Terengganu",
  "W.P. Kuala Lumpur",
  "W.P. Labuan",
  "W.P. Putrajaya",
]);
const KATEGORI = new Set([
  "Individu bermasalah pendengaran",
  "OKU berdaftar",
  "Ahli keluarga",
  "Masyarakat umum",
]);

const JENIS = new Set([
  "Khidmat nasihat dan konsultasi",
  "Alat bantu dengar",
  "Ujian pendengaran",
  "Advokasi",
  "Maklumat penajaan",
  "Pertanyaan lain",
]);
const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extra,
    },
  });

const bersih = (v, max) =>
  String(v ?? "")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .trim()
    .slice(0, max);

function rujukanBaru() {
  const d = new Date();
  const ymd = d.toISOString().slice(0, 10).replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ID-${ymd}-${rand}`;
}

async function hadKadar(env, ip) {
  // Had ringkas: maksimum 5 pertanyaan sejam bagi setiap IP.
  if (!env.PERMOHONAN || !ip) return true;
  const key = `rl:${ip}`;
  const n = parseInt((await env.PERMOHONAN.get(key)) || "0", 10);
  if (n >= 5) return false;
  await env.PERMOHONAN.put(key, String(n + 1), { expirationTtl: 3600 });
  return true;
}

async function mohon(request, env) {
  let data;
  try {
    data = await request.json();
  } catch {
    return json({ ok: false, mesej: "Format data tidak sah." }, 400);
  }

  if (!data) return json({ ok: false }, 400);
  // Honeypot untuk bot
  if (bersih(data.laman, 10)) return json({ ok: true, rujukan: rujukanBaru() });

  const nama = bersih(data.nama, 120);
  const telefon = bersih(data.telefon, 20);
  const negeri = bersih(data.negeri, 40);
  const kategori = bersih(data.kategori, 50);
  const jenis = bersih(data.jenis, 50);
  const catatan = bersih(data.catatan, 600);

  const ralat = [];
  if (nama.length < 3) ralat.push("nama");
  if (
    telefon.replace(/\D/g, "").length < 9 ||
    !/^\+?[0-9\s\-]{9,20}$/.test(telefon)
  )
    ralat.push("telefon");
  if (!NEGERI.has(negeri)) ralat.push("negeri");
  if (!KATEGORI.has(kategori)) ralat.push("kategori");
  if (!JENIS.has(jenis)) ralat.push("jenis");
  if (data.setuju !== "on" && data.setuju !== true && data.setuju !== "true")
    ralat.push("setuju");
  if (ralat.length)
    return json(
      { ok: false, mesej: "Sila semak ruangan: " + ralat.join(", ") + "." },
      422,
    );

  const ip = request.headers.get("cf-connecting-ip") || "";
  if (!(await hadKadar(env, ip))) {
    return json(
      {
        ok: false,
        mesej:
          "Terlalu banyak pertanyaan dari sambungan ini. Sila cuba sebentar lagi.",
      },
      429,
    );
  }

  const rujukan = rujukanBaru();
  const rekod = {
    rujukan,
    nama,
    telefon,
    negeri,
    kategori,
    jenis,
    catatan,
    status: "Baharu",
    dihantar_pada: new Date().toISOString(),
    negara_ip: request.cf?.country || null,
    ua: bersih(request.headers.get("user-agent"), 200),
  };

  if (!env.PERMOHONAN)
    return json({ ok: false, mesej: "Storan belum dikonfigurasi." }, 500);
  await env.PERMOHONAN.put(
    `mohon:${rekod.dihantar_pada}:${rujukan}`,
    JSON.stringify(rekod),
    {
      metadata: { nama, negeri, kategori, telefon },
    },
  );

  return json({ ok: true, rujukan });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (/^\/media\/[a-f0-9-]{36}$/.test(url.pathname))
      return photo(url.pathname, env);
    if (url.pathname.startsWith("/api/")) {
      if (url.pathname === "/api/health")
        return json({
          ok: true,
          program: "iDengar",
          masa: new Date().toISOString(),
        });
      if (url.pathname === "/api/pertanyaan" || url.pathname === "/api/mohon") {
        if (request.method !== "POST")
          return json({ ok: false, mesej: "Gunakan POST." }, 405, {
            allow: "POST",
          });
        // Hanya terima dari laman sendiri
        const origin = request.headers.get("origin");
        if (origin && origin !== url.origin)
          return json({ ok: false, mesej: "Asal tidak dibenarkan." }, 403);
        return mohon(request, env);
      }
      try {
        return await adminApi(request, env, json);
      } catch {
        return json(
          {
            mesej:
              "Tindakan tidak dapat disahkan. Semak sambungan dan cuba semula.",
          },
          503,
        );
      }
    }
    return site(request, env, { NEGERI, KATEGORI, JENIS });
  },
};
