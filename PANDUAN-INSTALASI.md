# 📋 Panduan Instalasi — Hajatan.ID

Aplikasi terdiri dari dua bagian:

| Bagian | Isi | Tempat |
|---|---|---|
| **Backend** | `Kode.gs` + `appsscript.json` | Google Apps Script (akun Google Anda) |
| **Frontend** | Folder ZIP ini (`index.html`, `css/`, `js/`, `ikon/`, …) | GitHub Pages (gratis) |

Waktu yang dibutuhkan: ± 20–30 menit.

---

## BAGIAN A — Backend (Google Apps Script)

### A1. Buat proyek
1. Buka **https://script.google.com** → **Proyek baru**.
2. Ganti nama proyek (kiri atas) menjadi `Hajatan.ID API`.
3. Klik file `Kode.gs` di editor → hapus isinya → **tempel seluruh isi `Kode.gs`** → simpan (Ctrl+S).

### A2. Pasang `appsscript.json`
1. Klik ikon ⚙️ **Setelan proyek** (sidebar kiri).
2. Centang **"Tampilkan file manifes 'appsscript.json' di editor"**.
3. Kembali ke **Editor** → buka `appsscript.json` → ganti isinya dengan file `appsscript.json` yang diberikan → simpan.

### A3. Jalankan setup (HANYA SEKALI)
1. Di toolbar, pilih fungsi **`setupAppEnvironment`** → klik **▶ Jalankan**.
2. Muncul permintaan izin → **Tinjau izin** → pilih akun Anda → **Advanced / Lanjutan** → **Buka Hajatan.ID API (tidak aman)** → **Izinkan**.
   > Peringatan "tidak aman" normal untuk skrip buatan sendiri.
3. Buka **Log eksekusi** (bagian bawah). Pastikan muncul ✅ dan **catat password admin** yang tampil:
   ```
   🔑 AKUN ADMIN (catat sekarang, hanya ditampilkan sekali):
      Username : admin
      Password : xxxxxxxxxx
   ```
4. Cek Google Drive: folder **📁 Hajatan.ID** berisi database, folder `Bukti_Transfer`, dan `Backup`.

> ⚠️ Jangan jalankan `setupAppEnvironment` dua kali. Fungsi ini sudah dijaga agar menolak bila dijalankan ulang.

### A4. Deploy sebagai Web App
1. Klik **Deploy** → **Deployment baru**.
2. Ikon ⚙️ di samping "Pilih jenis" → **Aplikasi web**.
3. Isi:
   - **Jalankan sebagai:** *Saya (email Anda)*
   - **Siapa yang memiliki akses:** *Siapa saja (Anyone)*
4. Klik **Deploy** → **SALIN URL** yang berakhiran **`/exec`**.

Uji cepat: buka URL `/exec` itu di browser. Harus tampil teks seperti `{"ok":true,"data":{"app":"Hajatan.ID",...}}`.

---

## BAGIAN B — Frontend (GitHub Pages)

### B1. Isi alamat backend
1. Ekstrak ZIP. **Folder hasil ekstraksi inilah folder proyek Anda** — di dalamnya langsung terlihat `index.html`.
2. Buka `js/config.js` dengan Notepad, ganti `PASTE_URL_EXEC_DI_SINI` dengan URL `/exec` dari langkah A4:
   ```js
   GAS_API_URL: 'https://script.google.com/macros/s/AKfy..../exec',
   ```
3. Simpan.

### B2. Unggah ke GitHub Pages
Ikuti langkah lengkapnya di percakapan (saya pandu satu per satu). Ringkasnya:

1. Buat repository **Public** di github.com (jangan centang README).
2. Buka terminal **di folder hasil ekstraksi tadi** (yang berisi `index.html`), lalu:
   ```bash
   git init
   git add .
   git commit -m "Upload pertama"
   git branch -M main
   git remote add origin https://github.com/USERNAME/NAMA-REPO.git
   git push -u origin main
   ```
   Saat diminta password, tempel **Personal Access Token** (bukan password GitHub).
3. Di repo: **Settings → Pages** → Source **Deploy from a branch** → Branch **main / (root)** → **Save** → centang **Enforce HTTPS**.
4. Tunggu 1–2 menit. Situs aktif di `https://USERNAME.github.io/NAMA-REPO/`.

