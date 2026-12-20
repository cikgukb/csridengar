export const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
export const img = (n) =>
  /^[a-f0-9-]{36}$/.test(n) ? "/media/" + n : "/assets/img/" + n + ".webp";
export function videoID(raw) {
  try {
    const u = new URL(raw),
      host = u.hostname.replace(/^(www|m|music)\./, "");
    const [kind, id] = u.pathname.slice(1).split("/");
    const code =
      host === "youtu.be"
        ? kind
        : ["youtube.com", "youtube-nocookie.com"].includes(host)
          ? kind === "watch"
            ? u.searchParams.get("v")
            : ["shorts", "live", "embed"].includes(kind)
              ? id
              : ""
          : "";
    return /^[\w-]{11}$/.test(code || "") ? code : "";
  } catch {
    return "";
  }
}
export const linkOK = (s) =>
  typeof s === "string" &&
  s.length <= 1500 &&
  URL.canParse(s) &&
  ["http:", "https:"].includes(new URL(s).protocol);
export const slugify = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 85)
    .replace(/^-|-$/g, "");
export function opsFor(p) {
  if (p.ops) return p.ops;
  return (p.body || "")
    .split(/\n+/)
    .flatMap((s) =>
      s.startsWith("## ")
        ? [{ insert: s.slice(3) }, { insert: "\n", attributes: { header: 2 } }]
        : [{ insert: s + "\n" }],
    );
}
export function render(ops) {
  let out = "",
    line = "";
  const flush = (h) => {
    if (line) {
      const tag = h === 2 ? "h2" : h === 3 ? "h3" : "p";
      out += "<" + tag + ">" + line + "</" + tag + ">";
      line = "";
    }
  };
  for (const { insert: v, attributes: a = {} } of ops) {
    if (typeof v === "string") {
      const parts = v.split("\n");
      parts.forEach((part, i) => {
        if (i) flush(a.header);
        if (!part) return;
        let s = esc(part);
        if (a.bold) s = "<strong>" + s + "</strong>";
        if (a.italic) s = "<em>" + s + "</em>";
        if (linkOK(a.link)) s = '<a href="' + esc(a.link) + '">' + s + "</a>";
        line += s;
      });
    } else {
      flush();
      if (v.photo && /^[a-z0-9-]+$/.test(v.photo.name))
        out +=
          '<img class="inline-image" loading="lazy" src="' +
          img(v.photo.name) +
          '" alt="' +
          esc(v.photo.alt) +
          '">';
      if (typeof v.youtube === "string" && /^[\w-]{11}$/.test(v.youtube))
        out +=
          '<iframe loading="lazy" title="Video YouTube" referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/' +
          v.youtube +
          '" allowfullscreen></iframe>';
    }
  }
  flush();
  return out;
}
export function seo(p) {
  const ops = opsFor(p),
    text = ops
      .map((o) => (typeof o.insert === "string" ? o.insert : " "))
      .join("")
      .replace(/\s+/g, " ")
      .trim();
  const summary = p.summary || text.slice(0, 155);
  const title = p.seoTitle || p.title + " | iDengar",
    description = p.description || summary;
  const checks = [
    [
      !!p.title && title.length >= 20 && title.length <= 65,
      "Gunakan tajuk SEO sepanjang 20–65 aksara.",
    ],
    [
      description.length >= 70 && description.length <= 160,
      "Sasarkan deskripsi 70–160 aksara.",
    ],
    [
      !!(p.slug || slugify(p.title)),
      "Gunakan alamat artikel yang mudah dibaca.",
    ],
    [ops.some((o) => o.attributes?.header), "Pecahkan isi dengan subtajuk."],
    [
      text.split(/\s+/).length >= 100,
      "Pertimbangkan huraian sehingga 100 patah perkataan.",
    ],
    [
      !!p.image &&
        !!p.alt &&
        ops.every((o) => !o.insert.photo || o.insert.photo.alt),
      "Terangkan gambar utama dan gambar dalam isi.",
    ],
    [
      !!p.source || ops.some((o) => o.attributes?.link),
      "Tambah pautan berkaitan atau sumber.",
    ],
    [!!p.topic, "Nyatakan topik artikel."],
  ];
  return {
    title,
    description,
    summary,
    text,
    checks,
    score: Math.round(
      (100 * checks.filter((c) => c[0]).length) / checks.length,
    ),
  };
}
