/* ============================================================================
   HAJATAN.ID — hal-publik.js : Landing · Daftar · Masuk · Wajib Ganti Password · Privasi
   ============================================================================ */
'use strict';

var PUB_DEF = { biaya_pro: 50000, batas_gratis: 300, wa_admin: '' };
function setPublik() { return Data.intip('set.public', {}) || ls('hj_pub') || PUB_DEF; }
Data.dengar(function (a, d) { if (a === 'set.public' && d) ls('hj_pub', d); });

/* Setelah login/daftar: 1 panggilan sudah membawa boot + data awal (turbo2 §4.3) */
function setelahMasuk(res) {
  Sesi.simpan(res.data.token);
  var s = res.sesudah || [], boot = s[0];
  var lanjut = boot && boot.ok ? Promise.resolve(boot.data) : API.panggil('auth.boot', {});
  return lanjut.then(function (b) {
    Sesi.terapkanBoot(b);
    if (b.role === 't') {
      return Toko.buka(Sesi.uid).then(function () {
        if (s[1] && s[1].ok) Sinkron.terapkanTarik(s[1].data);
        Sinkron.mulai();
      });
    }
    prefetchAdmin();
  }).then(function () {
    var k = HST._kembali; HST._kembali = null;
    var ok = k && ((Sesi.role === 'a' && k.indexOf('#/admin') === 0) || (Sesi.role === 't' && k.indexOf('#/admin') !== 0 && k.length > 3));
    Router.ke(Sesi.me.must_change ? '#/ganti-password' : (ok ? k : Router.rumah()));
  });
}
function sesudahLogin() { return [['auth.boot', {}], ['sync.pull', { since: 0 }], ['admin.dash', {}]]; }

