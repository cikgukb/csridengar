const initial = [
  [
    "berbual-dengan-keluarga",
    "Keluarga",
    "Bila ayah kerap minta diulang, apa yang boleh kita buat?",
    "Cuba beberapa perubahan kecil supaya semua orang dapat mengikuti perbualan di meja makan.",
    "cerita-kampung",
    `“Ayah, nak duduk di sebelah saya? Di sini lebih senyap.” Ajakan begini memberi ayah pilihan tanpa menarik perhatian orang lain kepada kesukaran yang dialaminya.

## Sebelum mula bercerita
Dapatkan perhatian ayah dan pastikan wajah anda mudah dilihat. Kecilkan bunyi televisyen. Jika di kedai makan, cari tempat yang jauh daripada pembesar suara.

## Apabila ayat kurang jelas
Bercakap dengan jelas tanpa menjerit. Cuba susun semula ayat. Jika “Kita gerak lepas makan” kurang jelas, sebut “Kita keluar pukul dua.” Tulis masa dan tempat dalam mesej jika ayah lebih selesa membacanya.

## Beri ruang untuk menjawab
Minta ahli keluarga bercakap seorang demi seorang. Tanya ayah cara yang paling membantunya dan ikut pilihannya.`,
    "https://cdn.who.int/media/docs/default-source/mca-documents/ageing/icope-training-programme/revised-modules-19-may-2025/who-icope_m12_hearing_fg.pdf",
  ],
  [
    "persediaan-ujian-pendengaran",
    "Ujian pendengaran",
    "Apa yang perlu ditanya sebelum ujian pendengaran?",
    "Gunakan senarai ini ketika menghubungi klinik untuk diri sendiri atau ahli keluarga.",
    "saringan-klinik",
    `Anda boleh mulakan panggilan dengan satu contoh yang dekat dengan kehidupan harian. Misalnya, “Ibu boleh berbual di rumah tetapi susah mengikuti perbualan di pasar. Bagaimana saya boleh aturkan pemeriksaan untuk ibu?”

## Semasa membuat janji temu
Tanya sama ada klinik menerima pesakit dalam kumpulan umur berkenaan. Semak keperluan surat rujukan, anggaran caj, tempoh lawatan dan dokumen yang perlu dibawa. Jika anda memerlukan jurubahasa atau arahan bertulis, maklumkan lebih awal.

## Sebelum berjumpa petugas
Catat bila anda mula menyedari perubahan dan situasi yang paling mencabar. Pilih dua atau tiga contoh supaya anda mudah menerangkannya.

## Sebelum pulang
Minta petugas menerangkan keputusan dengan bahasa yang mudah. Tanya sama ada anda perlu datang semula dan siapa yang boleh dihubungi jika ada soalan selepas lawatan.`,
  ],
  [
    "akses-dalam-mesyuarat",
    "Advokasi",
    "Cara menjadikan mesyuarat lebih mudah diikuti",
    "Dari jemputan hingga catatan keputusan, setiap langkah boleh membantu peserta yang kurang dengar.",
    "sukarelawan",
    `Bayangkan dua orang memberi cadangan serentak, kemudian pengerusi terus meminta undian. Peserta yang terlepas sebahagian perbualan mungkin belum tahu apa yang sedang diputuskan.

## Dalam jemputan
Kongsi agenda dan bahan bacaan lebih awal. Beri ruang untuk peserta menyatakan keperluan secara peribadi, misalnya sari kata langsung atau jurubahasa bahasa isyarat.

## Ketika berbincang
Tetapkan seorang pemudah cara. Sebut nama sebelum bercakap, pastikan wajah jelas kelihatan dan beri giliran kepada seorang penutur pada satu masa. Sediakan saluran teks supaya peserta boleh bertanya secara bertulis.

## Sebelum mengundi
Paparkan cadangan dalam bentuk teks dan beri masa untuk membacanya. Selepas mesyuarat, edarkan keputusan bersama nama penanggungjawab dan tarikh tindakan.`,
  ],
].map(([slug, topic, title, summary, image, body, source]) => ({
  slug,
  topic,
  title,
  summary,
  image,
  body,
  source,
  published: true,
  date: "2026-12-20",
}));

