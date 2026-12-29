/* ============================================================================
   HAJATAN.ID — hal-tenant.js
   Catat Tamu · Daftar Tamu · Ringkasan · Akun · Upgrade Pro · Pratinjau Ekspor
   Semua data tamu dibaca dari perangkat (Toko) → tampil seketika, juga saat offline.
   ============================================================================ */
'use strict';

function infoPaket() {
  var me = Sesi.me || {}, n = Toko.jumlah(), batas = +me.batas || 300, pro = me.paket === 'PRO';
  return { pro: pro, n: n, batas: batas, penuh: !pro && n >= batas, hampir: !pro && n >= batas - 20, persen: Math.min(100, Math.round(n / batas * 100)) };
}
function ikStatus(r) {
  if (r.s === 'quota') return '<span title="Perlu upgrade">' + ik('lock', 'st-ic st-bad') + '</span>';
  if (r.s === 'pending') return '<span title="Menunggu sinyal">' + ik('hour', 'st-ic st-wait') + '</span>';
  return '<span title="Tersinkron">' + ik('cloud', 'st-ic st-ok') + '</span>';
}
function htmlKuota(i) {
  if (i.pro) return '';
  return '<div class="quota' + (i.hampir ? ' warn' : '') + '"><div class="qr"><b>Paket Gratis · ' + angka(i.n) + ' / ' + angka(i.batas) + ' tamu</b><span class="qp">' + i.persen + '%</span></div><div class="bar"><i style="width:' + i.persen + '%"></i></div>' +
    (i.hampir && !i.penuh ? '<p class="xs" style="margin-top:8px;color:var(--warn-ink)">Kuota hampir habis. <a href="#/upgrade" class="link" style="font-size:12px">Upgrade ke Pro</a></p>' : '') + '</div>';
}
function pesanWaPro() {
  var me = Sesi.me || {}, st = Data.intip('pay.status', {}), s = Sesi.set || {};
  var nom = (st && st.status === 'MENUNGGU' && st.nominal) || s.nominal_pro || s.biaya_pro;
  return 'Assalamualaikum Admin Hajatan.ID, saya sudah bayar upgrade Pro via ' + (HST.metodeBayar === 'QRIS' ? 'QRIS' : 'transfer bank') + '. Username: ' + me.username + ', Acara: ' + me.nama_acara + ', Nominal: ' + rp(nom) + ', Nama pengirim: ' + (HST.namaPengirim || '___');
}

/* ---------------- CATAT TAMU (W-05) ---------------- */
Router.daftar('catat', {
  akses: 't', shell: 'tenant', judul: 'Catat Tamu', kerangka: false,
  render: function (ctx) {
    ctx.el.innerHTML = '<div id="c-quota"></div><div class="card catat" id="c-form" style="margin-bottom:14px"></div>' +
      '<div class="card"><div class="card-h" style="padding:14px 18px"><h4 style="font:600 15px var(--sans)">5 Tamu Terakhir</h4><a href="#/tamu" class="small" style="font-weight:600">Lihat semua</a></div><div class="recent" id="c-recent" style="padding:0 18px"></div></div>';
    this.gambarForm(ctx); this.perbarui(ctx, true);
    var self = this;
    ctx.nanti(function () { var n = $('[name=nama]', ctx.el); if (n && matchMedia('(pointer:fine)').matches) n.focus(); });
    ctx.on('submit', '#f-catat', function (e) { e.preventDefault(); self.simpan(ctx); });
  },
  gambarForm: function (ctx) {
    var i = infoPaket(), box = $('#c-form', ctx.el);
    box.dataset.kunci = i.penuh ? '1' : '';
    if (i.penuh) {
      box.innerHTML = '<div class="card-p"><div class="field"><input class="in in-big" disabled placeholder="Nama Tamu"></div><button class="btn btn-simpan" disabled style="background:#A7B8AE;color:#fff">SIMPAN</button>' +
        '<div class="lockbox" style="margin-top:16px"><div class="lock-ic" style="width:52px;height:52px">' + ik('lock') + '</div><h4 style="font:600 17px var(--serif);margin-bottom:4px">Kuota Paket Gratis Penuh</h4><p class="muted small" style="margin-bottom:14px">Upgrade untuk mencatat tamu tanpa batas &amp; ekspor laporan.</p><a class="btn btn-gold btn-block" href="#/upgrade">Upgrade ke Pro</a></div></div>';
      return;
    }
    box.innerHTML = '<form id="f-catat" class="card-p" novalidate autocomplete="off">' +
      '<div class="field"><label for="c-nama">Nama Tamu</label><input class="in in-big" id="c-nama" name="nama" maxlength="120" autocapitalize="words" enterkeyhint="next" placeholder="Contoh: Bpk. Budi Santoso"></div>' +
      '<div class="field" style="position:relative"><label for="c-alamat">Alamat</label><input class="in in-big" id="c-alamat" name="alamat" maxlength="200" autocapitalize="words" enterkeyhint="next" placeholder="Contoh: Jl. Melati No. 4, Sukamaju"><div id="c-sugg"></div></div>' +
      '<div class="field"><label for="c-amp">Amplop (Rp)</label><div class="grp amp-grp"><span class="add">Rp</span><input class="in amp" id="c-amp" name="amplop" inputmode="numeric" enterkeyhint="done" placeholder="0"></div></div>' +
      '<div id="c-dobel"></div><button class="btn btn-pri btn-simpan" type="submit">' + ik('check') + 'SIMPAN</button></form>';
    var f = $('#f-catat', box), nama = $('[name=nama]', f), alamat = $('[name=alamat]', f), amp = $('[name=amplop]', f), sugg = $('#c-sugg', f);
    UI.rupiahInput(amp);
    var resetDobel = function () { if (f.dataset.konfirm) { f.dataset.konfirm = ''; $('#c-dobel', f).innerHTML = ''; $('[type=submit]', f).innerHTML = ik('check') + 'SIMPAN'; } };
    nama.addEventListener('input', resetDobel);
    nama.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); alamat.focus(); } });
    alamat.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sugg.innerHTML = ''; amp.focus(); }
      if (e.key === 'ArrowDown') { var b = $('button', sugg); if (b) { e.preventDefault(); b.focus(); } }
    });
    alamat.addEventListener('input', function () {
      resetDobel();
      var s = Toko.saranAlamat(alamat.value, 3);
      sugg.innerHTML = s.length ? '<div class="sugg">' + s.map(function (a) { return '<button type="button" data-a="' + esc(a) + '"><span>' + esc(a) + '</span><b>Pilih</b></button>'; }).join('') + '</div>' : '';
    });
    var tBlur = null;
    alamat.addEventListener('focus', function () { clearTimeout(tBlur); });
    alamat.addEventListener('blur', function () { clearTimeout(tBlur); tBlur = setTimeout(function () { var a = document.activeElement; if (a !== alamat && !sugg.contains(a)) sugg.innerHTML = ''; }, 160); });
    sugg.addEventListener('pointerdown', function (e) { if (e.target.closest('button')) e.preventDefault(); });
    sugg.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; alamat.value = b.dataset.a; sugg.innerHTML = ''; resetDobel(); amp.focus(); });
    sugg.addEventListener('keydown', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (e.key === 'ArrowDown' && b.nextElementSibling) { e.preventDefault(); b.nextElementSibling.focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (b.previousElementSibling || alamat).focus(); }
    });
  },
  simpan: function (ctx) {
    var f = $('#f-catat', ctx.el); if (!f) return;
    var d = UI.dataForm(f), fe = {};
    d.nama = d.nama.trim(); d.alamat = d.alamat.trim();
    if (!d.nama) fe.nama = 'Nama tamu wajib diisi.';
    if (!d.alamat) fe.alamat = 'Alamat wajib diisi.';
    if (Object.keys(fe).length) return UI.galat(f, { fields: fe });
    UI.galat(f, null);
    if (infoPaket().penuh) { this.gambarForm(ctx); return; }
    if (!f.dataset.konfirm && Toko.mungkinDobel(d.nama, d.alamat)) {
      f.dataset.konfirm = '1';
      $('#c-dobel', f).innerHTML = '<div class="alert a-warn" style="margin-bottom:14px">' + ik('alert') + '<span>Tamu dengan nama &amp; alamat ini baru saja dicatat. Tetap simpan?</span></div>';
      $('[type=submit]', f).innerHTML = ik('check') + 'TETAP SIMPAN';
      return;
    }
    Toko.tambah({ nama: d.nama, alamat: d.alamat, amplop: hanyaAngka(d.amplop) });
    f.reset(); f.dataset.konfirm = ''; $('#c-dobel', f).innerHTML = ''; $('#c-sugg', f).innerHTML = '';
    $('[type=submit]', f).innerHTML = ik('check') + 'SIMPAN';
    $('[name=nama]', f).focus();
    if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { }
    UI.toast('Tersimpan', 'ok', 'baru saja');
  },
  perbarui: function (ctx) {
    var i = infoPaket(), q = $('#c-quota', ctx.el); if (!q) return;
    q.innerHTML = htmlKuota(i);
    var box = $('#c-form', ctx.el);
    if (!!box.dataset.kunci !== i.penuh) this.gambarForm(ctx);
    var r = Toko.semua().slice(0, 5);
    $('#c-recent', ctx.el).innerHTML = r.length ? r.map(function (x) {
      return '<div class="row"><div style="min-width:0"><div class="nm">' + esc(x.nama) + '</div><div class="ad">' + esc(x.alamat) + '</div></div><span class="am">' + rp(x.amplop) + '</span>' + ikStatus(x) + '</div>';
    }).join('') : '<div class="empty" style="padding:26px 10px">' + ilustrasi('buku') + '<p>Belum ada tamu tercatat. Tamu pertama akan muncul di sini.</p></div>';
  }
});

