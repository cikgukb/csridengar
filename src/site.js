import { articles, images } from "./blog.js";
export { editor } from "./blog.js";
const base = "https://idengar.marhakimgroup.workers.dev";
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const img = (name) => "/assets/img/" + name + ".webp";
const logo =
  '<a class="logo" href="/"><img width="44" height="44" src="/assets/img/idengar-logo.png" alt="">iDengar</a>';
const ask =
  '<a class="btn" href="/#pertanyaan">Dapatkan nasihat <span>↗</span></a>';
const choices = (list) =>
  [...list].map((v) => "<option>" + esc(v) + "</option>").join("");
const cards = (posts) =>
  `<div class="cards">${posts.map((p) => `<a href="/blog/${p.slug}"><img loading="lazy" src="${img(p.image)}" alt=""><small>${esc(p.topic)}</small><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p><b>Baca artikel →</b></a>`).join("") || "<p>Belum ada artikel.</p>"}</div>`;
function home(posts, { NEGERI, KATEGORI, JENIS }) {
  return `<div class="sky"><section class="hero wrap"><div>
<div class="tag"><i></i> Pusat rujukan pendengaran Malaysia</div>
<h1>Ada soalan tentang <em>pendengaran?</em></h1>
<p>iDengar membantu anda dan keluarga memahami masalah pendengaran, mencari tempat untuk pemeriksaan dan mendapatkan khidmat nasihat.</p>
<div class="actions">${ask}<a href="/blog">Teroka blog →</a></div></div>
<div class="photo"><img src="${img("hero-pakcik")}" alt="Warga emas tersenyum" fetchpriority="high"><svg aria-hidden="true" viewBox="0 0 120 70">${[14, 30, 48, 28, 62, 46, 20, 36, 12].map((h, i) => `<path d="M${12 + i * 12} ${35 - h / 2}v${h}"/>`).join("")}</svg></div></section></div>
<section class="wrap block" id="panduan"><div class="tag">Panduan ringkas</div><h2>Apa yang anda perlukan?</h2>
<div class="topics">${[
    [
      "Ujian pendengaran",
      "Di mana saya boleh membuat pemeriksaan?",
      "M4 13h3l3-9 4 16 3-9 2 2h2",
    ],
    [
      "Alat bantu dengar",
      "Apa yang perlu saya tanya sebelum memilih alat?",
      "M5 9a7 7 0 1 1 12 5q-2 2-3 5a4 4 0 0 1-7-1M9 9a3 3 0 1 1 5 2l-2 3",
    ],
    [
      "Advokasi",
      "Bagaimana saya boleh meminta kemudahan komunikasi?",
      "M3 6h9l9-4v16l-9-4H3zM6 14l2 7h4l-2-7",
    ],
    [
      "Maklumat penajaan",
      "Siapa yang boleh saya hubungi tentang penajaan?",
      "M12 21 3 12C-2 4 7 0 12 7 17 0 26 4 21 12Z",
    ],
  ]
    .map(
      ([t, d, path]) =>
        `<a href="#pertanyaan" data-topic="${t}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="${path}"/></svg><h3>${t}</h3><p>${d}</p><b>Tanya iDengar ↗</b></a>`,
    )
    .join("")}</div></section>
<div class="sky"><section class="wrap block" id="tentang"><div><div class="tag">Tentang kami</div><h2>Kenali iDengar</h2></div><div><p>iDengar ialah pusat sehenti untuk maklumat, pendidikan, rujukan, advokasi dan khidmat nasihat berkaitan masalah pendengaran di Malaysia.</p><p>Kami mahu menjadi tempat pertama yang anda rujuk, sama ada untuk memahami keputusan ujian, menyokong ahli keluarga atau memperjuangkan akses komunikasi di sekolah dan tempat kerja.</p></div></section></div>
<section class="wrap block"><div class="tag">Blog iDengar</div><div class="row"><h2>Ilmu pendengaran</h2><a href="/blog">Semua artikel →</a></div>${cards(posts.slice(0, 3))}</section>
<div class="blue" id="pertanyaan"><section class="wrap block split"><div><div class="tag">Hubungi kami</div><h2>Borang Pertanyaan &amp; Khidmat Nasihat iDengar</h2>
<p>Pilih topik dan tulis soalan anda. Pasukan iDengar boleh menghubungi anda melalui nombor yang diberikan.</p><p>Maklumat di sini bersifat umum. Untuk diagnosis atau rawatan, sila rujuk profesional kesihatan.</p><a href="https://wa.me/60176856270">WhatsApp +60 17-685 6270 ↗</a></div>
<form id="tanya" method="post" action="/api/pertanyaan"><label>Nama<input name="nama" autocomplete="name" required minlength="3" maxlength="120"></label>
<label>Nombor telefon<input type="tel" name="telefon" autocomplete="tel" required maxlength="20" placeholder="012-345 6789"></label>
${[
  ["Negeri", "negeri", NEGERI],
  ["Kategori individu", "kategori", KATEGORI],
  ["Jenis maklumat atau bantuan", "jenis", JENIS],
]
  .map(
    ([label, key, list]) =>
      `<label>${label}<select required name="${key}"><option value="">Sila pilih</option>${choices(list)}</select></label>`,
  )
  .join("")}