/* ---------------- LANDING (W-01) ---------------- */
Router.daftar('beranda', {
  akses: 'publik', shell: 'publik', judul: 'Hajatan.ID — Buku Tamu Digital untuk Hajatan Anda', kerangka: false,
  render: function (ctx) {
    var p = setPublik();
    API.hangatkan('pub');
    Q('set.public', {}).then(function (d) { if (d && !ctx.basi()) { $$('[data-biaya]', ctx.el).forEach(function (e) { e.textContent = rp(d.biaya_pro); }); $$('[data-batas]', ctx.el).forEach(function (e) { e.textContent = angka(d.batas_gratis); }); var l = $('.foot .links', ctx.el); if (d.wa_admin && l && !$('[data-wa]', l)) l.insertAdjacentHTML('beforeend', '<a class="gold" data-wa target="_blank" rel="noopener" href="' + waLink(d.wa_admin, 'Halo Admin Hajatan.ID, saya ingin bertanya.') + '">' + ik('msg', 'ic-sm') + ' Hubungi Admin</a>'); } }).catch(function () { });
    ctx.el.innerHTML =
      (API.siap() ? '' : '<div class="cfg-warn">' + ik('alert', 'ic-sm') + ' Backend belum dihubungkan — isi <b>GAS_API_URL</b> di <code>js/config.js</code>.</div>') +
      '<nav class="nav-pub"><div class="in-w"><a class="brand" href="#/" aria-label="Hajatan.ID — beranda">' + logoPenuh('nav-logo', 214) + '</a><div class="links"><a class="tx" href="#fitur" data-gulir="fitur">Fitur</a><a class="tx" href="#harga" data-gulir="harga">Harga</a>' +
      '<a class="btn btn-out btn-sm" href="#/masuk">Masuk</a><a class="btn btn-pri btn-sm" href="#/daftar">Daftar Gratis</a></div></div></nav>' +
      '<section class="hero"><svg class="orn-svg" viewBox="0 0 200 200" fill="none" stroke="currentColor"><circle cx="100" cy="100" r="96"/><circle cx="100" cy="100" r="70"/><path d="M100 4v192M4 100h192M32 32l136 136M168 32 32 168"/></svg><div class="in-w"><div>' +
      '<span class="badge-hero"><span class="dot"></span>Solusi Buku Tamu Digital Modern</span>' +
      '<h1>Buku Tamu Digital untuk <span class="u">Hajatan</span> Anda</h1>' +
      '<p class="lead">Catat tamu &amp; amplop dari HP, tetap jalan walau sinyal hilang. Dirancang untuk keluarga Indonesia agar acara berjalan tenang, rapi, dan penuh kehangatan.</p>' +
      '<div class="cta"><a class="btn btn-pri btn-lg" href="#/daftar">Daftar Gratis ' + ik('arrowr', 'ic-sm') + '</a><a class="btn btn-sec btn-lg" href="#/masuk">Masuk</a></div></div>' +
      '<div><div class="phone" aria-hidden="true"><div class="ph-h">' + logoIkon('ph-mark') + 'Walimatul \'Urs <span class="chip c-ok" style="margin-left:auto;height:18px;font-size:9px">Online</span></div><div class="ph-b"><div class="ph-card">' +
      '<div class="ph-l">Nama Tamu</div><div class="ph-in">Bpk. Hendra Wijaya</div><div class="ph-l">Alamat</div><div class="ph-in">Jl. Melati No. 4, Sukamaju</div><div class="ph-l">Amplop (Rp)</div><div class="ph-in mono" style="border-color:#1F4D3A;background:#F4FAF6">Rp 250.000</div><div class="ph-btn">✓ SIMPAN</div></div>' +
      '<div class="ph-card" style="display:flex;justify-content:space-between;font-size:10px"><span><b>Ibu Siti Aminah</b><br><span class="mono muted">10:42</span></span><span class="mono">Rp 150.000</span></div></div>' +
      '<div class="ph-nav"><span>Catat</span><span>Tamu</span><span>Ringkasan</span><span>Akun</span></div></div></div></div></section>' +
      '<section class="sec alt" id="fitur"><div class="in-w"><div class="sec-h"><h2>Dirancang untuk Kelancaran Acara Anda</h2><p>Semua kebutuhan pencatatan tamu dan amplop dalam satu aplikasi yang ringan dan mudah digunakan siapa saja.</p></div><div class="feat">' +
      fitur('wifioff', 'Tetap Jalan Offline', 'Catat tamu dan amplop meski sinyal di gedung atau desa lemah. Data terkirim otomatis begitu tersambung.') +
      fitur('calc', 'Total Amplop Otomatis', 'Jumlah tamu dan total amplop terhitung seketika, tanpa kalkulator dan tanpa selisih.') +
      fitur('devices', 'Bisa 2 HP Sekaligus', 'Meja penerima tamu ramai? Pakai dua HP dengan satu akun — data saling tersinkron.') +
      fitur('file', 'Ekspor Excel & PDF Berkop', 'Unduh laporan rapi berkop acara, siap dicetak dan diarsipkan keluarga.') +
      '</div></div></section>' +
      '<section class="sec"><div class="in-w"><div class="sec-h"><h2>Mulai dalam 3 Langkah Mudah</h2></div><div class="steps">' +
      '<div class="step"><div class="n">1</div><h4>Daftar</h4><p>Buat akun &amp; isi nama acara Anda</p></div>' +
      '<div class="step"><div class="n">2</div><h4>Catat Tamu</h4><p>Input nama, alamat &amp; amplop dari HP</p></div>' +
      '<div class="step"><div class="n">3</div><h4>Unduh Laporan</h4><p>Ekspor Excel &amp; PDF berkop resmi</p></div></div></div></section>' +
      '<section class="sec alt" id="harga"><div class="in-w"><div class="sec-h"><h2>Pilihan Paket Transparan</h2><p>Bayar sekali per acara, tanpa biaya langganan bulanan.</p></div><div class="price">' +
      '<div class="card"><div class="pl">Gratis</div><div class="amt">Rp 0</div><p class="muted small">Cocok untuk acara syukuran kecil atau uji coba.</p><ul>' +
      '<li>' + ik('checkc') + '<span>Sampai <span data-batas>' + angka(p.batas_gratis) + '</span> tamu</span></li><li>' + ik('checkc') + 'Pencatatan offline otomatis</li><li>' + ik('checkc') + 'Total amplop real-time</li><li>' + ik('checkc') + 'Bisa 2 HP sekaligus</li></ul>' +
      '<a class="btn btn-out btn-block" href="#/daftar">Daftar Gratis</a></div>' +
      '<div class="card pro"><span class="chip c-pro-fill tag">Rekomendasi</span><div class="pl">Pro</div><div class="amt" data-biaya>' + rp(p.biaya_pro) + '</div><p class="muted small">Untuk resepsi pernikahan &amp; hajatan besar tanpa batas.</p><ul>' +
      '<li>' + ik('checkc') + 'Tamu tanpa batas</li><li>' + ik('checkc') + 'Ekspor XLSX &amp; PDF berkop</li><li>' + ik('checkc') + 'Semua fitur paket Gratis</li></ul>' +
      '<a class="btn btn-gold btn-block" href="#/daftar">Mulai</a></div></div></div></section>' +
      '<footer class="foot"><div class="in-w"><span class="brand"><span class="mark-chip">' + logoIkon() + '</span>Hajatan.ID</span><span class="small" style="opacity:.8">© ' + new Date().getFullYear() + ' Hajatan.ID. Seluruh hak cipta dilindungi.</span><div class="links">' +
      '<a href="#/privasi">Kebijakan Privasi</a><a href="#/syarat">Syarat Penggunaan</a>' + (p.wa_admin ? '<a class="gold" href="' + waLink(p.wa_admin, 'Halo Admin Hajatan.ID, saya ingin bertanya.') + '" target="_blank" rel="noopener" data-wa>' + ik('msg', 'ic-sm') + ' Hubungi Admin</a>' : '') + '</div></div></footer>';
    ctx.on('click', '[data-gulir]', function (e, t) { e.preventDefault(); var s = document.getElementById(t.dataset.gulir); if (s) s.scrollIntoView({ behavior: 'smooth' }); });
  }
});
function fitur(i, j, t) { return '<div class="card"><div class="fi">' + ik(i) + '</div><h4>' + j + '</h4><p>' + t + '</p></div>'; }

