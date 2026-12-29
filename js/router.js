/* ============================================================================
   HAJATAN.ID — router.js
   Router instan (turbo2 §4.5): penjaga seq, skeleton tertunda 90 ms, rakit di elemen
   terpisah lalu tukar sekali, segarkanDiam (gulir tetap), state per halaman (HST).
   Shell: publik · tenant (mobile-first, bottom nav) · admin (sidebar emerald)
   ============================================================================ */
'use strict';
var Halaman = {};
var HST = {};          // state filter/tab per halaman

var Router = {
  seq: 0, kini: null, ctxKini: null, _diam: null,
  daftar: function (id, def) { def.id = id; Halaman[id] = def; },
  urai: function () {
    var h = (location.hash || '').replace(/^#\/?/, ''), qs = '', i = h.indexOf('?');
    if (i >= 0) { qs = h.slice(i + 1); h = h.slice(0, i); }
    var q = {};
    qs.split('&').forEach(function (kv) { if (!kv) return; var p = kv.split('='); q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' ')); });
    return { id: h || 'beranda', q: q };
  },
  ke: function (hash) { if (location.hash === hash) this.tampilkan(); else location.hash = hash; },
  rumah: function () { return Sesi.role === 'a' ? '#/admin' : '#/catat'; },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var r = this.urai(), def = Halaman[r.id] || Halaman['404'];
    // penjaga akses
    if (def.akses && def.akses !== 'publik') {
      if (!Sesi.aktif()) { HST._kembali = location.hash; return this.ke('#/masuk'); }
      if (Sesi.me && Sesi.me.must_change && r.id !== 'ganti-password') return this.ke('#/ganti-password');
      if (def.akses !== Sesi.role) return this.ke(this.rumah());
    }
    if (def.tamuSaja && Sesi.aktif()) return this.ke(Sesi.me && Sesi.me.must_change ? '#/ganti-password' : this.rumah());
    if (r.id === 'ganti-password' && Sesi.aktif() && !(Sesi.me && Sesi.me.must_change)) return this.ke(this.rumah());

    var lama = this.ctxKini, sama = !!opsi.diam && lama && lama.id === r.id;
    if (lama && lama.bersih) lama.bersih.forEach(function (fn) { try { fn(); } catch (e) { } });
    Shell.pastikan(def.shell || 'publik', def);
    var isi = document.getElementById('isi'); if (!isi) return;
    var seq = ++this.seq, self = this;
    var el = document.createElement('div');
    el.className = 'isi-hal' + (sama ? ' diam' : '');
    var ctx = {
      id: r.id, q: r.q, el: el, seq: seq, def: def, bersih: [],
      basi: function () { return seq !== self.seq; },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); },
      global: function (target, ev, fn, o) { target.addEventListener(ev, fn, o); ctx.bersih.push(function () { target.removeEventListener(ev, fn, o); }); },
      interval: function (fn, ms) { var t = setInterval(fn, ms); ctx.bersih.push(function () { clearInterval(t); }); return t; },
      _nanti: [], nanti: function (fn) { ctx._nanti.push(fn); }
    };
    this.kini = r.id;
    var gulir = sama ? window.scrollY : 0;
    var tSk = null;
    if (!sama && def.kerangka !== false) tSk = setTimeout(function () { if (seq === self.seq) { isi.innerHTML = kerangka(def.kerangka); isi.classList.remove('memuat-ulang'); } }, 90);
    var hasil;
    try { hasil = def.render(ctx); } catch (e) { hasil = Promise.reject(e); }
    Promise.resolve(hasil).then(function () {
      clearTimeout(tSk);
      if (ctx.basi()) return;
      isi.innerHTML = ''; isi.appendChild(el); isi.classList.remove('memuat-ulang');
      self.ctxKini = ctx;
      document.title = (def.judulFn ? def.judulFn(ctx) : def.judul || 'Hajatan.ID') + (r.id === 'beranda' ? '' : ' · Hajatan.ID');
      Shell.aktifkan(r.id, def, ctx);
      if (sama) window.scrollTo(0, gulir); else window.scrollTo(0, 0);
      ctx._nanti.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
      if (window.Splash) Splash.tutup();
    }, function (er) {
      if (window.Splash) Splash.tutup();
      clearTimeout(tSk);
      if (ctx.basi()) return;
      console.error(er);
      self.ctxKini = ctx;
      isi.classList.remove('memuat-ulang');
      if (sama && isi.firstChild) { UI.toast((er && er.message) || 'Gagal memuat data.', 'err'); return; }
      isi.innerHTML = '<div class="empty" style="padding-top:60px">' + ilustrasi('kosong') + '<h4>Gagal memuat halaman</h4><p>' + esc((er && er.message) || 'Terjadi kesalahan.') + '</p><p style="margin-top:16px"><button class="btn btn-pri" onclick="Router.tampilkan()">' + ik('refresh') + 'Coba lagi</button></p></div>';
      Shell.aktifkan(r.id, def, ctx);
    });
  },
  segarkanDiam: debounce(function () { if (Router.ctxKini) Router.tampilkan({ diam: true }); }, 120),
  /* perubahan data lokal: halaman boleh memperbarui sebagian (tanpa merender ulang form) */
  perbarui: debounce(function () {
    var c = Router.ctxKini; if (!c) return;
    if (c.def.perbarui) { try { c.def.perbarui(c); } catch (e) { console.error(e); } }
    else if (c.def.segarkanOtomatis) Router.tampilkan({ diam: true });
  }, 60),
  muatUlang: function () { var isi = document.getElementById('isi'); if (isi) isi.classList.add('memuat-ulang'); this.tampilkan({ diam: true }); }
};