<input hidden name="laman" autocomplete="off"><label>Soalan anda (pilihan)<textarea name="catatan" maxlength="600" rows="3" placeholder="Elakkan nombor kad pengenalan dan butiran perubatan sulit."></textarea></label>
<label class="check"><input type="checkbox" name="setuju" required> Saya bersetuju iDengar menyimpan maklumat ini dan menghubungi saya untuk menjawab pertanyaan ini.</label><button class="btn">Hantar pertanyaan →</button><output role="status"></output></form></section></div>`;
}
const admin = `<section class="narrow block"><h1>Pengurusan blog iDengar</h1><form id="login" method="post"><label>Kunci pentadbir<input type="password" id="key" required></label><button class="btn">Masuk</button></form>
<output id="msg" role="status"></output><form hidden id="editor" method="post">
<label>Pilih artikel<select id="list"></select></label>
<label>Topik<input required name="topic" maxlength="50"></label><label>Tajuk<input required name="title" maxlength="140"></label><label>Ringkasan untuk Google<textarea required name="summary" maxlength="200"></textarea></label>
<label>Gambar<select name="image">${choices(images)}</select></label>
<label>Teks artikel (gunakan ## untuk subtajuk)<textarea name="body" required rows="14" maxlength="30000"></textarea></label><label>Pautan sumber atau Facebook (pilihan)<input type="url" name="source" placeholder="https://" maxlength="500"></label><p>Jika disimpan sebagai draf, artikel tidak lagi dipaparkan kepada umum.</p><div class="actions"><button class="btn">Simpan draf</button><button class="btn" value="publish">Terbitkan</button></div></form></section>`;
export async function site(request, env, options) {
  const path = new URL(request.url).pathname;
  if (path.startsWith("/assets/") || path.startsWith("/google"))
    return env.ASSETS.fetch(request);
  if (path === "/robots.txt")
    return new Response(
      "User-agent: *\nDisallow: /api/\nSitemap: " + base + "/sitemap.xml\n",
    );
  const posts = (await articles(env)).filter((p) => p.published);
  if (path === "/sitemap.xml")
    return new Response(
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["/", "/blog", ...posts.map((p) => "/blog/" + p.slug)].map((s) => "<url><loc>" + base + s + "</loc></url>").join("")}</urlset>`,
      { headers: { "Content-Type": "application/xml" } },
    );
  const post = posts.find((p) => path === "/blog/" + p.slug);
  let title = "iDengar | Pusat Rujukan & Khidmat Nasihat Pendengaran Malaysia",
    desc =
      "Dapatkan maklumat tentang masalah pendengaran, ujian pendengaran, alat bantu dengar, advokasi dan penajaan untuk anda dan keluarga di Malaysia.",
    body,
    status = 200;
  if (path === "/") body = home(posts, options);
  else if (path === "/blog") {
    title = "Blog iDengar | Panduan Pendengaran untuk Keluarga";
    desc =
      "Baca panduan komunikasi, persediaan ujian pendengaran dan akses untuk individu yang kurang dengar.";
    body = `<section class="wrap block"><div class="tag">Pusat ilmu</div><h1>Blog iDengar</h1>${cards(posts)}</section>`;
  } else if (post) {
    title = post.title + " | iDengar";
    desc = post.summary;
    body = `<article class="narrow block"><a href="/blog">← Blog iDengar</a><p>${esc(post.topic)} · ${post.date}</p><h1>${esc(post.title)}</h1><img src="${img(post.image)}" alt="">${post.body
      .split(/\n+/)
      .map((s) =>
        s.startsWith("## ")
          ? "<h2>" + esc(s.slice(3)) + "</h2>"
          : "<p>" + esc(s) + "</p>",
      )
      .join(
        "",
      )}${post.source ? '<p><a href="' + esc(post.source) + '">Rujukan asal ↗</a></p>' : ""}${ask}</article>`;
  } else if (path === "/admin") {
    title = "Pengurusan blog iDengar";
    body = admin;
  } else {
    status = 404;
    title = "Halaman tidak ditemui | iDengar";
    body =
      '<section class="wrap block"><h1>Halaman tidak ditemui</h1><a href="/">Kembali ke laman utama</a></section>';
  }
  const image = base + img(post?.image || "hero-pakcik");
  const schema = {
    "@context": "https://schema.org",
    "@type": post ? "BlogPosting" : path === "/blog" ? "Blog" : "WebSite",
    name: title,
    url: base + path,
    description: desc,
    image,
    inLanguage: "ms-MY",
    publisher: { "@type": "Organization", name: "iDengar", url: base },
    ...(post
      ? {
          headline: post.title,
          datePublished: post.date,
          author: { "@type": "Organization", name: "iDengar" },
        }
      : {}),
  };
  return new Response(
    `<!doctype html><html lang="ms"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${base + esc(path)}">
${path === "/admin" || status === 404 ? '<meta name="robots" content="noindex">' : ""}
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${image}"><meta property="og:url" content="${base + esc(path)}"><meta property="og:type" content="${post ? "article" : "website"}"><script type="application/ld+json">${JSON.stringify(schema).replaceAll("<", "\\u003c")}</script>
<link rel="icon" href="/assets/img/idengar-logo.png"><link rel="stylesheet" href="/assets/css/style.css?v=4"><script defer src="/assets/js/main.js?v=4"></script></head><body>
<header class="wrap">${logo}<nav id="nav"><a href="/">Utama</a><a href="/#panduan">Panduan</a><a href="/#tentang">Tentang kami</a><a href="/blog">Blog</a></nav><a class="contact" href="/#pertanyaan">Tanya iDengar ↗</a><button id="menu" aria-expanded="false" aria-controls="nav" aria-label="Menu">☰</button></header><main>${body}</main>
<footer class="wrap">${logo}<a href="tel:+60176856270">+60 17-685 6270</a><span>Kuala Lumpur, Malaysia</span></footer></body></html>`,
    {
      status,
      headers: {
        "content-type": "text/html;charset=utf-8",
        "cache-control": "no-store",
        "Content-Security-Policy":
          "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
      },
    },
  );
}
