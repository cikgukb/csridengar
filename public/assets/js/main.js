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
