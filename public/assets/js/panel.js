import {
  esc,
  img,
  seo,
  opsFor,
  videoID,
  render,
  linkOK,
  slugify,
} from "./article.js";
import { exportExcel } from "./xlsx.js";
const $ = (id) => document.getElementById(id);
const fields = [
  "title",
  "topic",
  "summary",
  "alt",
  "seoTitle",
  "description",
  "source",
];
let posts = [],
  records = [],
  current = {},
  cover = "",
  dirty = false,
  timer,
  section = "",
  q,
  logged = false;
function note(msg) {
  clearTimeout(timer);
  $("notice").textContent = msg;
  timer = setTimeout(() => ($("notice").textContent = ""), 6000);
}
function error(e) {
  if ($("pop").open) $("error").textContent = e.message;
  else note(e.message);
}
window.addEventListener("unhandledrejection", (e) => {
  e.preventDefault();
  error(e.reason);
});
async function api(path, data) {
  const res = await fetch("/api/" + path, {
    method: data ? "POST" : "GET",
    headers: {
      "x-idengar": "1",
      "Content-Type": data instanceof Blob ? "image/webp" : "application/json",
    },
    body: data instanceof Blob ? data : data ? JSON.stringify(data) : undefined,
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && logged && path !== "password") {
      logged = false;
      $("desk").hidden = true;
      $("exit").hidden = true;
      $("login").hidden = false;
      $("pop").close();
    }
    throw Error(body.mesej || "Tindakan gagal. Cuba lagi.");
  }
  return body;
}
async function all(path) {
  const items = [];
  let cursor = "",
    images = [];
  do {
    const r = await api(path + "?cursor=" + encodeURIComponent(cursor));
    items.push(...r.items);
    cursor = r.cursor;
    images = r.images || [];
  } while (cursor);
  return { items, images };
}
async function busy(btn, cb) {
  if (btn.disabled) return;
  btn.disabled = true;
  try {
    await cb();
  } catch (e) {
    error(e);
  } finally {
    btn.disabled = false;
  }
}
function openDialog(caption, html) {
  $("caption").textContent = caption;
  $("error").textContent = "";
  $("content").innerHTML = html;
  if (!$("pop").open) $("pop").showModal();
}
$("close").onclick = () => $("pop").close();
$("pop").onclose = () => $("content").replaceChildren();
const leave = () =>
  !dirty || confirm("Tinggalkan suntingan yang belum disimpan?");
window.onbeforeunload = (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
};
window.onpageshow = (e) => {
  if (e.persisted) location.reload();
};
async function show(tab) {
  if (saving || !leave()) return;
  section = tab;
  dirty = false;
  for (const id of ["posts", "compose", "inbox", "settings"])
    $(id).hidden = id !== tab;
  document
    .querySelectorAll("nav button")
    .forEach((b) =>
      b.classList.toggle(
        "active",
        b.dataset.tab === (tab === "compose" ? "posts" : tab),
      ),
    );
  window.scrollTo(0, 0);
  if (tab === "posts") list();
  if (tab === "inbox") {
    $("excel").disabled = true;
    $("total").textContent = "Memuatkan pertanyaan…";
    $("rows").replaceChildren();
    records = (await all("senarai")).items.sort((a, b) =>
      b.dihantar_pada.localeCompare(a.dihantar_pada),
    );
    inbox();
  }
}
document
  .querySelectorAll("nav button")
  .forEach((b) => (b.onclick = () => show(b.dataset.tab)));