/* ---------------- DAFTAR TAMU (W-06) ---------------- */
var URUT = {
  baru: { t: 'Terbaru', f: function (a, b) { return b.c - a.c; } },
  lama: { t: 'Terlama', f: function (a, b) { return a.c - b.c; } },
  nama: { t: 'Nama A–Z', f: function (a, b) { return String(a.nama).localeCompare(String(b.nama), 'id'); } },
  amplop: { t: 'Amplop terbesar', f: function (a, b) { return (b.amplop || 0) - (a.amplop || 0); } }
};
function saringTamu(q, urut) {
  var n = normal(q), a = Toko.semua();
  if (n) a = a.filter(function (r) { return normal(r.nama).indexOf(n) >= 0 || normal(r.alamat).indexOf(n) >= 0; });
  if (urut && urut !== 'baru') a = a.slice().sort(URUT[urut].f);
  return a;
}
Router.daftar('tamu', {
  akses: 't', shell: 'tenant', judul: 'Daftar Tamu', lebar: true, kerangka: false,
  render: function (ctx) {
    var st = HST.tamu = HST.tamu || { q: '', urut: 'baru', n: 50 };
    st.n = 50;
    var pro = infoPaket().pro;
    var tExp = '<button class="btn btn-pri" data-ekspor>' + ik(pro ? 'download' : 'lock', 'ic-sm') + (pro ? 'Ekspor' : 'Ekspor (Pro)') + (pro ? '' : ' <span class="chip c-pro-fill" style="height:20px">PRO</span>') + '</button>';
    ctx.el.innerHTML = '<div class="page-h"><h2>Daftar Tamu</h2><span class="chip c-mut mono" id="t-n"></span></div>' +
      '<div class="toolbar"><div class="search">' + ik('search') + '<input class="in" id="t-q" type="search" placeholder="Cari nama atau alamat…" value="' + esc(st.q) + '" autocomplete="off"></div>' +
      '<select class="sel sort-sel" id="t-urut" aria-label="Urutkan">' + Object.keys(URUT).map(function (k) { return '<option value="' + k + '"' + (st.urut === k ? ' selected' : '') + '>' + URUT[k].t + '</option>'; }).join('') + '</select>' +
      tExp.replace('class="btn', 'class="tb-export btn') + '</div>' +
      '<div class="meta-row"><span id="t-info"></span><span class="mono" id="t-sync"></span></div>' +
      '<div class="glist" id="t-list"></div><div id="t-more" style="text-align:center;margin-top:16px"></div>' +
      '<div class="fab-wrap">' + tExp + '</div>';
    var self = this, qIn = $('#t-q', ctx.el);
    qIn.addEventListener('input', function () { st.q = qIn.value; st.n = 50; self.perbarui(ctx); });
    $('#t-urut', ctx.el).addEventListener('change', function (e) { st.urut = e.target.value; st.n = 50; self.perbarui(ctx); });
    ctx.on('click', '[data-more]', function () { st.n += 50; self.perbarui(ctx); });
    ctx.on('click', '[data-ed]', function (e, b) { modalEditTamu(b.dataset.ed); });
    ctx.on('click', '[data-del]', function (e, b) { modalHapusTamu(b.dataset.del); });
    ctx.on('click', '[data-ekspor]', function () { modalEkspor(st.q); });
    this.perbarui(ctx);
  },
  perbarui: function (ctx) {
    var st = HST.tamu, list = $('#t-list', ctx.el); if (!list) return;
    var a = saringTamu(st.q, st.urut), tampil = a.slice(0, st.n), total = Toko.jumlah();
    $('#t-n', ctx.el).textContent = angka(total) + ' tamu';
    $('#t-info', ctx.el).textContent = st.q ? angka(a.length) + ' hasil untuk "' + st.q + '"' : angka(total) + ' tamu · ' + URUT[st.urut].t;
    var ak = Toko.meta.sinkronAkhir;
    $('#t-sync', ctx.el).textContent = ak ? 'Sinkron ' + jam(ak) : '';
    if (!a.length) {
      list.innerHTML = '<div class="empty" style="grid-column:1/-1">' + ilustrasi('buku') + (st.q ? '<h4>Tidak ditemukan</h4><p>Tidak ada tamu yang cocok dengan "' + esc(st.q) + '".</p>' : '<h4>Belum ada tamu tercatat</h4><p style="margin-bottom:16px">Mulai catat tamu pertama Anda.</p><a class="btn btn-pri" href="#/catat">' + ik('pen', 'ic-sm') + 'Catat Tamu Pertama</a>') + '</div>';
      $('#t-more', ctx.el).innerHTML = ''; return;
    }
    list.innerHTML = '<div class="ghead"><span>No</span><span>Nama</span><span>Alamat</span><span class="r">Amplop</span><span>Waktu</span><span class="r">Aksi</span></div>' +
      tampil.map(function (r, i) {
        var chip = r.s === 'quota' ? '<span class="chip c-bad">' + ik('lock', 'ic-sm') + 'Perlu upgrade</span>' : r.s === 'pending' ? '<span class="chip c-warn">' + ik('hour', 'ic-sm') + 'Menunggu sinyal</span>' : '';
        return '<div class="gi"><span class="gno mono">' + (i + 1) + '</span><span class="gn">' + esc(r.nama) + '</span><span class="ga">' + esc(r.alamat) + '</span>' +
          '<span class="gm">' + rp(r.amplop) + '</span><span class="gt">' + waktuTamu(r.c) + '</span>' +
          '<span class="gf">' + chip + '<span class="acts"><button class="btn-ic" data-ed="' + r.id + '" aria-label="Edit ' + esc(r.nama) + '">' + ik('pencil', 'ic-sm') + '</button><button class="btn-ic bad" data-del="' + r.id + '" aria-label="Hapus ' + esc(r.nama) + '">' + ik('trash', 'ic-sm') + '</button></span></span></div>';
      }).join('');
    $('#t-more', ctx.el).innerHTML = a.length > tampil.length ? '<button class="btn btn-sec" data-more>Muat lebih banyak ' + ik('chevd', 'ic-sm') + '<span class="muted small">(' + angka(a.length - tampil.length) + ' lagi)</span></button>' : '';
  }
});