/* ---------------- DAFTAR (W-02) ---------------- */
Router.daftar('daftar', {
  akses: 'publik', shell: 'publik', judul: 'Daftar', tamuSaja: true, kerangka: false,
  render: function (ctx) {
    API.hangatkan('pub');
    var p = setPublik();
    ctx.el.innerHTML = '<div class="auth-wrap"><div class="auth"><div class="card"><a class="brand auth-logo" href="#/" aria-label="Hajatan.ID — beranda">' + logoPenuh('', 240) + '</a>' +
      '<h2>Buat Akun Acara</h2><p class="sub">Gratis sampai ' + angka(p.batas_gratis) + ' tamu</p>' +
      '<form id="f-daftar" novalidate><div class="sec-lbl">Akun</div>' +
      '<div class="field"><label for="d-u">Username</label><input class="in" id="d-u" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="contoh: ahmad_siti" maxlength="20"><span class="help">Huruf kecil, angka, atau _ (4–20 karakter)</span></div>' +
      '<div class="field"><label>Password</label>' + UI.pw('password', 'Minimal 6 karakter', 'new-password') + '<span class="help">Minimal 6 karakter</span></div>' +
      '<div class="field"><label>Ulangi Password</label>' + UI.pw('password2', 'Ketik ulang password', 'new-password') + '</div>' +
      '<div class="sec-lbl" style="margin-top:22px">Data Acara (untuk kop laporan)</div>' + formAcara({}) +
      '<div class="sec-lbl" style="margin-top:22px">Kontak</div>' +
      '<div class="field"><label for="d-wa">Nomor WhatsApp</label><div class="grp"><span class="add">+62</span><input class="in" id="d-wa" name="no_wa" inputmode="tel" autocomplete="tel-national" placeholder="81234567890"></div><span class="help">Untuk verifikasi jika lupa password</span></div>' +
      '<div class="field"><label class="chk"><input type="checkbox" name="setuju"> <span>Saya setuju dengan <a href="#/privasi" target="_blank">Kebijakan Privasi</a></span></label></div>' +
      '<button class="btn btn-pri btn-block btn-lg" type="submit">Daftar &amp; Mulai Mencatat</button></form><hr class="hairline" style="margin:22px 0 16px">' +
      '<p class="alt">Sudah punya akun? <a class="link" href="#/masuk">Masuk</a></p></div></div></div>';
    var f = $('#f-daftar', ctx.el);
    UI.pasangMata(f);
    $('#d-u', f).addEventListener('input', function (e) { var v = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''); if (v !== e.target.value) e.target.value = v; });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = UI.dataForm(f), fe = {};
      if (!/^[a-z0-9_]{4,20}$/.test(d.username)) fe.username = 'Gunakan 4–20 huruf kecil, angka, atau _.';
      if (d.password.length < 6) fe.password = 'Password minimal 6 karakter.';
      else if (d.password !== d.password2) fe.password2 = 'Password tidak sama.';
      validasiAcaraKlien(d, fe);
      if (String(d.no_wa).replace(/\D/g, '').length < 9) fe.no_wa = 'Nomor WhatsApp tidak valid.';
      if (!d.setuju) fe.setuju = 'Centang persetujuan Kebijakan Privasi.';
      if (Object.keys(fe).length) return UI.galat(f, { fields: fe });
      UI.galat(f, null);
      var btn = $('[type=submit]', f); UI.sibuk(btn, true, 'Membuat akun…');
      Data.hapusSemua();
      T('auth.register', { username: d.username, password: d.password, nama_acara: d.nama_acara, jenis_acara: d.jenis_acara, nama_tuan_rumah: d.nama_tuan_rumah, tanggal_acara: d.tanggal_acara, alamat_acara: d.alamat_acara, no_wa: d.no_wa, dev: DEV },
        { lengkap: true, sesudah: [['auth.boot', {}], ['sync.pull', { since: 0 }]] })
        .then(function (res) { UI.toast('Akun berhasil dibuat. Selamat mencatat!', 'ok'); return setelahMasuk(res); })
        .catch(function (er) { UI.sibuk(btn, false); UI.galat(f, er); });
    });
  }
});
function formAcara(a) {
  var jenis = ['Pernikahan', 'Khitanan', 'Lainnya'].map(function (j) { return '<option' + (a.jenis_acara === j ? ' selected' : '') + '>' + j + '</option>'; }).join('');
  return '<div class="field"><label>Nama Acara</label><input class="in" name="nama_acara" maxlength="120" value="' + esc(a.nama_acara || '') + '" placeholder="Walimatul \'Urs Ahmad &amp; Siti"></div>' +
    '<div class="field"><label>Jenis Acara</label><select class="sel" name="jenis_acara">' + jenis + '</select></div>' +
    '<div class="field"><label>Tanggal Acara</label><input class="in" type="date" name="tanggal_acara" value="' + esc(a.tanggal_acara || '') + '"></div>' +
    '<div class="field"><label>Nama Tuan Rumah</label><input class="in" name="nama_tuan_rumah" maxlength="150" value="' + esc(a.nama_tuan_rumah || '') + '" placeholder="Bpk. H. Sulaiman &amp; Ibu Hj. Aminah"></div>' +
    '<div class="field"><label>Alamat Acara</label><textarea class="ta" name="alamat_acara" rows="2" maxlength="250" placeholder="Jl. Merdeka No. 12, Kel. Sukamaju">' + esc(a.alamat_acara || '') + '</textarea></div>';
}
function validasiAcaraKlien(d, fe) {
  if (String(d.nama_acara).trim().length < 3) fe.nama_acara = 'Nama acara minimal 3 huruf.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal_acara)) fe.tanggal_acara = 'Tanggal acara wajib diisi.';
  if (String(d.nama_tuan_rumah).trim().length < 2) fe.nama_tuan_rumah = 'Nama tuan rumah wajib diisi.';
  if (String(d.alamat_acara).trim().length < 3) fe.alamat_acara = 'Alamat acara wajib diisi.';
}