async function start() {
  posts = await api("blog");
  logged = true;
  $("login").hidden = true;
  $("desk").hidden = false;
  $("exit").hidden = false;
  if (!section) await show("posts");
}
$("login").onsubmit = (e) => {
  e.preventDefault();
  busy(e.submitter, async () => {
    await api("login", Object.fromEntries(new FormData($("login"))));
    $("login").reset();
    await start();
    note("");
  });
};
$("exit").onclick = async () => {
  if (!saving && leave()) {
    await api("logout", {});
    dirty = false;
    location.replace("/admin");
  }
};
$("password").onsubmit = (e) => {
  e.preventDefault();
  busy(e.submitter, async () => {
    const d = Object.fromEntries(new FormData($("password")));
    if (d.next !== d.confirm) throw Error("Kata laluan tidak sepadan.");
    await api("password", d);
    location.replace("/admin?ditukar");
  });
};
function list() {
  const live = posts.filter((p) => p.published).length;
  $("stats").innerHTML = [
    ["Artikel", posts.length],
    ["Terbit", live],
    ["Draf", posts.filter((p) => !p.published || p.draft).length],
  ]
    .map(([name, n]) => '<div class="box"><b>' + n + "</b>" + name + "</div>")
    .join("");
  $("entries").innerHTML =
    posts
      .map((p, i) => {
        const state = p.draft
            ? "Suntingan draf"
            : p.published
              ? "Terbit"
              : "Draf",
          d = p.draft || p;
        if (
          ($("filter").value && $("filter").value !== state) ||
          !matches([p.title, d.title, d.topic], $("search"))
        )
          return "";
        return `<div class="box"><img alt="" src="${img(d.image)}"><div class="name"><h3>${esc(d.title)}</h3><p>${esc(d.topic)} · ${p.date || "Belum terbit"} ${p.published ? '<a target="_blank" rel="noopener" href="/blog/' + p.slug + '">Lihat ↗</a>' : ""}</p></div><span class="chip ${state === "Terbit" ? "ok" : ""}">${state}</span><span class="score">SEO ${seo(d).score}/100</span><button data-edit="${i}">Sunting</button></div>`;
      })
      .join("") || "<p>Tiada artikel yang sepadan.</p>";
}
const matches = (values, input) =>
  values.join(" ").toLowerCase().includes(input.value.toLowerCase().trim());
$("search").oninput = $("filter").onchange = list;
$("entries").onclick = (e) => {
  if (e.target.dataset.edit) edit(posts[e.target.dataset.edit]);
};
$("add").onclick = () => edit({});
$("back").onclick = () => show("posts");
function initEditor() {
  const Block = Quill.import("blots/block/embed");
  class Photo extends Block {
    static blotName = "photo";
    static tagName = "IMG";
    static create(data) {
      const node = super.create();
      node.src = img(data.name);
      node.dataset.name = data.name;
      node.alt = data.alt;
      return node;
    }
    static value(node) {
      return { name: node.dataset.name, alt: node.alt };
    }
  }
  class Youtube extends Block {
    static blotName = "youtube";
    static tagName = "DIV";
    static className = "yt";
    static create(id) {
      const node = super.create();
      node.dataset.id = id;
      node.contentEditable = "false";
      node.textContent = "▶ YouTube · " + id;
      return node;
    }
    static value(node) {
      return node.dataset.id;
    }
  }
  Quill.register(Photo, true);
  Quill.register(Youtube, true);
  q = new Quill("#editor", {
    theme: "snow",
    modules: { toolbar: "#tools" },
    formats: ["bold", "italic", "header", "link", "photo", "youtube"],
    placeholder: "Tulis artikel di sini…",
  });
  q.root.setAttribute("aria-label", "Isi artikel");
  q.root.addEventListener("drop", (e) => e.preventDefault());
  q.clipboard.addMatcher("IMG,IFRAME,.yt", () => new (Quill.import("delta"))());
  q.on("text-change", () => {
    dirty = true;
    update();
  });
  q.root.onclick = (e) => {
    const node = e.target.closest("img,.yt");
    if (!node) return;
    const index = q.getIndex(Quill.find(node)),
      v = q.getContents(index, 1).ops[0].insert;
    openDialog(
      "Susun media",
      `<div class="flex"><button id="up">↑ Naik</button><button id="down">↓ Turun</button><button id="remove">Buang daripada teks</button></div>${v.photo ? '<label>Teks alternatif<input id="altEdit" maxlength="180" value="' + esc(v.photo.alt) + '"></label><button id="applyAlt">Simpan teks</button>' : ""}`,
    );
    const move = (dir) => {
      const lines = q.getLines(),
        n = lines.indexOf(Quill.find(node));
      if (n < 0 || n + dir < 0 || n + dir >= lines.length) return;
      const pos =
        dir < 0
          ? q.getIndex(lines[n - 1])
          : q.getIndex(lines[n + 1]) + lines[n + 1].length() - 1;
      q.deleteText(index, 1);
      insert(pos, v);
      $("pop").close();
    };
    $("up").onclick = () => move(-1);
    $("down").onclick = () => move(1);
    $("remove").onclick = () => {
      q.deleteText(index, 1);
      $("pop").close();
    };
    if (v.photo)
      $("applyAlt").onclick = () => {
        q.deleteText(index, 1);
        insert(index, { photo: { ...v.photo, alt: $("altEdit").value } });
        $("pop").close();
      };
  };
}
function insert(at, v) {
  const type = Object.keys(v)[0];
  q.insertEmbed(at, type, v[type], "user");
  q.setSelection(at + 1, 0);
}
const range = () =>
  q.getSelection(true) || { index: q.getLength() - 1, length: 0 };