function modalEditTamu(id) {
  var r = Toko.ambil(id); if (!r) return;
  UI.modal({
    judul: 'Edit Tamu', sheet: true,
    isi: '<form id="f-ed" novalidate><div class="field"><label>Nama Tamu</label><input class="in" name="nama" maxlength="120" value="' + esc(r.nama) + '"></div>' +
      '<div class="field"><label>Alamat</label><input class="in" name="alamat" maxlength="200" value="' + esc(r.alamat) + '"></div>' +
      '<div class="field" style="margin-bottom:0"><label>Amplop (Rp)</label><div class="grp"><span class="add">Rp</span><input class="in mono" name="amplop" inputmode="numeric" value="' + (r.amplop ? angka(r.amplop) : '') + '"></div></div></form>',
    buka: function (el, tutup) {
      var f = $('#f-ed', el); UI.rupiahInput($('[name=amplop]', f));
      f.addEventListener('submit', function (e) { e.preventDefault(); $('.mdl-f .btn-pri', el).click(); });
    },
    tombol: [{ teks: 'Batal' }, {
      teks: 'Simpan', kelas: 'btn-pri', aksi: function (tutup, el) {
        var f = $('#f-ed', el), d = UI.dataForm(f), fe = {};
        if (!d.nama.trim()) fe.nama = 'Nama wajib diisi.'; if (!d.alamat.trim()) fe.alamat = 'Alamat wajib diisi.';
        if (Object.keys(fe).length) { UI.galat(f, { fields: fe }); return false; }
        Toko.ubah(id, { nama: d.nama.trim(), alamat: d.alamat.trim(), amplop: hanyaAngka(d.amplop) });
        UI.toast('Perubahan tersimpan', 'ok');
      }
    }]
  });
}
function modalHapusTamu(id) {
  var r = Toko.ambil(id); if (!r) return;
  UI.konfirmasi({ judul: 'Hapus tamu ' + esc(r.nama) + '?', isi: 'Data tamu dan catatan amplop ini akan dihapus dari semua perangkat.', ya: 'Hapus', kelasYa: 'btn-bad', ikon: { n: 'trash', warna: '#B42318', latar: '#FDECEA' } })
    .then(function (y) { if (y) { Toko.hapus(id); UI.toast('Tamu dihapus', 'ok'); } });
}
function modalEkspor(q) {
  if (!infoPaket().pro) {
    return UI.modal({
      sheet: true, kelas: 'center', judul: 'Ekspor berkop khusus Pro', ikon: { n: 'lock', warna: '#8A6D14', latar: '#F7EFD6' },
      isi: '<p class="muted" style="margin-bottom:18px">Aktifkan paket Pro untuk mengunduh laporan tamu lengkap dalam format Excel &amp; PDF berkop resmi.</p><a class="btn btn-gold btn-block btn-lg" href="#/upgrade" data-x>Upgrade ke Pro</a><button class="btn btn-ghost btn-block" data-x style="margin-top:8px">Nanti saja</button>'
    });
  }
  var peringatan = (navigator.onLine === false || Toko.antre() > 0) ? '<div class="alert a-warn" style="margin:14px 0 4px">' + ik('wifioff') + '<span>' + (navigator.onLine === false ? 'Anda sedang offline. ' : 'Ada ' + Toko.antre() + ' data belum tersinkron. ') + 'Data terbaru dari HP lain mungkin belum masuk.</span></div>' : '';
  UI.modal({
    sheet: true, judul: 'Ekspor Daftar Tamu',
    isi: '<label class="radio-card"><input type="radio" name="m" value="semua" checked> Semua data <span class="muted small" style="margin-left:auto">' + angka(Toko.jumlah()) + ' tamu</span></label>' +
      '<label class="radio-card" style="' + (q ? '' : 'opacity:.5') + '"><input type="radio" name="m" value="cari"' + (q ? '' : ' disabled') + '> Hasil pencarian saat ini <span class="muted small" style="margin-left:auto">' + (q ? angka(saringTamu(q).length) + ' tamu' : 'tidak ada') + '</span></label>' + peringatan +
      '<button class="btn btn-pri btn-block btn-lg" data-f="xlsx" style="margin-top:14px">' + ik('sheet') + 'Unduh Excel (XLSX)</button>' +
      '<button class="btn btn-sec btn-block btn-lg" data-f="pdf" style="margin-top:10px">' + ik('file') + 'Unduh PDF</button>' +
      '<p style="text-align:center;margin-top:14px"><a href="#/ekspor" class="link" data-f="pratinjau">Pratinjau &amp; Cetak</a></p>',
    buka: function (el, tutup) {
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-f]'); if (!b) return;
        e.preventDefault();
        var m = ($('input[name=m]:checked', el) || {}).value || 'semua';
        if (b.dataset.f === 'pratinjau') { tutup(); return Router.ke('#/ekspor?m=' + m + (m === 'cari' ? '&q=' + encodeURIComponent(q) : '')); }
        jalankanEkspor(b.dataset.f, m === 'cari' ? q : '', b).then(function (ok) { if (ok) tutup(); });
      });
    }
  });
}
function dataEkspor(q) { return saringTamu(q || '').slice().sort(function (a, b) { return a.c - b.c; }); }
function jalankanEkspor(fmt, q, btn) {
  UI.sibuk(btn, true, 'Menyiapkan…');
  return muatSkrip('js/ekspor.js?v=' + (CFG.VERSI || '1')).then(function () {
    var rows = dataEkspor(q);
    if (!rows.length) { UI.toast('Tidak ada data untuk diekspor.', 'warn'); return false; }
    if (fmt === 'xlsx') Ekspor.xlsx(rows, Sesi.me); else Ekspor.pdf(rows, Sesi.me);
    UI.toast('File ' + (fmt === 'xlsx' ? 'Excel' : 'PDF') + ' diunduh (' + angka(rows.length) + ' tamu)', 'ok');
    return true;
  }).catch(function (e) { UI.toast(e.message || 'Gagal membuat file.', 'err'); return false; })
    .then(function (r) { UI.sibuk(btn, false); return r; });
}

