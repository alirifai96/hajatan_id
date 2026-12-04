# Hajatan.ID — Buku Tamu Digital

Aplikasi web SaaS untuk mencatat tamu dan amplop hajatan (pernikahan, khitanan) dari HP, **tetap berjalan walau sinyal hilang**.

- Frontend: HTML/CSS/JS murni (tanpa framework, tanpa CDN JS) — di-hosting di GitHub Pages, dapat dipasang sebagai aplikasi (PWA).
- Backend: Google Apps Script sebagai REST API JSON + Google Sheets (database) + Google Drive (bukti transfer).
- Panduan pemasangan: lihat **PANDUAN-INSTALASI.md**.

## Struktur

```
index.html            halaman tunggal (SPA, router berbasis #hash)
manifest.webmanifest  PWA
sw.js                 service worker (aset offline; API tidak pernah di-cache)
css/style.css         design system (emerald · gold · cream)
js/config.js          ← satu-satunya file yang perlu diubah (GAS_API_URL, VERSI)
js/inti.js            utilitas, ikon, UI, klien API, lapisan data SWR, sesi
js/toko.js            penyimpanan tamu di perangkat (IndexedDB) + mesin sinkron
js/router.js          router instan + shell (publik/tenant/admin)
js/hal-publik.js      landing, daftar, masuk, wajib ganti password, privasi
js/hal-tenant.js      catat tamu, daftar tamu, ringkasan, akun, upgrade, pratinjau ekspor
js/hal-admin.js       dashboard, tenant, pembayaran, pengaturan
js/ekspor.js          pembuat XLSX & PDF berkop (dimuat saat dibutuhkan)
ikon/                 ikon aplikasi
```

## Arsitektur kecepatan (standar gas-scale-turbo2)

| Momen | Hasil uji (latensi buatan 1 dtk/panggilan) |
|---|---|
| Simpan tamu → tampil di daftar | ± 120 ms, 0 panggilan (disimpan di HP dulu) |
| Pindah menu tenant | 60–95 ms, 0 panggilan |
| Pindah menu admin (setelah prefetch) | 50–100 ms, 0 panggilan |
| Cari nama/alamat (1.000+ tamu) | < 100 ms, di perangkat |
| Daftar / login → halaman utama + data awal | 1 panggilan |
| Sinkron tamu (maks 50/kirim) + tarik data HP lain | 1 panggilan, 0 baca Sheets, 2 tulis |
| Muat ulang (F5) / buka ulang aplikasi | konten tampil ± 400 ms tanpa menunggu server |
| Simpan pengaturan / setujui Pro / kirim bukti | 1 panggilan (tulis + baca ulang sekaligus) |
| Ekspor PDF 1.200 tamu (56 halaman) | ± 50 ms di perangkat |
| Preflight CORS | 0 |

Privasi: panel admin tidak memiliki endpoint untuk membaca data tamu atau nominal amplop tenant.