export const images = [
  "cerita-kampung",
  "saringan-klinik",
  "sukarelawan",
  "cerita-pasar",
  "cerita-sekolah",
  "cerita-sabah",
  "hero-pakcik",
];
const key = "blog:articles:v1";
export async function articles(env) {
  return (await env.PERMOHONAN.get(key, "json")) ?? initial;
}
import { seo, slugify, linkOK } from "../public/assets/js/article.js";
const validImage = (n) =>
  typeof n === "string" && (images.includes(n) || /^[a-f0-9-]{36}$/.test(n));
function normalize(op) {
  const v = op.insert,
    a = op.attributes || {},
    attributes = {};
  if (typeof v === "string") {
    if (a.bold) attributes.bold = true;
    if (a.italic) attributes.italic = true;
    if ([2, 3].includes(a.header)) attributes.header = a.header;
    if (a.link) {
      if (!linkOK(a.link)) throw Error();
      attributes.link = a.link;
    }
    return Object.keys(attributes).length
      ? { insert: v, attributes }
      : { insert: v };
  }
  if (typeof v.youtube === "string" && /^[\w-]{11}$/.test(v.youtube))
    return { insert: { youtube: v.youtube } };
  if (validImage(v.photo?.name))
    return {
      insert: {
        photo: {
          name: v.photo.name,
          alt: String(v.photo.alt || "")
            .trim()
            .slice(0, 180),
        },
      },
    };
  throw Error();
}
export async function editor(req, env, json) {
  const posts = await articles(env);
  if (req.method === "GET") return json(posts);
  const d = await req.json().catch(() => null);
  const bad = () =>
    json({ mesej: "Semak tajuk, kandungan, gambar dan pautan artikel." }, 422);
  if (
    !d ||
    typeof d.published !== "boolean" ||
    !Array.isArray(d.ops) ||
    d.ops.length > 4000 ||
    JSON.stringify(d.ops).length > 160000
  )
    return bad();
  const p = { published: d.published };
  try {
    p.ops = d.ops.map(normalize);
  } catch {
    return bad();
  }
  for (const [k, n] of Object.entries({
    title: 140,
    topic: 50,
    summary: 200,
    alt: 180,
    seoTitle: 120,
    description: 240,
    source: 500,
  })) {
    p[k] = typeof d[k] === "string" ? d[k].trim() : "";
    if (p[k].length > n) return bad();
  }
  if (!p.title || (p.source && !linkOK(p.source)) || !validImage(d.image))
    return bad();
  p.image = d.image;
  const old = posts.find((x) => x.slug === d.slug);
  if ((d.slug && !old) || (old?.revision || "") !== (d.revision || ""))
    return json(
      {
        mesej:
          "Terdapat perubahan lain. Salin suntingan dan muat semula halaman.",
      },
      409,
    );
  p.slug = old?.slug || slugify(p.title);
  if (!p.slug || (!old && posts.some((x) => x.slug === p.slug)))
    return json({ mesej: "Gunakan tajuk unik dengan huruf atau angka." }, 409);
  const meta = seo(p);
  if (p.published && (!meta.text || !p.topic)) return bad();
  p.date =
    old?.date ||
    (p.published
      ? new Date(Date.now() + 28800000).toISOString().slice(0, 10)
      : null);
  p.updated = new Date().toISOString();
  const record = old?.published && !p.published ? { ...old, draft: p } : p;
  record.revision = crypto.randomUUID();
  const next =
    old?.published && !p.published
      ? posts.map((x) => (x === old ? record : x))
      : [record, ...posts.filter((x) => x !== old)];
  const data = JSON.stringify(next);
  if (new TextEncoder().encode(data).length > 23000000)
    return json(
      { mesej: "Ruang artikel hampir penuh. Hubungi pentadbir teknikal." },
      413,
    );
  await env.PERMOHONAN.put(key, data);
  return json(next);
}