> ❗ Jangan unggah lewat tombol "Upload files" di web GitHub — struktur folder `css/` dan `js/` akan rusak.

---

## BAGIAN C — Uji coba pertama

1. Buka situs → **Masuk** sebagai `admin` dengan password dari langkah A3 → buat password baru.
2. Buka **Pengaturan** → isi biaya Pro, nama bank, nomor rekening, atas nama, dan **nomor WhatsApp admin** → **Simpan**.
3. Keluar → **Daftar Gratis** dengan akun uji → catat beberapa tamu.
4. Matikan data seluler / Wi-Fi → catat 1 tamu → nyalakan lagi → status kembali **Online** (data terkirim).
5. Buka di HP kedua dengan akun yang sama → data muncul (± 30 detik).
6. Uji upgrade: unggah bukti → admin **Setujui** → tenant menjadi PRO → coba **Ekspor** Excel & PDF.

Di Google Sheets, data tamu tiap acara ada di tab `G_xxxxxxxx` masing-masing.

---

## BAGIAN D — Perawatan

| Kebutuhan | Caranya |
|---|---|
| **Update kode backend** | Tempel `Kode.gs` baru → **Deploy → Kelola deployment → ✏️ Edit → Versi: Versi baru → Deploy**. URL `/exec` tetap sama. |
| **Update tampilan (frontend)** | Ubah file → naikkan `VERSI` di `js/config.js` **dan** di `sw.js` (mis. `1.0.1`) → `git add .` → `git commit -m "update"` → `git push`. |
| **Edit data langsung di Google Sheets** | Setelah mengedit, jalankan fungsi **`bersihkanCache`** dari editor agar aplikasi langsung membaca data terbaru (tanpa ini, perubahan terlihat ≤ 1 jam). |
| **Tambah admin lain** | Isi `USERNAME` dan `PASSWORD` di fungsi `tambahAdmin` → jalankan → kosongkan lagi. |
| **Pemicu otomatis** | Sudah terpasang oleh setup: hangatkan cache (5 menit), **backup harian** 02.00 (14 salinan terakhir), **arsip bulanan** acara > 6 bulan. Pasang ulang dengan menjalankan `pasangPemicu`. |
| **Matikan pemanas cache** | Setelan proyek → Script Properties → `KEEP_WARM` = `off`. |

### Kuota Google (penting saat musim hajatan)
- Akun Gmail gratis: ± **90 menit** waktu proses per hari. Akun **Google Workspace**: ± 6 jam/hari.
- Aplikasi sudah dirancang hemat: pencatatan disimpan di HP dulu dan dikirim berkelompok (maks 50 tamu per kirim), data dibaca dari cache, dan ekspor dibuat di HP.
- Bila rutin ada > 20 acara bersamaan tiap akhir pekan, sebaiknya gunakan akun Google Workspace untuk Apps Script ini.

---

## BAGIAN E — Mengatasi masalah

| Gejala | Penyebab & solusi |
|---|---|
| Situs tampil, muncul banner **"Backend belum dihubungkan"** | `GAS_API_URL` di `js/config.js` belum diisi / salah. Perbaiki, naikkan VERSI, push ulang. |
| Toast **"Respons bukan JSON"** | Akses Web App bukan *Anyone*, atau URL bukan `/exec`. Ulangi A4. |
| Toast **"Tidak dapat terhubung ke server"** | Internet putus. Pencatatan tamu tetap berjalan; data dikirim otomatis saat online. |
| Situs 404 di GitHub Pages | `index.html` tidak berada di root repo (folder salah saat `git init`). Lihat panduan perbaikan di percakapan. |
| Tampilan versi lama | Tekan **Ctrl+Shift+R**, atau pastikan VERSI di `config.js` & `sw.js` sudah dinaikkan. |
| Tenant lupa password | Tenant tekan **Lupa Password?** → WhatsApp admin → admin buka **Tenant → ⋯ → Reset Password** → kirim password sementara via WhatsApp. |
| Admin lupa password | Buka spreadsheet → tab `Admins` → hapus baris admin → jalankan `tambahAdmin` dengan password baru. |