$("link").onclick = () => {
  const r = range(),
    text = q.getText(r.index, r.length);
  openDialog(
    "Masukkan pautan",
    '<label>Teks pautan<input id="words" value="' +
      esc(text) +
      '"></label><label>Alamat pautan<input id="url" type="url" placeholder="https://"></label><div class="flex"><button id="apply" class="primary">Masukkan</button><button id="unlink">Buang pautan</button></div>',
  );
  $("apply").onclick = () => {
    const u = $("url").value.trim();
    if (!linkOK(u)) return error(Error("Gunakan pautan http atau https."));
    q.deleteText(r.index, r.length);
    q.insertText(r.index, $("words").value || u, { link: u });
    $("pop").close();
  };
  $("unlink").onclick = () => {
    q.formatText(r.index, r.length, "link", false);
    $("pop").close();
  };
};
$("video").onclick = () => {
  const r = range();
  openDialog(
    "Masukkan video YouTube",
    '<label>Pautan YouTube<input id="url" placeholder="https://youtu.be/…"></label><button class="primary" id="apply">Masukkan video</button>',
  );
  $("apply").onclick = () => {
    const id = videoID($("url").value);
    if (!id) return error(Error("Semak pautan video YouTube."));
    insert(r.index, { youtube: id });
    $("pop").close();
  };
};
function edit(p) {
  if (dirty && !leave()) return;
  dirty = false;
  show("compose");
  if (!q) initEditor();
  current = p;
  const d = p.draft || p;
  for (const k of fields) $(k).value = d[k] || "";
  cover = d.image || "saringan-klinik";
  $("cover").src = img(cover);
  q.setContents(opsFor(d), "silent");
  q.history.clear();
  $("state").textContent = p.draft
    ? "Suntingan draf"
    : p.published
      ? "Sedang terbit"
      : p.slug
        ? "Draf"
        : "Artikel baharu";
  dirty = false;
  update();
}
function data() {
  return {
    ...Object.fromEntries(fields.map((k) => [k, $(k).value.trim()])),
    ops: q.getContents().ops,
    slug: current.slug,
    revision: current.revision,
    image: cover,
  };
}
function update() {
  const p = data(),
    m = seo(p);
  $("score").textContent = m.score + "/100";
  $("meter").value = m.score;
  $("checks").innerHTML =
    m.checks.map(([ok, t]) => (ok ? "" : "<li>" + t + "</li>")).join("") ||
    "<li>Semua semakan lulus.</li>";
  $("seoTitle").placeholder = p.title + " | iDengar";
  $("description").placeholder = m.summary || "Daripada ringkasan artikel";
  $("snippet").innerHTML =
    "iDengar › blog › " +
    esc(p.slug || slugify(p.title)) +
    "<b>" +
    esc(m.title) +
    "</b>" +
    esc(m.description);
}
fields.forEach(
  (k) =>
    ($(k).oninput = () => {
      dirty = true;
      update();
    }),
);
const suggest = (n) =>
  ({
    "saringan-klinik": "Pemeriksaan pendengaran di klinik",
    "hero-pakcik": "Warga emas menjalani pemeriksaan telinga",
    sukarelawan: "Pasukan sukarelawan",
    "cerita-kampung": "Suasana di kampung",
    "cerita-pasar": "Suasana di pasar",
    "cerita-sekolah": "Suasana di sekolah",
    "cerita-sabah": "Komuniti di Sabah",
  })[n] || $("title").value;
