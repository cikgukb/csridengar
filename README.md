# iDengar

Laman Cloudflare Workers dengan aset statik dan storan KV PERMOHONAN. Gunakan Node 22, npm ci, node test.mjs dan npm run dev. Wrangler menjalankan vendor.mjs untuk menyalin Quill dan fflate ke direktori aset semasa pembangunan dan deployment. Jalankan npm run deploy hanya pada akaun projek yang betul. Pastikan fail pengesahan Google kekal.

## Panel di /admin

Gunakan nama pengguna admin. Kata laluan awal rawak dilindungi oleh Windows pada komputer penyediaan. Tukar di Tetapan dan simpan kata laluan baharu di pengurus kata laluan. Kuki sesi bertahan sehingga lapan jam. Log keluar selepas selesai. Akses melalui header x-admin-key telah ditamatkan. ADMIN_KEY ialah rahsia pelayan yang turut digunakan untuk pengesahan kata laluan baharu. Menukarnya memerlukan penetapan semula kata laluan. Untuk ujian tempatan sahaja gunakan LOCAL_ADMIN_DIGEST dalam .dev.vars dengan nilai SHA-256 heksadesimal bagi kata laluan ujian. Jangan sambungkan ujian ke KV produksi.

Penetapan semula oleh pengendali berkuasa memerlukan penggantian digest dalam src/initial.js dengan digest kata laluan rawak baharu berentropi tinggi, deployment, kemudian pembatalan semua rekod panel:s: serta penyingkiran rekod panel:auth. Jangan simpan kata laluan sebenar dalam repositori. Hadkan akses Cloudflare kepada orang yang dibenarkan.

## Artikel dan media

Pilih Artikel baharu atau Sunting. Letakkan kursor pada kedudukan yang dikehendaki dan pilih Gambar atau YouTube. Klik media dalam editor untuk mengalih atau membuangnya dari teks. Semak teks alternatif. Gunakan imej yang sesuai untuk paparan umum sahaja. Fail dimampatkan ke WebP sehingga 2 MB dan disimpan sebagai photo:UUID. Semua gambar yang dimuat naik mempunyai pautan awam walaupun artikel masih draf. Buang gambar daripada teks tidak memadamkan fail dalam galeri.

Semak pratonton sebelum terbit. Tajuk SEO dan deskripsi yang kosong menggunakan tajuk artikel dan ringkasan atau petikan awal isi. Skor berdasarkan lapan semakan panduan. Penerbitan mengemas kini sitemap. Google menentukan masa dan hasil pengindeksan.

Artikel disimpan sebagai blog:articles:v1 dengan artikel asal dari src/blog.js sebelum simpanan pertama. Draf suntingan disimpan berasingan dalam medan draft. URL dikekalkan selepas simpanan pertama. Gunakan satu tab penyunting pada satu masa. Data KV mungkin mengambil masa untuk diselaraskan dan simpanan terlalu rapat boleh ditolak. Jika menerima ralat simpan, kekalkan teks dan semak versi sebelum mencuba semula.

## Pertanyaan

POST /api/pertanyaan menyimpan rekod mohon:*. Tab Pertanyaan membaca 50 rekod setiap halaman sehingga lengkap. Tapis mengikut status atau cari nama, rujukan, nombor telefon dan negeri. WhatsApp membuka perbualan untuk dihantar sendiri. Eksport Excel menggunakan senarai yang ditapis. Simpan fail secara sulit.

Jika domain berubah, kemas kini base dalam src/site.js, senarai hos dalam src/admin.js dan Search Console.