function kerangka(jenis) {
  if (jenis === 'tabel') return '<div class="isi-hal diam"><div class="sk sk-line" style="width:40%;height:28px;margin-bottom:20px"></div>' + '<div class="sk sk-card" style="height:48px"></div>'.repeat(1) + '<div class="card" style="padding:16px">' + '<div class="sk sk-line"></div>'.repeat(8) + '</div></div>';
  if (jenis === 'dash') return '<div class="isi-hal diam"><div class="stats4">' + '<div class="sk sk-card"></div>'.repeat(4) + '</div><div class="grid2"><div class="sk" style="height:320px"></div><div class="sk" style="height:320px"></div></div></div>';
  return '<div class="isi-hal diam">' + '<div class="sk sk-card"></div>'.repeat(3) + '</div>';
}

function ilustrasi(j) {
  if (j === 'buku') return '<svg class="ill" viewBox="0 0 120 96" fill="none"><rect x="14" y="16" width="44" height="62" rx="4" fill="#fff" stroke="#1F4D3A" stroke-width="2"/><rect x="62" y="16" width="44" height="62" rx="4" fill="#fff" stroke="#1F4D3A" stroke-width="2"/><path d="M22 30h28M22 40h22M70 30h28M70 40h20" stroke="#CFE3D8" stroke-width="3" stroke-linecap="round"/><path d="M56 12v58l4-4 4 4V12" fill="#F2C94C" stroke="#C9A227" stroke-width="1.5"/></svg>';
  return '<svg class="ill" viewBox="0 0 120 96" fill="none"><circle cx="60" cy="46" r="30" fill="#E6EFEA"/><path d="M46 46h28M60 32v28" stroke="#1F4D3A" stroke-width="3" stroke-linecap="round" transform="rotate(45 60 46)"/><circle cx="92" cy="20" r="4" fill="#F2C94C"/><circle cx="24" cy="70" r="3" fill="#C9A227"/></svg>';
}

