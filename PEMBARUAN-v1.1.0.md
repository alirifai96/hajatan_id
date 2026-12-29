# Pembaruan Hajatan.ID v1.1.0 — QRIS Dinamis untuk Upgrade Pro

> **v1.1.1:** tombol **Baca dari gambar QRIS** kini bekerja di semua browser (Chrome/Edge desktop, Firefox, Safari), tidak hanya Chrome Android. Untuk memperbarui dari v1.1.0: salin `js/qris.js`, `index.html`, dan `sw.js`, lalu ubah `VERSI` di `js/config.js` Anda menjadi `'1.1.1'`. Backend tidak berubah.

## Apa yang baru
- **QRIS Dinamis** di halaman Upgrade ke Pro. Nominal sudah terkunci di dalam QR, jadi tenant tinggal scan dan bayar dengan m-banking atau e-wallet apa pun. Uang masuk 100% ke rekening pemilik QRIS Statis (admin), **tanpa payment gateway dan tanpa biaya tambahan** selain MDR bank.
- **Kode unik Rp 1–499 per tenant** (bisa dimatikan). Contohnya Rp 50.000 menjadi Rp 50.410, sehingga setiap dana masuk langsung ketahuan milik tenant siapa.
- Tombol **Unduh QRIS (PNG)** untuk tenant yang membayar dari HP yang sama (lewat *Scan dari Galeri*).
- Menu **Pengaturan admin → QRIS Dinamis**: tempel atau baca teks QRIS Statis, validasi otomatis (checksum dan nama merchant), dan **QR uji Rp 1.000** untuk memastikan rekening tujuan benar.
- Layar verifikasi admin menampilkan **metode bayar** dan **nominal yang harus dicocokkan persis**, plus pengingat SOP 3 cek.
- Transfer bank manual tetap tersedia sebagai pilihan kedua.
- Gambar QR dibuat sendiri oleh aplikasi (tanpa CDN), dan nominal dihitung oleh server sehingga tidak bisa diubah dari browser.

---

## Langkah 1 — Perbarui backend (Apps Script)
1. Buka proyek Apps Script → `Kode.gs` → hapus semua isinya → tempel `Kode.gs` versi 1.1.0 → simpan.
2. **Deploy → Kelola deployment → ✏️ Edit → Versi: Versi baru → Deploy.** URL `/exec` tetap sama.
3. **Jangan** menjalankan `setupAppEnvironment` lagi. Baris pengaturan `qris_statis` dan `kode_unik` dibuat otomatis saat admin menekan Simpan Pengaturan.

## Langkah 2 — Perbarui frontend (GitHub Pages)
Dari ZIP v1.1.0, salin file berikut ke folder proyek Anda dan timpa file lamanya:

| File | Keterangan |
|---|---|
| `js/qris.js` | **baru**: mesin QRIS dinamis + pembuat gambar QR |
| `js/hal-tenant.js` | halaman Upgrade Pro dengan QRIS |
| `js/hal-admin.js` | Pengaturan QRIS + verifikasi |
| `css/style.css` | tampilan kartu QRIS |
| `index.html`, `sw.js` | versi 1.1.0 |

> ⚠️ **Jangan menimpa `js/config.js`**, karena alamat `/exec` Anda ada di sana. Cukup ubah `VERSI: '1.0.x'` menjadi `VERSI: '1.1.0'`.

Lalu jalankan di terminal:
```bash
git add .
git commit -m "QRIS dinamis upgrade Pro v1.1.0"
git push
```
Tunggu 1–2 menit, buka situs, lalu tekan **Ctrl+Shift+R**.

## Langkah 3 — Pasang QRIS Statis milik usaha Anda
1. Siapkan **QRIS Statis resmi atas nama usaha Anda sendiri** (dari bank atau DANA Bisnis, GoPay Merchant, dll).
2. Masuk sebagai admin → **Pengaturan → QRIS Dinamis**.
3. Isi teks QRIS dengan salah satu cara:
   - **Baca dari gambar QRIS**: pilih foto, screenshot, atau file gambar QRIS (berfungsi di semua browser), atau
   - **Tempel teks mentah**: scan QRIS dengan aplikasi pemindai yang punya fitur *Lihat teks mentah / Show raw content*. Teksnya diawali `000201` dan diakhiri `6304XXXX`.
4. Pastikan muncul **✓ QRIS valid · Merchant: NAMA USAHA ANDA**.
5. **Scan QR uji Rp 1.000** di sebelah kanan dengan HP Anda. Pastikan nama penerima yang muncul adalah usaha Anda. Tidak perlu dibayar.
6. Centang atau hapus centang **kode unik**, lalu tekan **Simpan Pengaturan**. Status kartu menjadi **Aktif**.

Untuk mematikan QRIS, kosongkan teksnya lalu simpan. Tenant akan kembali hanya melihat transfer bank.

## Langkah 4 — Uji coba sebelum dipakai
| Uji | Yang harus terlihat |
|---|---|
| Scan QR di halaman Upgrade tenant | Nama merchant usaha Anda, nominal terisi otomatis (mis. Rp 50.410) dan tidak bisa diubah |
| Unduh QRIS (PNG) → *Scan dari Galeri* di aplikasi bank | QR terbaca dengan nominal yang sama |
| Kirim bukti → panel admin Pembayaran | Muncul label **QRIS** dan nominal yang harus dicocokkan |

## SOP verifikasi admin (wajib)
Jangan klik **Setujui** hanya berdasarkan screenshot, karena bukti mudah dipalsukan. Cocokkan 3 hal di **mutasi rekening / aplikasi merchant**:
1. **Nominal persis** sama, termasuk kode unik.
2. **Waktu transaksi** sesuai waktu pengajuan.
3. Dana **benar-benar tercatat masuk**.

> Catatan: cara ini tidak terhubung ke API bank, jadi status lunas tetap diverifikasi manual oleh admin. Kalau volume pembayaran sudah besar, langkah berikutnya adalah payment gateway resmi (Midtrans, Xendit, Tripay) dengan konfirmasi otomatis lewat webhook.