/* ---------------- RINGKASAN (W-07) ---------------- */
Router.daftar('ringkasan', {
  akses: 't', shell: 'tenant', judul: 'Ringkasan', kerangka: false,
  render: function (ctx) {
    var self = this; ctx.lihat = false;
    ctx.el.innerHTML = '<div class="card stat"><div class="sl">Jumlah Tamu</div><div class="sic">' + ik('users', 'ic-lg') + '</div><div class="sv" id="r-n"></div></div>' +
      '<div class="card stat dark"><div class="orn-c"></div><div class="sl">Total Amplop</div><button class="eye" id="r-eye" aria-label="Tampilkan total"></button><div class="sv" id="r-t"></div><div class="cap" id="r-cap"></div></div>' +
      '<div id="r-paket"></div><div class="sync-info" id="r-sync"></div>';
    var tHide;
    $('#r-eye', ctx.el).addEventListener('click', function () {
      ctx.lihat = !ctx.lihat; clearTimeout(tHide);
      if (ctx.lihat) tHide = setTimeout(function () { ctx.lihat = false; self.perbarui(ctx); }, 30000);
      self.perbarui(ctx);
    });
    ctx.bersih.push(function () { clearTimeout(tHide); });
    ctx.on('click', '[data-sync]', function () { Sinkron.jalankan(true).then(function () { UI.toast('Data tersinkron', 'ok'); self.perbarui(ctx); }); });
    this.perbarui(ctx);
  },
  perbarui: function (ctx) {
    var n = $('#r-n', ctx.el); if (!n) return;
    var i = infoPaket();
    n.textContent = angka(i.n);
    $('#r-t', ctx.el).innerHTML = ctx.lihat ? rp(Toko.total()) : 'Rp &nbsp;••••••';
    $('#r-eye', ctx.el).innerHTML = ik(ctx.lihat ? 'eye' : 'eyeoff');
    $('#r-eye', ctx.el).setAttribute('aria-label', ctx.lihat ? 'Sembunyikan total' : 'Tampilkan total');
    $('#r-cap', ctx.el).textContent = ctx.lihat ? 'Disembunyikan otomatis setelah 30 detik' : 'Tekan ikon mata untuk menampilkan';
    $('#r-paket', ctx.el).innerHTML = i.pro ? '<div class="card card-p" style="display:flex;align-items:center;gap:12px"><span class="chip c-pro">' + ik('award', 'ic-sm') + 'PRO</span><span>Paket Pro aktif · tamu tanpa batas</span></div>' :
      '<div class="card card-p"><div style="display:flex;justify-content:space-between;margin-bottom:10px"><b style="font-weight:500">Paket Gratis · ' + angka(i.n) + ' / ' + angka(i.batas) + ' tamu</b><span class="mono" style="color:var(--em)">' + i.persen + '%</span></div><div class="bar" style="margin-bottom:16px"><i style="width:' + i.persen + '%"></i></div><a class="btn btn-gold btn-block btn-lg" href="#/upgrade">Upgrade ke Pro</a></div>';
    var ak = Toko.meta.sinkronAkhir, ant = Toko.antre();
    $('#r-sync', ctx.el).innerHTML = '<button class="btn btn-ghost btn-sm" data-sync>' + ik('refresh', 'ic-sm') + (ak ? 'Sinkron terakhir: ' + jam(ak) : 'Belum tersinkron') + (ant ? ' · ' + ant + ' menunggu' : '') + '</button>';
  }
});