/* ---------------- MASUK (W-03) ---------------- */
Router.daftar('masuk', {
  akses: 'publik', shell: 'publik', judul: 'Masuk', tamuSaja: true, kerangka: false,
  render: function (ctx) {
    API.hangatkan('login');
    Q('set.public', {}).catch(function () { });
    ctx.el.innerHTML = '<div class="auth-wrap"><div class="auth"><div id="m-alert"></div><div class="card"><a class="brand auth-logo" href="#/" aria-label="Hajatan.ID — beranda">' + logoPenuh('', 240) + '</a>' +
      '<h2>Masuk</h2><p class="sub" style="color:var(--ink-2)">Kelola buku tamu acara Anda</p>' +
      '<form id="f-masuk" novalidate><div class="field"><label for="m-u">Username</label><input class="in" id="m-u" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Masukkan username"></div>' +
      '<div class="field"><label>Password</label>' + UI.pw('password', 'Masukkan password') + '</div>' +
      '<button class="btn btn-pri btn-block btn-lg" type="submit">Masuk</button></form>' +
      '<p style="text-align:center;margin-top:18px"><button class="link" type="button" id="lupa" style="border:0">Lupa Password?</button></p>' +
      '<div class="divider">atau</div><p class="alt">Belum punya akun? <a class="link" href="#/daftar">Daftar Gratis</a></p></div></div></div>';
    var f = $('#f-masuk', ctx.el);
    UI.pasangMata(f);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = UI.dataForm(f), fe = {};
      if (!d.username.trim()) fe.username = 'Username wajib diisi.';
      if (!d.password) fe.password = 'Password wajib diisi.';
      if (Object.keys(fe).length) return UI.galat(f, { fields: fe });
      UI.galat(f, null); $('#m-alert', ctx.el).innerHTML = '';
      var btn = $('[type=submit]', f); UI.sibuk(btn, true, 'Masuk…');
      Data.hapusSemua();
      T('auth.login', { username: d.username.trim(), password: d.password }, { lengkap: true, sesudah: sesudahLogin() })
        .then(setelahMasuk)
        .catch(function (er) {
          UI.sibuk(btn, false);
          if (er.code === 'LOCKED' || er.code === 'BLOCKED') $('#m-alert', ctx.el).innerHTML = '<div class="alert a-warn" style="margin-bottom:16px">' + ik('alert') + '<span>' + esc(er.message) + '</span></div>';
          else if (er.code === 'AUTH_FAILED') UI.galat(f, { fields: { password: er.message } });
          else UI.toast(er.message, 'err');
        });
    });
    $('#lupa', ctx.el).addEventListener('click', function () {
      var u = $('#m-u', ctx.el).value.trim(), p = setPublik();
      UI.modal({
        sheet: true, kelas: 'center', judul: 'Lupa Password?',
        isi: '<p class="muted" style="margin-bottom:18px">Hubungi admin via WhatsApp untuk reset password. Admin akan memastikan identitas Anda lalu mengirim password sementara.</p>' +
          (p.wa_admin ? '<a class="btn btn-out btn-block btn-lg" target="_blank" rel="noopener" href="' + waLink(p.wa_admin, 'Halo Admin Hajatan.ID, saya lupa password. Username: ' + (u || '___') + ', Nama acara: ___') + '">' + ik('msg') + 'Buka WhatsApp</a>' :
            '<div class="alert a-info">' + ik('info') + '<span>Nomor admin sedang dimuat. Coba lagi sebentar.</span></div>')
      });
    });
  }
});