/* ---------------- SHELL ---------------- */
var MENU_T = [
  { id: 'catat', teks: 'Catat', ikon: 'pen' }, { id: 'tamu', teks: 'Daftar Tamu', ikon: 'users' },
  { id: 'ringkasan', teks: 'Ringkasan', ikon: 'chart' }, { id: 'akun', teks: 'Akun', ikon: 'user' }
];
var MENU_A = [
  { id: 'admin', teks: 'Dashboard', ikon: 'grid' }, { id: 'admin-tenant', teks: 'Tenant', ikon: 'store' },
  { id: 'admin-bayar', teks: 'Pembayaran', ikon: 'money', badge: true }, { id: 'admin-setelan', teks: 'Pengaturan', ikon: 'gear' }
];
var Shell = {
  tipe: null, app: null,
  pastikan: function (tipe, def) {
    this.app = this.app || document.getElementById('app');
    if (tipe === this.tipe && document.getElementById('isi')) return;
    this.tipe = tipe;
    if (tipe === 'tenant') this.app.innerHTML = this.htmlTenant();
    else if (tipe === 'admin') this.app.innerHTML = this.htmlAdmin();
    else this.app.innerHTML = '<main id="isi"></main>';
    if (tipe === 'tenant') Sinkron.setStatus();
    if (tipe === 'admin') this.pasangAdmin();
  },
  htmlTenant: function () {
    var me = Sesi.me || {};
    var nav = MENU_T.map(function (m) { return '<a href="#/' + m.id + '" data-m="' + m.id + '">' + m.teks + '</a>'; }).join('');
    var bn = MENU_T.map(function (m) { return '<a href="#/' + m.id + '" data-m="' + m.id + '">' + ik(m.ikon) + '<span>' + m.teks + '</span></a>'; }).join('');
    return '<header class="th"><div class="th-in"><a class="th-brand" href="#/catat">' + logoIkon('th-mark') + '<span class="th-acara" id="th-acara">' + esc(me.nama_acara || 'Hajatan.ID') + '</span></a>' +
      '<span id="pill-sync" class="pill p-on"><span class="dot"></span>Online</span><nav class="th-nav">' + nav + '</nav></div></header>' +
      '<main id="isi" class="tmain"></main><nav class="bn" aria-label="Menu utama">' + bn + '</nav>';
  },
  htmlAdmin: function () {
    var nav = MENU_A.map(function (m) { return '<a href="#/' + m.id + '" data-m="' + m.id + '">' + ik(m.ikon) + '<span>' + m.teks + '</span>' + (m.badge ? '<span class="bdg hide" id="bdg-bayar"></span>' : '') + '</a>'; }).join('');
    return '<div class="adm" id="adm"><aside class="side"><a class="brand" href="#/admin"><span class="mark-chip">' + logoIkon() + '</span><span>Hajatan.ID<small>Panel Admin</small></span></a><nav>' + nav +
      '<a href="#/admin-password" data-m="admin-password">' + ik('lockrot') + '<span>Ganti Password</span></a></nav>' +
      '<div class="bottom"><button class="sa" id="btn-keluar-a">' + ik('logout') + '<span>Keluar</span></button></div></aside><div class="scrim" id="scrim"></div>' +
      '<div class="amain"><header class="atop"><button class="btn-ic ham" id="ham" aria-label="Menu">' + ik('menu') + '</button><h1 id="a-judul">Dashboard</h1>' +
      '<span class="me">' + ik('shield', 'ic-sm') + '<span id="a-me">' + esc((Sesi.me && Sesi.me.username) || 'Admin') + '</span></span></header><main id="isi" class="acont"></main></div></div>';
  },
  pasangAdmin: function () {
    var adm = document.getElementById('adm');
    document.getElementById('ham').onclick = function () { adm.classList.add('open'); };
    document.getElementById('scrim').onclick = function () { adm.classList.remove('open'); };
    adm.querySelector('.side').addEventListener('click', function (e) { if (e.target.closest('a')) adm.classList.remove('open'); });
    document.getElementById('btn-keluar-a').onclick = function () {
      UI.konfirmasi({ judul: 'Keluar dari panel admin?', ya: 'Keluar', ikon: { n: 'logout', warna: '#1F4D3A', latar: '#E6EFEA' } }).then(function (y) { if (y) { Sesi.hapus(); Router.ke('#/masuk'); } });
    };
    this.badge();
  },
  badge: function () {
    var el = document.getElementById('bdg-bayar'); if (!el) return;
    var d = Data.intip('admin.dash', {}), n = d ? d.pending : (Sesi.badge ? Sesi.badge.pembayaran : 0);
    el.textContent = n; el.classList.toggle('hide', !n);
  },
  aktifkan: function (id, def) {
    $$('[data-m]', this.app).forEach(function (a) { a.classList.toggle('on', a.dataset.m === id || (!!def.menu && a.dataset.m === def.menu)); });
    var j = document.getElementById('a-judul'); if (j) j.textContent = def.judul || '';
    var isi = document.getElementById('isi'); if (isi && this.tipe === 'tenant') isi.classList.toggle('wide', !!def.lebar);
  },
  segarkan: function () {
    var a = document.getElementById('th-acara'); if (a && Sesi.me) a.textContent = Sesi.me.nama_acara || 'Hajatan.ID';
    var m = document.getElementById('a-me'); if (m && Sesi.me) m.textContent = Sesi.me.username;
    this.badge();
  }
};
Data.dengar(function (a) { if (a === 'admin.dash' || a === 'admin.payments') Shell.badge(); });

/* prefetch niat: kursor/jari mendekati tautan menu → ambil data halaman itu segera (turbo2 §4.4) */
(function () {
  var niat = {};
  ['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.aktif()) return;
      var id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
      if (!d || !d.muat || d.akses !== Sesi.role || Date.now() - (niat[id] || 0) < 30000) return;
      niat[id] = Date.now(); Data.prefetch(d.muat({}), true);
    }, { passive: true });
  });
})();
