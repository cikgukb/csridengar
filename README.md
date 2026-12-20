# iDengar

Worker Cloudflare dengan aset statik dan HTML dijana di pelayan. Jalankan npm ci, npm run dev dan node test.mjs. Untuk pembangunan sahaja, tetapkan ADMIN_KEY dalam .dev.vars. Pada Cloudflare gunakan runtime secret.

## Urus blog
Buka /admin dan masukkan kunci pentadbir. Pilih Tambah artikel atau artikel sedia ada. Masukkan topik, tajuk, ringkasan, gambar dan isi. Mulakan baris subtajuk dengan ## diikuti ruang. Untuk bahan Facebook yang telah disahkan, masukkan teks dan pautan sumber HTTPS. Simpan draf untuk menyembunyikan artikel atau Terbitkan untuk memaparkannya di /blog dan /sitemap.xml. URL kekal selepas suntingan.

KV PERMOHONAN menyimpan koleksi blog:articles:v1 berasingan daripada mohon:*. Koleksi awal datang dari src/blog.js sehingga simpanan pertama. Gunakan satu penyunting pada satu masa kerana koleksi disimpan sebagai satu rekod. Tunggu perubahan KV tersebar sebelum menyunting dari peranti lain.

## Pertanyaan
POST /api/pertanyaan menyimpan rekod. GET /api/senarai atau /api/senarai?format=csv memerlukan header x-admin-key. Had paparan 1000 rekod. Rekod lama tiada jenis. Tiada penghantaran automatik ke WhatsApp.

## SEO
Apabila domain berubah, kemas kini base dalam src/site.js dan sahkan domain baharu di Search Console. Kekalkan fail pengesahan awam Google.
