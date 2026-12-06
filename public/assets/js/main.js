/* I Dengar — navigasi dan borang permohonan */
(function () {
  'use strict';

  const root = document.documentElement;

  /* ---------- Tahun ---------- */
  const tahun = document.getElementById('tahun');
  if (tahun) tahun.textContent = new Date().getFullYear();

  /* ---------- Saiz teks ---------- */
  const btnTeks = document.getElementById('btnTeks');
  const simpanTeks = (() => { try { return localStorage.getItem('idengar-teks') === 'besar'; } catch (e) { return false; } })();
  if (simpanTeks) { root.classList.add('teks-besar'); btnTeks && btnTeks.setAttribute('aria-pressed', 'true'); }
  btnTeks && btnTeks.addEventListener('click', () => {
    const on = root.classList.toggle('teks-besar');
    btnTeks.setAttribute('aria-pressed', String(on));
    try { localStorage.setItem('idengar-teks', on ? 'besar' : 'biasa'); } catch (e) { /* abaikan */ }
  });

  /* ---------- Nav ---------- */
  const nav = document.getElementById('nav');
  const burger = document.getElementById('burger');
  const mobile = document.getElementById('mobileMenu');
  const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 10);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
  if (burger && mobile) {
    burger.addEventListener('click', () => {
      const open = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!open));
      burger.setAttribute('aria-label', open ? 'Buka menu' : 'Tutup menu');
      mobile.hidden = open;
    });
    mobile.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
      burger.setAttribute('aria-expanded', 'false');
      burger.setAttribute('aria-label', 'Buka menu');
      mobile.hidden = true;
    }));
  }

  /* ---------- Borang permohonan ---------- */
  const form = document.getElementById('borangMohon');
  const status = document.getElementById('statusBorang');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      status.className = 'form__status';
      if (!form.checkValidity()) {
        form.reportValidity();
        status.textContent = 'Sila lengkapkan ruangan bertanda * sebelum menghantar.';
        status.classList.add('is-err');
        return;
      }
      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      const btn = form.querySelector('.form__submit');
      const asal = btn.textContent;
      btn.disabled = true; btn.textContent = 'Menghantar…';
      try {
        const res = await fetch('/api/mohon', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok) throw new Error(out.mesej || 'Permohonan tidak dapat dihantar.');
        form.classList.add('is-sent');
        status.textContent = 'Terima kasih! Permohonan anda telah diterima (rujukan ' + out.rujukan + '). Pasukan I Dengar akan menghubungi anda dalam 5 hari bekerja.';
        status.classList.add('is-ok');
        form.reset();
      } catch (err) {
        status.textContent = (err && err.message) || 'Permohonan belum dihantar. Sila cuba lagi atau hubungi I Dengar melalui WhatsApp.';
        status.classList.add('is-err');
      } finally {
        btn.disabled = false; btn.textContent = asal;
      }
    });
  }
})();