$("suggest").onclick = () => {
  $("alt").value = suggest(cover);
  dirty = true;
  update();
};
$("preview").onclick = () => {
  const p = data();
  openDialog(
    "Pratonton artikel",
    `<article><p>${esc(p.topic)}</p><h1>${esc(p.title)}</h1><img src="${img(p.image)}" alt="${esc(p.alt)}">${render(p.ops)}${linkOK(p.source) ? '<a href="' + esc(p.source) + '" target="_blank" rel="noopener">Rujukan asal ↗</a>' : ""}</article>`,
  );
  $("content")
    .querySelectorAll("a")
    .forEach((a) => {
      a.target = "_blank";
      a.rel = "noopener";
    });
};
let saving = false;
async function save(published) {
  if (saving) return;
  const p = data();
  if (!p.title) return note("Masukkan tajuk artikel.");
  if (published && (!p.topic || !seo(p).text))
    return note("Lengkapkan topik dan isi artikel.");
  if (p.source && !linkOK(p.source)) return note("Semak pautan sumber.");
  saving = true;
  $("compose").inert = true;
  try {
    posts = await api("blog", { ...p, published });
    current = posts.find((x) => x.slug === (p.slug || slugify(p.title)));
    dirty = false;
    $("state").textContent = published
      ? "Terbit"
      : current.draft
        ? "Suntingan draf"
        : "Draf";
    note(
      published
        ? "Artikel diterbitkan."
        : current.draft
          ? "Draf disimpan. Artikel asal kekal terbit."
          : "Draf disimpan.",
    );
    update();
  } finally {
    saving = false;
    $("compose").inert = false;
  }
}
$("save").onclick = () => save(false);
$("publish").onclick = () => save(true);