/* ---------------- AKUN (W-08) ---------------- */
Router.daftar('akun', {
  akses: 't', shell: 'tenant', judul: 'Akun', kerangka: false,
  render: function (ctx) {
    var me = Sesi.me || {}, pro = me.paket === 'PRO', wa = Sesi.set && Sesi.set.wa_admin;
    ctx.el.innerHTML = '<div class="card prof"><div class="ava">' + esc(inisial(me.username)) + '</div><div style="min-width:0;flex:1"><div class="mono" style="font-weight:600;font-size:15px">' + esc(me.username) + '</div><div class="muted small">Tuan Rumah &amp; Penerima Tamu</div></div>' +
      (pro ? '<span class="chip c-pro">' + ik('award', 'ic-sm') + 'PRO</span>' : '<span class="chip c-mut">GRATIS</span>') + '</div>' +
      '<div class="card" style="margin-bottom:14px"><div class="card-h"><h3>Data Acara (Kop Laporan)</h3><button class="btn btn-sec btn-sm" data-ubah>Ubah</button></div><div style="padding:4px 20px 6px"><dl class="kv">' +
      '<dt>Nama Acara</dt><dd>' + esc(me.nama_acara) + '</dd><dt>Jenis</dt><dd>' + esc(me.jenis_acara) + '</dd><dt>Tuan Rumah</dt><dd>' + esc(me.nama_tuan_rumah) + '</dd>' +
      '<dt>Tanggal</dt><dd class="mono">' + esc(tglPendek(me.tanggal_acara)) + '</dd><dt>Alamat</dt><dd>' + esc(me.alamat_acara) + '</dd></dl></div></div>' +
      '<div class="card menu-l" style="margin-bottom:14px">' +
      (pro ? '<div style="display:flex;align-items:center;gap:12px;padding:16px 18px;border-bottom:1px solid var(--line)">' + ik('award') + '<span>Paket PRO aktif</span><span class="chip c-ok" style="margin-left:auto">Aktif</span></div>' : '<a href="#/upgrade">' + ik('star') + '<span>Upgrade ke Pro</span>' + ik('chevr', 'chev') + '</a>') +
      '<button data-sync>' + ik('refresh') + '<span>Sinkronkan sekarang</span><span class="muted xs chev mono" style="margin-left:auto">' + (Toko.meta.sinkronAkhir ? jam(Toko.meta.sinkronAkhir) : '') + '</span></button>' +
      '<button data-pw>' + ik('lockrot') + '<span>Ganti Password</span>' + ik('chevr', 'chev') + '</button>' +
      (wa ? '<a target="_blank" rel="noopener" href="' + waLink(wa, 'Halo Admin Hajatan.ID, saya ' + me.username + ' (' + me.nama_acara + ') ingin bertanya.') + '">' + ik('msg') + '<span>Hubungi Admin (WhatsApp)</span>' + ik('chevr', 'chev') + '</a>' : '') +
      '<a href="#/privasi">' + ik('shieldc') + '<span>Kebijakan Privasi</span>' + ik('chevr', 'chev') + '</a></div>' +
      '<button class="btn btn-bad-out btn-block btn-lg" data-keluar>' + ik('logout') + 'Keluar</button>' +
      '<p class="xs muted" style="text-align:center;margin-top:18px">Hajatan.ID v' + esc(CFG.VERSI || '1.0.0') + '</p>';
    ctx.on('click', '[data-ubah]', function () { modalUbahAcara(); });
    ctx.on('click', '[data-pw]', function () { modalGantiPw(); });
    ctx.on('click', '[data-sync]', function () { Sinkron.jalankan(true).then(function () { UI.toast(Toko.antre() ? 'Masih ada data menunggu sinyal' : 'Data tersinkron', Toko.antre() ? 'warn' : 'ok'); Router.segarkanDiam(); }); });
    ctx.on('click', '[data-keluar]', function () { keluarTenant(); });
  }
});
function modalUbahAcara() {
  UI.modal({
    judul: 'Ubah Data Acara', sheet: true, isi: '<form id="f-acara" novalidate>' + formAcara(Sesi.me || {}) + '</form>',
    tombol: [{ teks: 'Batal' }, {
      teks: 'Simpan', kelas: 'btn-pri', aksi: function (tutup, el, btn) {
        var f = $('#f-acara', el), d = UI.dataForm(f), fe = {};
        validasiAcaraKlien(d, fe);
        if (Object.keys(fe).length) { UI.galat(f, { fields: fe }); return false; }
        UI.sibuk(btn, true);
        return T('event.update', d).then(function (me) {
          Sesi.perbaruiMe(me); Shell.segarkan(); tutup(); UI.toast('Data acara diperbarui', 'ok'); Router.segarkanDiam();
        }).catch(function (er) { UI.sibuk(btn, false); UI.galat(f, er.code === 'JARINGAN' ? { message: 'Perlu koneksi internet untuk mengubah data acara.' } : er); });
      }
    }]
  });
}
function modalGantiPw() {
  UI.modal({
    judul: 'Ganti Password', sheet: true,
    isi: '<form id="f-pw" novalidate><div class="field"><label>Password Lama</label>' + UI.pw('lama', 'Password saat ini') + '</div><div class="field"><label>Password Baru</label>' + UI.pw('baru', 'Minimal 6 karakter', 'new-password') + '</div><div class="field" style="margin-bottom:0"><label>Ulangi Password Baru</label>' + UI.pw('baru2', 'Ketik ulang password baru', 'new-password') + '</div></form>',
    buka: function (el) { UI.pasangMata(el); },
    tombol: [{ teks: 'Batal' }, {
      teks: 'Simpan', kelas: 'btn-pri', aksi: function (tutup, el, btn) {
        var f = $('#f-pw', el), d = UI.dataForm(f), fe = {};
        if (!d.lama) fe.lama = 'Password lama wajib diisi.';
        if (d.baru.length < 6) fe.baru = 'Password minimal 6 karakter.'; else if (d.baru !== d.baru2) fe.baru2 = 'Password tidak sama.';
        if (Object.keys(fe).length) { UI.galat(f, { fields: fe }); return false; }
        UI.sibuk(btn, true);
        return T('auth.changePw', { lama: d.lama, baru: d.baru }).then(function () { tutup(); UI.toast('Password berhasil diganti', 'ok'); })
          .catch(function (er) { UI.sibuk(btn, false); UI.galat(f, er); });
      }
    }]
  });
}
function keluarTenant() {
  var n = Toko.antre() + Toko.kuota();
  var lanjut = function () { Sesi.hapus(); UI.toast('Anda telah keluar', 'ok'); Router.ke('#/masuk'); };
  if (!n) return UI.konfirmasi({ judul: 'Keluar dari akun?', isi: 'Data tamu di perangkat ini akan dihapus. Data yang sudah tersinkron tetap aman di server.', ya: 'Keluar', ikon: { n: 'logout', warna: '#1F4D3A', latar: '#E6EFEA' } }).then(function (y) { if (y) lanjut(); });
  UI.modal({
    kelas: 'center', judul: 'Peringatan Sinkronisasi', ikon: { n: 'alert', warna: '#8A5A12', latar: '#FDF3DC' }, tutupX: false,
    isi: '<p class="muted">Masih ada <b>' + n + ' data</b> belum tersinkron. Sambungkan internet dulu agar data tidak hilang.</p>',
    tombol: [{ teks: 'Tetap Keluar', kelas: 'btn-bad-out', aksi: lanjut }, { teks: 'Batal', kelas: 'btn-pri' }]
  });
}