/* ---------------- WAJIB GANTI PASSWORD (W-04) ---------------- */
Router.daftar('ganti-password', {
  akses: 'publik', shell: 'publik', judul: 'Buat Password Baru', kerangka: false,
  render: function (ctx) {
    if (!Sesi.aktif()) { setTimeout(function () { Router.ke('#/masuk'); }); return; }
    ctx.el.innerHTML = '<div class="auth-wrap" style="align-items:center"><div class="auth"><div class="card" style="text-align:center"><div class="lock-ic">' + ik('lock', 'ic-lg') + '</div><div class="orn"></div>' +
      '<h2>Buat Password Baru</h2><p class="muted" style="margin:8px 0 22px">Anda masuk dengan password sementara dari admin.</p>' +
      '<form id="f-gp" novalidate style="text-align:left"><div class="field"><label>Password Baru</label>' + UI.pw('baru', 'Minimal 6 karakter', 'new-password') + '</div>' +
      '<div class="field"><label>Ulangi Password Baru</label>' + UI.pw('baru2', 'Ketik ulang password baru', 'new-password') + '</div>' +
      '<button class="btn btn-pri btn-block btn-lg" type="submit">Simpan &amp; Lanjutkan</button></form>' +
      '<p style="margin-top:16px"><button class="link" type="button" id="gp-out" style="border:0;color:var(--ink-2)">Keluar</button></p></div></div></div>';
    var f = $('#f-gp', ctx.el);
    UI.pasangMata(f);
    $('#gp-out', ctx.el).onclick = function () { Sesi.hapus(); Router.ke('#/masuk'); };
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = UI.dataForm(f), fe = {};
      if (d.baru.length < 6) fe.baru = 'Password minimal 6 karakter.';
      else if (d.baru !== d.baru2) fe.baru2 = 'Password tidak sama.';
      if (Object.keys(fe).length) return UI.galat(f, { fields: fe });
      var btn = $('[type=submit]', f); UI.sibuk(btn, true, 'Menyimpan…');
      T('auth.changePw', { baru: d.baru }, { sesudah: Sesi.role === 'a' ? [['admin.dash', {}]] : [] }).then(function () {
        Sesi.perbaruiMe({ must_change: false });
        if (Sesi.role === 'a') prefetchAdmin();
        UI.toast('Password baru tersimpan.', 'ok');
        Router.ke(Router.rumah());
      }).catch(function (er) { UI.sibuk(btn, false); UI.galat(f, er); });
    });
  }
});

