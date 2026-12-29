# Pembaruan Hajatan.ID v1.2.0 — Logo Baru & Layar Pembuka

Backend (`Kode.gs`) **tidak berubah**. Tidak perlu deploy ulang Apps Script.

## Yang berubah
- Logo baru (hijau–emas) dipakai di semua tempat: navbar landing, halaman Masuk/Daftar/Lupa Password, header halaman Catat, sidebar Panel Admin, footer, mockup HP, favicon, ikon aplikasi (PWA/Android/iPhone), dan gambar pratinjau saat link dibagikan di WhatsApp.
- Layar pembuka baru: latar krem, logo penuh, garis muat emas, kilau bintang, dan nomor versi. Logo dimuat paling awal sehingga langsung tampil, lalu layar memudar halus begitu halaman siap (±0,7 dtk saat pertama buka, lebih cepat saat dimuat ulang).
- Font tidak lagi menahan tampilan awal sehingga layar pertama muncul lebih cepat.
- Perbaikan kecil: jarak teks "Sampai 300 tamu" di kartu harga.

## Berkas yang disalin ke folder repo Anda
| Berkas / folder | Keterangan |
|---|---|
| `index.html` | layar pembuka baru |
| `sw.js` | versi 1.2.0 + aset logo baru |
| `css/style.css` | gaya logo |
| `js/inti.js`, `js/router.js`, `js/hal-publik.js` | pemakaian logo |
| seluruh folder `ikon/` | logo & ikon baru — hapus `ikon/favicon.svg` yang lama |

⚠️ **Jangan menimpa `js/config.js` milik Anda** (berisi URL /exec). Cukup ubah satu baris:
```js
VERSI: '1.2.0'
```

## Kirim ke GitHub
```bash
git add -A
git commit -m "v1.2.0 logo baru dan layar pembuka"
git push
```
Tunggu 1–2 menit, lalu buka situs dan tekan **Ctrl+Shift+R**. Aplikasi yang sudah terpasang di HP akan memperbarui diri saat dibuka berikutnya. Ikon di layar utama HP baru berganti setelah aplikasi dipasang ulang (batasan Android/iOS).