/* ---------------- UPGRADE PRO (W-09) ---------------- */
Router.daftar('upgrade', {
  akses: 't', shell: 'tenant', judul: 'Upgrade ke Pro', kerangka: 'kartu',
  muat: function () { return [['pay.status', {}]]; },
  render: function (ctx) {
    var self = this, s = Sesi.set || {};
    var mesin = s.qris_statis ? muatSkrip('js/qris.js?v=' + (CFG.VERSI || '1')).catch(function () { return null; }) : Promise.resolve();
    var status = Q('pay.status', {}).catch(function () { return Data.intip('pay.status', {}) || null; });
    return Promise.all([status, mesin]).then(function (h) { if (!ctx.basi()) self.gambar(ctx, h[0]); });
  },
  gambar: function (ctx, st) {
    var me = Sesi.me || {}, s = Sesi.set || {}, pro = me.paket === 'PRO';
    var menunggu = st && st.status === 'MENUNGGU', ditolak = st && st.status === 'DITOLAK';
    var nominal = +s.nominal_pro || +s.biaya_pro || 0, kode = +s.kode || 0;
    // QRIS Dinamis: nominal terkunci, dibuat di perangkat dari QRIS Statis resmi milik admin
    var qris = null, infoQ = null;
    if (s.qris_statis && window.QRIS) { try { infoQ = QRIS.info(s.qris_statis); qris = infoQ.ok ? QRIS.keDinamis(s.qris_statis, nominal) : null; } catch (e) { qris = null; } }
    var metode = HST.metodeBayar = qris ? (HST.metodeBayar || 'QRIS') : 'Transfer';
    var h = '<div style="display:flex;align-items:center;gap:10px;margin-bottom:16px"><a class="btn-ic" href="#/akun" aria-label="Kembali">' + ik('arrowl') + '</a><h2 style="font-size:24px">Upgrade ke Pro</h2></div>';
    if (pro) {
      ctx.el.innerHTML = h + '<div class="status-b a-ok" style="border:1px solid #BFE3CF">' + ik('checkc', 'ic-lg') + '<div><h4>Akun Anda sudah PRO</h4><p>Tamu tanpa batas &amp; ekspor Excel/PDF berkop sudah aktif.</p></div></div><a class="btn btn-pri btn-block btn-lg" href="#/tamu">' + ik('download') + 'Ke Daftar Tamu &amp; Ekspor</a>';
      return;
    }
    var statusH = '';
    if (menunggu) statusH = '<div class="status-b" style="background:#FFE9A6;border:1px solid #F2C94C">' + ik('hour', 'ic-lg') + '<div><h4>Menunggu Verifikasi</h4><p>Admin sedang mencocokkan pembayaran Anda (' + rp(st.nominal) + ', ' + tglJam(st.created_at) + ') dengan mutasi rekening.</p></div></div>';
    if (ditolak) statusH = '<div class="status-b" style="background:#FFD9D5;border:1px solid #F3B1AA;color:#8F1B12">' + ik('alertc', 'ic-lg') + '<div><h4>Ditolak: ' + esc(st.catatan || '-') + '</h4><p>Silakan unggah ulang bukti pembayaran yang benar di bawah ini.</p></div></div>';
    var catKode = kode ? '<p class="xs muted" style="margin-top:8px">' + ik('info', 'ic-sm') + ' Termasuk kode unik <b class="mono">Rp ' + angka(kode) + '</b> agar pembayaran Anda mudah dicocokkan admin. Bayar <b>persis</b> sesuai nominal.</p>' : '';
    var tab = qris ? '<div class="seg" style="display:flex;margin-bottom:14px"><button type="button" data-metode="QRIS" class="' + (metode === 'QRIS' ? 'on' : '') + '" style="flex:1">' + ik('grid', 'ic-sm') + ' QRIS</button><button type="button" data-metode="Transfer" class="' + (metode === 'Transfer' ? 'on' : '') + '" style="flex:1">' + ik('bank', 'ic-sm') + ' Transfer Bank</button></div>' : '';
    var kartuQris = qris ? '<div class="card qris-card" style="' + (metode === 'QRIS' ? '' : 'display:none') + '">' +
      '<div class="qh"><span class="qlogo">QRIS</span><span class="small muted">Bisa dibayar dengan semua m-banking &amp; e-wallet</span></div>' +
      '<div class="qbox" id="qr-box" role="img" aria-label="Kode QRIS pembayaran ' + rp(nominal) + '"></div>' +
      '<div class="qm">' + esc(infoQ.nama) + (infoQ.kota ? ' · ' + esc(infoQ.kota) : '') + '</div>' +
      '<div class="qn mono">' + rp(nominal) + '</div><p class="xs muted">Nominal sudah terkunci — tinggal scan &amp; bayar.</p>' + catKode +
      '<button type="button" class="btn btn-sec btn-block" data-unduh-qr style="margin-top:14px">' + ik('download', 'ic-sm') + 'Unduh QRIS (PNG)</button>' +
      '<p class="xs muted" style="margin-top:8px;text-align:center">Bayar dari HP ini? Unduh gambar, lalu pilih <b>Scan dari Galeri / Upload QR</b> di aplikasi bank atau e-wallet Anda.</p></div>' : '';
    var kartuBank = '<div class="bank" id="kartu-bank" style="' + (metode === 'Transfer' ? '' : 'display:none') + '"><div class="bh">' + ik('bank') + esc(s.nama_bank) + '<span class="small" style="margin-left:auto;font:400 13px var(--sans);color:#CFE0D6">a.n. ' + esc(s.atas_nama) + '</span></div>' +
      '<div class="br"><div><div class="bl">Nomor Rekening</div><div class="bv">' + esc(s.no_rekening) + '</div></div><button class="btn-copy" data-salin="' + esc(String(s.no_rekening).replace(/\D/g, '')) + '">' + ik('copy', 'ic-sm') + 'Salin</button></div>' +
      '<div class="br"><div><div class="bl">Nominal Transfer (persis)</div><div class="bv">' + rp(nominal) + '</div></div><button class="btn-copy" data-salin="' + nominal + '">' + ik('copy', 'ic-sm') + 'Salin</button></div>' +
      (kode ? '<p class="xs" style="color:#CFE0D6;position:relative;z-index:1">Termasuk kode unik Rp ' + angka(kode) + ' untuk memudahkan pencocokan.</p>' : '') + '</div>';
    var lblBank = metode === 'QRIS' ? 'Dibayar dari aplikasi (opsional)' : 'Bank Pengirim';
    var phBank = metode === 'QRIS' ? 'Contoh: DANA / GoPay / BCA mobile' : 'Contoh: BCA / Mandiri / BRI';
    ctx.el.innerHTML = h + statusH +
      '<div class="card pro-card"><div style="display:flex;justify-content:space-between;align-items:center"><span class="chip c-pro">' + ik('award', 'ic-sm') + 'PRO</span><span class="small muted">Sekali bayar / acara</span></div><div class="pp" style="margin:10px 0 12px">' + rp(s.biaya_pro) + '</div><hr class="hairline" style="margin:0 0 12px">' +
      '<div style="display:flex;flex-direction:column;gap:8px;font-size:15px"><span style="display:flex;gap:10px;align-items:center"><span class="chip c-ok" style="width:24px;padding:0;justify-content:center">' + ik('check', 'ic-sm') + '</span>Tamu tanpa batas</span><span style="display:flex;gap:10px;align-items:center"><span class="chip c-ok" style="width:24px;padding:0;justify-content:center">' + ik('check', 'ic-sm') + '</span>Ekspor Excel &amp; PDF berkop</span></div></div>' +
      (menunggu ? '' : tab + kartuQris + kartuBank) +
      (menunggu ? '<a class="btn btn-out btn-block btn-lg" target="_blank" rel="noopener" href="' + waLink(s.wa_admin, pesanWaPro()) + '">' + ik('msg') + 'Konfirmasi ke Admin via WhatsApp</a>' :
        '<div class="card card-p"><h3 style="font-size:20px;margin-bottom:6px">Konfirmasi Pembayaran</h3><p class="small muted" style="margin-bottom:16px">Setelah membayar, kirim bukti agar admin dapat mencocokkan dengan mutasi.</p><form id="f-up" novalidate>' +
        '<div class="field"><label>Nama Pengirim</label><input class="in" name="nama_pengirim" maxlength="100" placeholder="Nama pemilik rekening / akun e-wallet" value="' + esc(HST.namaPengirim || '') + '"></div>' +
        '<div class="field"><label id="lbl-bank">' + lblBank + '</label><input class="in" name="bank_pengirim" maxlength="60" placeholder="' + phBank + '"></div>' +
        '<div class="field"><label>Bukti Pembayaran</label><label class="drop" id="up-drop"><input type="file" name="file" accept="image/jpeg,image/png,application/pdf" class="sr"><span class="di">' + ik('upload') + '</span><span id="up-lbl">Unggah screenshot bukti bayar (JPG/PNG/PDF, maks 2 MB)</span></label></div>' +
        '<button class="btn btn-pri btn-block btn-lg" type="submit">' + ik('send') + 'Kirim Bukti Pembayaran</button>' +
        '<a class="btn btn-sec btn-block btn-lg" style="margin-top:10px" target="_blank" rel="noopener" data-wa href="#">' + ik('msg') + 'Konfirmasi ke Admin via WhatsApp</a></form></div>');
    var self = this;
    if (qris && !menunggu) {
      var box = $('#qr-box', ctx.el);
      try { var cv = QRIS.kanvas(qris, 300, '#111111'); cv.style.width = '100%'; cv.style.maxWidth = '260px'; cv.style.height = 'auto'; box.appendChild(cv); }
      catch (e) { box.innerHTML = '<p class="small muted">QRIS gagal dibuat. Gunakan Transfer Bank.</p>'; }
      ctx.on('click', '[data-unduh-qr]', function () {
        var a = document.createElement('a');
        a.href = QRIS.kartuPng(qris, infoQ.nama, rp(nominal), 'Upgrade Pro · ' + (me.username || ''));
        a.download = 'QRIS-HajatanID-' + (me.username || 'pro') + '-' + nominal + '.png';
        document.body.appendChild(a); a.click(); a.remove();
        UI.toast('Gambar QRIS tersimpan. Buka aplikasi bank → Scan dari Galeri.', 'ok');
      });
      ctx.on('click', '[data-metode]', function (e, b) { if (HST.metodeBayar !== b.dataset.metode) { HST.metodeBayar = b.dataset.metode; self.gambar(ctx, st); } });
    }
    ctx.on('click', '[data-salin]', function (e, b) { salin(b.dataset.salin); });
    var f = $('#f-up', ctx.el); if (!f) return;
    var berkas = null;
    $('[name=nama_pengirim]', f).addEventListener('input', function (e) { HST.namaPengirim = e.target.value; });
    $('[data-wa]', f).addEventListener('click', function (e) { e.currentTarget.href = waLink(s.wa_admin, pesanWaPro()); });
    $('[name=file]', f).addEventListener('change', function (e) {
      var file = e.target.files[0]; if (!file) return;
      var lbl = $('#up-lbl', ctx.el), drop = $('#up-drop', ctx.el);
      lbl.textContent = 'Memproses…';
      siapkanBukti(file).then(function (b) {
        berkas = b;
        var old = $('img', drop); if (old) old.remove();
        if (b.mime !== 'application/pdf') { var img = new Image(); img.src = 'data:' + b.mime + ';base64,' + b.data; drop.insertBefore(img, lbl); }
        lbl.innerHTML = '<b>' + esc(file.name) + '</b> · ' + Math.round(b.data.length * 0.75 / 1024) + ' KB <span class="link" style="font-size:12px">Ganti</span>';
      }).catch(function (er) { berkas = null; lbl.textContent = 'Unggah screenshot bukti bayar (JPG/PNG/PDF, maks 2 MB)'; UI.toast(er.message, 'err'); });
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = UI.dataForm(f), fe = {}, viaQris = HST.metodeBayar === 'QRIS';
      if (d.nama_pengirim.trim().length < 2) fe.nama_pengirim = 'Nama pengirim wajib diisi.';
      if (!viaQris && d.bank_pengirim.trim().length < 2) fe.bank_pengirim = 'Bank pengirim wajib diisi.';
      if (!berkas) fe.file = 'Unggah bukti pembayaran terlebih dahulu.';
      if (Object.keys(fe).length) return UI.galat(f, { fields: fe });
      var btn = $('[type=submit]', f); UI.sibuk(btn, true, 'Mengirim…');
      T('pay.submit', { metode: viaQris ? 'QRIS' : 'Transfer', nama_pengirim: d.nama_pengirim.trim(), bank_pengirim: d.bank_pengirim.trim(), file: berkas }, { sesudah: [['pay.status', {}]], batasMs: 90000 })
        .then(function () { UI.toast('Bukti terkirim. Silakan konfirmasi ke admin via WhatsApp.', 'ok'); Router.segarkanDiam(); })
        .catch(function (er) { UI.sibuk(btn, false); UI.galat(f, er.code === 'JARINGAN' ? { message: 'Perlu koneksi internet untuk mengirim bukti pembayaran.' } : er); });
    });
  }
});
/* Kompres gambar di perangkat (maks 1600px, JPEG) agar unggah cepat di sinyal lemah */
function siapkanBukti(file) {
  return new Promise(function (ok, gagal) {
    var tipe = file.type;
    if (['image/jpeg', 'image/png', 'application/pdf'].indexOf(tipe) < 0 && !/\.(jpe?g|png|pdf)$/i.test(file.name)) return gagal(new Error('Format harus JPG, PNG, atau PDF.'));
    var rd = new FileReader();
    rd.onerror = function () { gagal(new Error('Berkas tidak dapat dibaca.')); };
    if (tipe === 'application/pdf' || /\.pdf$/i.test(file.name)) {
      if (file.size > 2 * 1024 * 1024) return gagal(new Error('Ukuran PDF maksimal 2 MB.'));
      rd.onload = function () { ok({ mime: 'application/pdf', data: String(rd.result).split(',')[1], name: file.name }); };
      return rd.readAsDataURL(file);
    }
    rd.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maks = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, maks / Math.max(w, h));
        var cv = document.createElement('canvas'); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
        var c2 = cv.getContext('2d'); c2.fillStyle = '#fff'; c2.fillRect(0, 0, cv.width, cv.height); c2.drawImage(img, 0, 0, cv.width, cv.height);
        var q = 0.82, url = cv.toDataURL('image/jpeg', q);
        while (url.length * 0.75 > 1.9 * 1024 * 1024 && q > 0.4) { q -= 0.12; url = cv.toDataURL('image/jpeg', q); }
        if (url.length * 0.75 > 2 * 1024 * 1024) return gagal(new Error('Gambar terlalu besar. Coba foto ulang.'));
        ok({ mime: 'image/jpeg', data: url.split(',')[1], name: file.name });
      };
      img.onerror = function () { gagal(new Error('Gambar tidak dapat dibaca.')); };
      img.src = rd.result;
    };
    rd.readAsDataURL(file);
  });
}

