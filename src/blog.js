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
export async function editor(req, env, json) {
  if (!env.ADMIN_KEY || req.headers.get("x-admin-key") !== env.ADMIN_KEY)
    return json({ mesej: "Kunci pentadbir tidak sah." }, 401);
  const posts = await articles(env);
  if (req.method === "GET") return json(posts);
  if (req.method !== "POST") return json({}, 405);
  const data = await req.json().catch(() => null);
  const bad = () =>
    json({ mesej: "Semak tajuk, pautan sumber dan kandungan artikel." }, 422);
  if (
    !data ||
    typeof data.published !== "boolean" ||
    !images.includes(data.image)
  )
    return bad();
  const post = { image: data.image, published: data.published };
  for (const [name, max] of Object.entries({
    topic: 50,
    title: 140,
    summary: 200,
    body: 30000,
    source: 500,
  })) {
    const value = typeof data[name] === "string" ? data[name].trim() : "";
    if ((!value && name !== "source") || value.length > max) return bad();
    post[name] = value;
  }
  if (
    post.source &&
    (!URL.canParse(post.source) || new URL(post.source).protocol !== "https:")
  )
    return bad();
  const old = posts.find((p) => p.slug === data.slug);
  if (data.slug && !old) return bad();
  post.slug =
    old?.slug ||
    post.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 85)
      .replace(/^-|-$/g, "");
  if (!post.slug || (!old && posts.some((p) => p.slug === post.slug)))
    return json({ mesej: "Gunakan tajuk unik dengan huruf atau angka." }, 409);
  post.date =
    old?.date ||
    (post.published ? new Date().toISOString().slice(0, 10) : null);
  const next = [post, ...posts.filter((p) => p !== old)];
  await env.PERMOHONAN.put(key, JSON.stringify(next));
  return json(next);
}
