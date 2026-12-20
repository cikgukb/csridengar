const $ = (id) => document.getElementById(id);
$("menu").onclick = () =>
  $("menu").setAttribute("aria-expanded", $("nav").classList.toggle("open"));
$("nav").onclick = () => {
  $("nav").classList.remove("open");
  $("menu").setAttribute("aria-expanded", "false");
};
const form = $("tanya");
if (form) {
  if (["#mohon", "#hubungi", "#sumbang"].includes(location.hash))
    location.replace("#pertanyaan");
  document
    .querySelectorAll("[data-topic]")
    .forEach(
      (a) => (a.onclick = () => (form.elements.jenis.value = a.dataset.topic)),
    );
  form.onsubmit = async (e) => {
    e.preventDefault();
    const out = form.querySelector("output"),
      button = form.querySelector("button");
    button.disabled = true;
    out.textContent = "Sedang menghantar…";
    try {
      const res = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const data = await res.json();
      if (data.ok) {
        form.reset();
        out.textContent =
          "Pertanyaan diterima. Simpan nombor rujukan " + data.rujukan + ".";
      } else out.textContent = data.mesej;
    } catch {
      out.textContent =
        "Penghantaran tidak dapat disahkan. Hubungi kami melalui WhatsApp.";
    } finally {
      button.disabled = false;
    }
  };
}
if ($("login")) {
  const edit = $("editor"),
    list = $("list"),
    msg = $("msg");
  let posts = [];
  list.onchange = () => {
    const post = posts.find((p) => p.slug === list.value);
    for (const field of edit.querySelectorAll("[name]"))
      field.value =
        post?.[field.name] ??
        (field.name === "image" ? field.options[0].value : "");
    msg.textContent = "";
  };
  async function load(data) {
    msg.textContent = "Sila tunggu…";
    const buttons = document.querySelectorAll("form button");
    buttons.forEach((b) => (b.disabled = true));
    try {
      const res = await fetch("/api/blog", {
        method: data ? "POST" : "GET",
        headers: {
          "x-admin-key": $("key").value,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });
      const result = await res.json();
      if (!res.ok) {
        msg.textContent = result.mesej;
        return;
      }
      posts = result;
      $("login").hidden = true;
      edit.hidden = false;
      list.replaceChildren(
        new Option("Tambah artikel", ""),
        ...posts.map(
          (p) =>
            new Option(
              (p.published ? "Terbit • " : "Draf • ") + p.title,
              p.slug,
            ),
        ),
      );
      if (data) {
        list.value = posts[0].slug;
        list.onchange();
        msg.textContent = data.published
          ? "Artikel diterbitkan."
          : "Draf disimpan.";
      }
    } catch {
      msg.textContent =
        "Tidak dapat mengesahkan tindakan. Semak sambungan dan cuba lagi.";
    } finally {
      buttons.forEach((b) => (b.disabled = false));
      msg.scrollIntoView({ block: "center" });
    }
  }
  $("login").onsubmit = (e) => {
    e.preventDefault();
    load();
  };
  edit.onsubmit = (e) => {
    e.preventDefault();
    load({
      ...Object.fromEntries(new FormData(edit)),
      slug: list.value,
      published: e.submitter.value === "publish",
    });
  };
}