/* ---------------- PRATINJAU EKSPOR (W-14) ---------------- */
Router.daftar('ekspor', {
  akses: 't', shell: 'publik', judul: 'Pratinjau Ekspor PDF', kerangka: false,
  render: function (ctx) {
    var me = Sesi.me || {}, q = ctx.q.m === 'cari' ? (ctx.q.q || '') : '';
    var rows = dataEkspor(q), pro = me.paket === 'PRO', total = 0;
    rows.forEach(function (r) { total += +r.amplop || 0; });
    var bar = '<div class="exp-bar"><a class="btn-ic" href="#/tamu" aria-label="Kembali">' + ik('arrowl') + '</a><h2>Pratinjau Ekspor PDF</h2><span class="chip c-mut mono">A4 · 210 × 297 mm</span><span class="sp"></span>' +
      (pro ? '<button class="btn btn-sec" data-cetak>' + ik('printer', 'ic-sm') + 'Cetak</button><button class="btn btn-pri" data-pdf>' + ik('download', 'ic-sm') + 'Unduh PDF</button>' : '') + '</div>';
    if (!pro) { ctx.el.innerHTML = bar + '<div class="empty" style="padding-top:60px"><div class="lock-ic">' + ik('lock') + '</div><h4>Ekspor berkop khusus Pro</h4><p style="margin:10px 0 18px">Upgrade untuk mencetak &amp; mengunduh laporan.</p><a class="btn btn-gold" href="#/upgrade">Upgrade ke Pro</a></div>'; return; }
    var kop3 = [me.nama_tuan_rumah ? 'Tuan Rumah: ' + me.nama_tuan_rumah : '', me.tanggal_acara ? tglPanjang(me.tanggal_acara) : '', me.alamat_acara || ''].filter(Boolean).map(esc).join(' · ');
    ctx.el.innerHTML = bar + '<div class="paper-wrap"><div class="paper"><div class="kop"><div class="k1">BUKU TAMU</div><div class="k2">' + esc(me.nama_acara) + '</div><div class="k3">' + kop3 + '</div></div>' +
      (q ? '<p class="small muted" style="margin-bottom:10px">Hasil pencarian: "' + esc(q) + '"</p>' : '') +
      '<table class="ptab"><thead><tr><th style="text-align:center">No</th><th>Nama</th><th>Alamat</th><th>Amplop</th></tr></thead><tbody>' +
      rows.map(function (r, i) { return '<tr><td class="no">' + (i + 1) + '</td><td>' + esc(r.nama) + '</td><td>' + esc(r.alamat) + '</td><td class="amt">' + rp(r.amplop) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="2">Jumlah Tamu: ' + angka(rows.length) + '</td><td colspan="2" style="text-align:right" class="mono">Total Amplop: ' + rp(total) + '</td></tr></tfoot></table>' +
      '<div class="pfoot"><span>Dicetak dari Hajatan.ID · ' + tglCetak() + '</span><span>' + angka(rows.length) + ' tamu</span></div></div></div>';
    ctx.on('click', '[data-cetak]', function () { window.print(); });
    ctx.on('click', '[data-pdf]', function (e, b) { jalankanEkspor('pdf', q, b); });
  }
});
function tglCetak() { var d = new Date(); return dua(d.getDate()) + '/' + dua(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + jam(d.getTime()); }

/* perubahan data lokal → halaman tenant memperbarui bagiannya sendiri */
Toko.dengar(function () { if (Shell.tipe === 'tenant') Router.perbarui(); Sinkron.setStatus(); });