/* ---------------- PRIVASI & SYARAT ---------------- */
function halTeks(judul, isi) {
  return '<nav class="nav-pub"><div class="in-w"><a class="brand" href="#/" aria-label="Hajatan.ID — beranda">' + logoPenuh('nav-logo', 214) + '</a><div class="links"><a class="btn btn-sec btn-sm" href="javascript:history.back()">' + ik('arrowl', 'ic-sm') + 'Kembali</a></div></div></nav><div class="page-text"><h2>' + judul + '</h2>' + isi + '</div>';
}
Router.daftar('privasi', {
  akses: 'publik', shell: 'publik', judul: 'Kebijakan Privasi', kerangka: false,
  render: function (ctx) {
    ctx.el.innerHTML = halTeks('Kebijakan Privasi',
      '<p>Hajatan.ID menghormati privasi Anda dan para tamu. Kebijakan ini menjelaskan data apa yang kami simpan dan bagaimana kami menjaganya.</p>' +
      '<h3>Data yang disimpan</h3><ul><li>Data akun: username, password (disimpan dalam bentuk acak/hash, tidak bisa dibaca siapa pun), nomor WhatsApp.</li><li>Data acara untuk kop laporan: nama acara, tuan rumah, tanggal, dan alamat.</li><li>Data tamu: nama, alamat, dan jumlah amplop yang Anda catat.</li><li>Bukti transfer bila Anda mengajukan upgrade Pro.</li></ul>' +
      '<h3>Siapa yang dapat melihat data tamu</h3><p>Hanya pemegang akun acara (pemilik acara dan penerima tamu yang Anda beri akses login). <b>Pengelola Hajatan.ID tidak membuka, membaca, atau memakai data tamu dan nominal amplop Anda.</b> Panel admin dirancang tanpa akses ke data tersebut.</p>' +
      '<h3>Penyimpanan di perangkat</h3><p>Agar tetap berjalan tanpa sinyal, data tamu acara Anda disimpan sementara di perangkat yang dipakai mencatat. Data di perangkat dihapus saat Anda menekan Keluar.</p>' +
      '<h3>Penyimpanan &amp; cadangan</h3><p>Data disimpan di layanan Google (Google Sheets &amp; Google Drive) milik pengelola, dengan cadangan harian. Acara yang telah lewat lebih dari 6 bulan dipindahkan ke arsip dan tetap dapat diunduh pemilik akun Pro.</p>' +
      '<h3>Penghapusan</h3><p>Anda dapat meminta penghapusan akun beserta seluruh data tamu dengan menghubungi admin via WhatsApp.</p>');
  }
});
Router.daftar('syarat', {
  akses: 'publik', shell: 'publik', judul: 'Syarat Penggunaan', kerangka: false,
  render: function (ctx) {
    ctx.el.innerHTML = halTeks('Syarat Penggunaan',
      '<ul><li>Satu akun digunakan untuk satu acara. Login yang sama boleh dipakai di beberapa HP penerima tamu.</li><li>Paket Gratis berlaku sampai batas jumlah tamu yang tertera. Paket Pro dibayar sekali per acara melalui transfer bank dan aktif setelah diverifikasi admin.</li>' +
      '<li>Anda bertanggung jawab menjaga kerahasiaan password akun.</li><li>Dilarang menggunakan layanan untuk tujuan yang melanggar hukum.</li><li>Layanan disediakan apa adanya; pastikan perangkat tersinkron sebelum mencetak laporan akhir.</li></ul>');
  }
});
Router.daftar('404', {
  akses: 'publik', shell: 'publik', judul: 'Halaman tidak ditemukan', kerangka: false,
  render: function (ctx) { ctx.el.innerHTML = '<div class="auth-wrap" style="align-items:center"><div class="empty">' + ilustrasi('kosong') + '<h4>Halaman tidak ditemukan</h4><p style="margin:14px 0 20px">Tautan yang Anda buka tidak tersedia.</p><a class="btn btn-pri" href="' + (Sesi.aktif() ? Router.rumah() : '#/') + '">Kembali</a></div></div>'; }
});