async function compress(file) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 15000000
  )
    throw Error("Pilih JPG, PNG atau WebP sehingga 15 MB.");
  const bitmap = await createImageBitmap(file);
  const c = document.createElement("canvas"),
    ratio = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  c.width = Math.max(1, Math.round(bitmap.width * ratio));
  c.height = Math.max(1, Math.round(bitmap.height * ratio));
  c.getContext("2d").drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  for (const quality of [0.86, 0.68, 0.5]) {
    const blob = await new Promise((done) =>
      c.toBlob(done, "image/webp", quality),
    );
    if (blob?.type === "image/webp" && blob.size <= 2000000) return blob;
  }
  throw Error("Gambar terlalu besar. Cuba gambar lebih kecil.");
}
async function media(inline) {
  const r = inline ? range() : null;
  openDialog(
    inline ? "Gambar dalam artikel" : "Gambar utama",
    '<p>Pilih gambar sedia ada atau muat naik JPG, PNG atau WebP sehingga 15 MB. Gunakan gambar untuk paparan umum sahaja.</p><label>Muat naik gambar<input id="upload" type="file" accept="image/jpeg,image/png,image/webp"></label><p id="progress">Memuatkan galeri…</p><div id="gallery"></div>',
  );
  const gallery = $("gallery"),
    progress = $("progress");
  function pick(name, label) {
    if (!inline) {
      cover = name;
      $("cover").src = img(name);
      $("alt").value = "";
      dirty = true;
      update();
      $("pop").close();
      return;
    }
    openDialog(
      "Terangkan gambar",
      '<label>Teks alternatif<input maxlength="180" id="pictureAlt" value="' +
        esc(suggest(name) || label) +
        '"></label><button class="primary" id="place">Masukkan gambar</button>',
    );
    $("place").onclick = () => {
      insert(r.index, { photo: { name, alt: $("pictureAlt").value.trim() } });
      $("pop").close();
    };
  }
  $("upload").onchange = async (e) => {
    const input = e.target,
      file = input.files[0];
    if (!file) return;
    gallery.inert = true;
    input.disabled = true;
    progress.textContent = "Memampat dan memuat naik…";
    try {
      const blob = await compress(file),
        item = await api("media?name=" + encodeURIComponent(file.name), blob);
      if (input.isConnected) pick(item.name, item.label);
    } finally {
      gallery.inert = false;
      input.disabled = false;
      progress.textContent = "";
    }
  };
  const { items, images } = await all("media");
  if (!gallery.isConnected) return;
  progress.textContent = "";
  for (const item of [
    ...items.sort((a, b) => b.date - a.date),
    ...images.map((name) => ({ name, label: name.replaceAll("-", " ") })),
  ]) {
    const btn = document.createElement("button");
    btn.innerHTML =
      '<img loading="lazy" alt="" src="' +
      img(item.name) +
      '">' +
      esc(item.label);
    btn.onclick = () => pick(item.name, item.label);
    gallery.append(btn);
  }
}
$("inline").onclick = () => media(true);
$("choose").onclick = () => media(false);
const filtered = () =>
  records.filter(
    (r) =>
      (!$("status").value || $("status").value === r.status) &&
      matches([r.nama, r.telefon, r.rujukan, r.negeri], $("query")),
  );
function inbox() {
  const rows = filtered();
  $("total").textContent =
    rows.length +
    " daripada " +
    records.length +
    " pertanyaan · Eksport mengikut paparan";
  $("excel").disabled = !rows.length;
  $("rows").replaceChildren();
  for (const r of rows) {
    const item = document.createElement("div");
    item.className = "box";
    const tel = String(r.telefon || "")
      .replace(/\D/g, "")
      .replace(/^0/, "60");
    item.innerHTML = `<div class="flex"><h2>${esc(r.nama)}</h2><span class="chip">${esc(r.jenis || "Rekod lama")}</span><small class="right">${esc(r.rujukan)} · ${new Date(r.dihantar_pada).toLocaleString("ms-MY", { timeZone: "Asia/Kuala_Lumpur" })}</small></div><p>${esc(r.kategori)} · ${esc(r.negeri)} · ${esc(r.telefon)}</p><p>${esc(r.catatan || "Tiada catatan")}</p><div class="flex">${/^\d{9,15}$/.test(tel) ? '<a class="button" href="https://wa.me/' + tel + '" target="_blank" rel="noopener noreferrer">WhatsApp ↗</a>' : ""}<select aria-label="Status susulan">${["Belum ditanda", "Baharu", "Dalam tindakan", "Selesai"].map((s) => "<option " + (s === r.status ? "selected " : "") + (s === "Belum ditanda" ? "disabled" : "") + ">" + s + "</option>").join("")}</select></div>`;
    const select = item.querySelector("select");
    select.onchange = () =>
      busy(select, async () => {
        const status = select.value;
        try {
          await api("senarai", { key: r.key, status });
          r.status = status;
          note("Status disimpan.");
          inbox();
        } catch (e) {
          select.value = r.status;
          throw e;
        }
      });
    $("rows").append(item);
  }
}
$("query").oninput = $("status").onchange = inbox;
$("excel").onclick = () => exportExcel(filtered());
start().catch((e) => {
  $("login").hidden = false;
  if (location.search === "?ditukar")
    note("Kata laluan ditukar. Log masuk semula.");
  else if (e.message !== "Sila log masuk semula.") error(e);
});
