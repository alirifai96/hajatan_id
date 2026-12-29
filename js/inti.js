/* ============================================================================
   HAJATAN.ID — inti.js
   Utilitas · ikon · UI (toast, modal, menu) · API (turbo2 §4.1) · Data SWR (§4.2) · Sesi
   ============================================================================ */
'use strict';
var CFG = window.CONFIG || {};

/* ---------- util ---------- */
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function angka(n) { return (Math.round(+n || 0)).toLocaleString('id-ID'); }
function rp(n) { return 'Rp ' + angka(n); }
function hanyaAngka(s) { return +String(s || '').replace(/\D/g, '') || 0; }
var BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
var BULAN_P = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function dua(n) { return n < 10 ? '0' + n : '' + n; }
function jam(ms) { if (!ms) return '-'; var d = new Date(+ms); return dua(d.getHours()) + ':' + dua(d.getMinutes()); }
function tglPendek(v) { if (!v) return '-'; var d = typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T00:00:00') : new Date(+v); if (isNaN(d)) return String(v); return d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear(); }
function tglPanjang(v) { if (!v) return '-'; var d = new Date(v + 'T00:00:00'); if (isNaN(d)) return String(v); return HARI[d.getDay()] + ', ' + d.getDate() + ' ' + BULAN_P[d.getMonth()] + ' ' + d.getFullYear(); }
function tglJam(ms) { if (!ms) return '-'; var d = new Date(+ms); return d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + d.getFullYear() + ', ' + jam(ms); }
function waktuTamu(ms) { var d = new Date(+ms), h = new Date(); return d.toDateString() === h.toDateString() ? jam(ms) : d.getDate() + ' ' + BULAN[d.getMonth()] + ' ' + jam(ms); }
function uuid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  var b = new Uint8Array(16); (window.crypto || window.msCrypto).getRandomValues(b); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  var h = Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
  return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
}
function ls(k, v) { try { if (v === undefined) { var x = localStorage.getItem(k); return x == null ? null : JSON.parse(x); } if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
function ss(k, v) { try { if (v === undefined) { var x = sessionStorage.getItem(k); return x == null ? null : JSON.parse(x); } if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
var DEV = ls('hj_dev') || (function () { var d = 'd' + uuid().slice(0, 8); ls('hj_dev', d); return d; })();
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function normal(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }
function inisial(s) { var p = String(s || '?').replace(/[^A-Za-z0-9 ]/g, ' ').trim().split(/[\s_]+/); return ((p[0] || '?')[0] + ((p[1] || p[0] || '')[1] || '')).toUpperCase().slice(0, 2); }
function waLink(no, pesan) { return 'https://wa.me/' + String(no || '').replace(/\D/g, '') + (pesan ? '?text=' + encodeURIComponent(pesan) : ''); }
function salin(teks) {
  var ok = function () { UI.toast('Disalin ke papan klip', 'ok'); };
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(teks).then(ok, function () { salinLama(teks); ok(); });
  salinLama(teks); ok();
}
function salinLama(t) { var a = document.createElement('textarea'); a.value = t; a.style.position = 'fixed'; a.style.opacity = '0'; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { } a.remove(); }
function muatSkrip(src) {
  muatSkrip.c = muatSkrip.c || {};
  if (!muatSkrip.c[src]) muatSkrip.c[src] = new Promise(function (ok, gagal) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { delete muatSkrip.c[src]; gagal(new Error('Gagal memuat ' + src)); }; document.head.appendChild(s); });
  return muatSkrip.c[src];
}

/* ---------- ikon (sprite SVG inline, tanpa CDN) ---------- */
var IKON = {
  book: '<path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z"/>',
  pen: '<path d="M3 6h11M3 12h8M3 18h5"/><path d="m15 19 5.5-5.5a1.9 1.9 0 0 0-2.7-2.7L12.3 16.3 12 19.3z"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>',
  chart: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  wifioff: '<path d="M2 2l20 20M8.5 16.5a5 5 0 0 1 7 0M5 12.9a10 10 0 0 1 5.2-2.7M19 12.9a10 10 0 0 0-2.3-1.5M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8a15 15 0 0 0-11.3-3.7M12 20h.01"/>',
  calc: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M8 6h8M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h4"/>',
  devices: '<rect x="2" y="4" width="13" height="10" rx="2"/><rect x="16" y="8" width="6" height="12" rx="1.5"/><path d="M6 18h6"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkc: '<circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4M12 17h.01"/>',
  alertc: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  shieldc: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M9.9 4.2A10 10 0 0 1 12 4c6.5 0 10 8 10 8a17 17 0 0 1-2.2 3.2M6.6 6.6A17 17 0 0 0 2 12s3.5 8 10 8a9.7 9.7 0 0 0 5.4-1.6M14.1 14.1a3 3 0 1 1-4.2-4.2M2 2l20 20"/>',
  pencil: '<path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  sort: '<path d="M3 6h18M6 12h12M10 18h4"/>',
  chevr: '<path d="m9 18 6-6-6-6"/>', chevl: '<path d="m15 18-6-6 6-6"/>', chevd: '<path d="m6 9 6 6 6-6"/>',
  arrowl: '<path d="M19 12H5M12 19l-7-7 7-7"/>', arrowr: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  key: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="m10.7 12.3 9.8-9.8M17 6l3 3M14 9l2 2"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  award: '<circle cx="12" cy="8" r="6"/><path d="M15.5 13 17 22l-5-3-5 3 1.5-9"/>',
  bank: '<path d="M3 22h18M6 18v-7M10 18v-7M14 18v-7M18 18v-7M12 2l9 5H3z"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  upload: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M12 18v-6M9 15l3-3 3 3"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>',
  refresh: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
  cloud: '<path d="M17.5 19H7a5 5 0 1 1 .9-9.9A6 6 0 0 1 19 11a4 4 0 0 1-1.5 8z"/><path d="m9 14 2 2 4-4"/>',
  hour: '<path d="M6 2h12M6 22h12M7 2v4a5 5 0 0 0 10 0V2M7 22v-4a5 5 0 0 1 10 0v4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  grid: '<rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/>',
  store: '<path d="M3 9l1.5-5h15L21 9M3 9v11h18V9M3 9h18M9 20v-6h6v6"/>',
  money: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  lockrot: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5"/><rect x="9" y="11" width="6" height="5" rx="1"/><path d="M10 11V9.5a2 2 0 0 1 4 0V11"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>',
  cal: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  sheet: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  head: '<path d="M3 14v-2a9 9 0 0 1 18 0v2"/><path d="M21 16a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2zM3 16a2 2 0 0 0 2 2h1v-6H5a2 2 0 0 0-2 2z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>'
};
/* logo Hajatan.ID */
function logoPenuh(cls, lebar) {
  return '<img class="logo-full ' + (cls || '') + '" src="ikon/logo-hajatan-480.webp" srcset="ikon/logo-hajatan-480.webp 480w, ikon/logo-hajatan-900.webp 900w" sizes="' + (lebar || 240) + 'px" width="480" height="140" alt="Hajatan.ID — Buku Tamu Digital untuk Setiap Momen Istimewa" decoding="async">';
}
function logoIkon(cls) { return '<img class="logo-mark ' + (cls || '') + '" src="ikon/logo-mark-96.webp" srcset="ikon/logo-mark-96.webp 96w, ikon/logo-mark-192.webp 192w" sizes="40px" width="96" height="96" alt="" aria-hidden="true" decoding="async">'; }
function ik(n, cls) { return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[n] || '') + '</svg>'; }

/* ---------- UI: progres, toast, modal, menu ---------- */
var Muat = {
  n: 0, el: null,
  mulai: function () { this.el = this.el || $('#muat'); if (!this.el) return; this.n++; var el = this.el; el.classList.add('on'); el.style.width = '35%'; clearTimeout(this.t); this.t = setTimeout(function () { el.style.width = '75%'; }, 400); },
  selesai: function () { if (!this.el) return; this.n = Math.max(0, this.n - 1); if (this.n) return; var el = this.el; el.style.width = '100%'; setTimeout(function () { if (!Muat.n) { el.classList.remove('on'); el.style.width = '0'; } }, 220); }
};
var UI = {
  toast: function (pesan, jenis, ekor) {
    var box = $('#toasts'); if (!box) return;
    var sama = $$('.toast', box).filter(function (t) { return t.dataset.p === pesan && !t.classList.contains('out'); })[0];
    if (sama) { clearTimeout(sama._t); sama.style.animation = 'none'; void sama.offsetWidth; sama.style.animation = ''; sama._t = setTimeout(function () { sama.classList.add('out'); setTimeout(function () { sama.remove(); }, 220); }, 2200); return; }
    var el = document.createElement('div');
    el.dataset.p = pesan;
    el.className = 'toast ' + (jenis === 'err' ? 'err' : jenis === 'warn' ? 'warn' : jenis === 'info' ? 'info' : '');
    el.setAttribute('role', jenis === 'err' ? 'alert' : 'status');
    el.innerHTML = ik(jenis === 'err' ? 'alertc' : jenis === 'warn' ? 'alert' : jenis === 'info' ? 'info' : 'check') + '<span>' + esc(pesan) + '</span>' + (ekor ? '<span class="t-x">' + esc(ekor) + '</span>' : '');
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    el._t = setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 220); }, jenis === 'err' ? 4200 : 2200);
  },
  /* o: { judul, isi, kelas, sheet, tombol:[{teks, kelas, aksi(tutup, el) → false agar tetap terbuka}], buka(el, tutup), ikon:{n, warna, latar} } */
  modal: function (o) {
    var ov = document.createElement('div');
    ov.className = 'ov' + (o.sheet ? ' sheet' : '');
    var tombol = (o.tombol || []).map(function (b, i) { return '<button type="button" class="btn ' + (b.kelas || 'btn-sec') + '" data-i="' + i + '">' + b.teks + '</button>'; }).join('');
    ov.innerHTML = '<div class="mdl ' + (o.kelas || '') + '" role="dialog" aria-modal="true">' +
      (o.judul != null ? '<div class="mdl-h">' + (o.ikon ? '' : '') + '<div style="flex:1">' + (o.ikon ? '<div class="mdl-ic" style="background:' + o.ikon.latar + ';color:' + o.ikon.warna + '">' + ik(o.ikon.n) + '</div>' : '') + '<h3>' + o.judul + '</h3>' + (o.sub ? '<p class="muted small" style="margin-top:4px">' + o.sub + '</p>' : '') + '</div>' + (o.tutupX === false ? '' : '<button type="button" class="btn-ic" data-x aria-label="Tutup">' + ik('x') + '</button>') + '</div>' : '') +
      '<div class="mdl-b">' + (o.isi || '') + '</div>' + (tombol ? '<div class="mdl-f">' + tombol + '</div>' : '') + '</div>';
    var tutup = function () {
      if (!ov.parentNode) return;
      document.removeEventListener('keydown', esc_);
      ov.classList.add('out'); setTimeout(function () { ov.remove(); }, 160);
      if (o.saatTutup) o.saatTutup();
    };
    var esc_ = function (e) { if (e.key === 'Escape') tutup(); };
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-x]')) return tutup();
      var b = e.target.closest('.mdl-f [data-i]');
      if (b) { var t = o.tombol[+b.dataset.i]; var r = t.aksi ? t.aksi(tutup, ov, b) : null; if (r !== false && !(r && r.then)) tutup(); }
    });
    document.addEventListener('keydown', esc_);
    document.body.appendChild(ov);
    if (o.buka) o.buka(ov, tutup);
    var f = $('input:not([type=hidden]),textarea,select', ov);
    if (f && !o.tanpaFokus && matchMedia('(pointer:fine)').matches) setTimeout(function () { f.focus(); }, 60);
    return { el: ov, tutup: tutup };
  },
  konfirmasi: function (o) {
    return new Promise(function (ok) {
      UI.modal({
        judul: o.judul, isi: o.isi ? '<p class="muted">' + o.isi + '</p>' : '', kelas: 'center', ikon: o.ikon, tutupX: false,
        tombol: [{ teks: o.batal || 'Batal', kelas: 'btn-sec', aksi: function () { ok(false); } }, { teks: o.ya || 'Ya', kelas: o.kelasYa || 'btn-pri', aksi: function () { ok(true); } }]
      });
    });
  },
  menu: function (anchor, item) {
    $$('.menu-pop').forEach(function (m) { m.remove(); });
    var r = anchor.getBoundingClientRect(), m = document.createElement('div');
    m.className = 'menu-pop';
    m.innerHTML = item.map(function (it, i) { return '<button type="button" data-i="' + i + '" class="' + (it.bad ? 'bad' : '') + '">' + ik(it.ikon, 'ic-sm') + esc(it.teks) + '</button>'; }).join('');
    document.body.appendChild(m);
    var w = m.offsetWidth, h = m.offsetHeight, x = Math.min(r.right - w, innerWidth - w - 8), y = r.bottom + 6;
    if (y + h > innerHeight - 8) y = r.top - h - 6;
    m.style.left = Math.max(8, x) + 'px'; m.style.top = Math.max(8, y) + 'px';
    var tutup = function (e) { if (e && m.contains(e.target)) return; m.remove(); document.removeEventListener('pointerdown', tutup, true); };
    setTimeout(function () { document.addEventListener('pointerdown', tutup, true); }, 0);
    m.addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (!b) return; m.remove(); document.removeEventListener('pointerdown', tutup, true); item[+b.dataset.i].aksi(); });
  },
  galat: function (form, er) {
    $$('.field.has-err', form).forEach(function (f) { f.classList.remove('has-err'); var m = $('.err-msg', f); if (m) m.remove(); });
    var f = (er && er.fields) || {}, pertama = null;
    Object.keys(f).forEach(function (k) {
      var inp = form.querySelector('[name="' + k + '"]'); if (!inp) return;
      var fld = inp.closest('.field'); if (!fld) return;
      fld.classList.add('has-err');
      var m = document.createElement('div'); m.className = 'err-msg'; m.innerHTML = ik('alertc', 'ic-sm') + esc(f[k]);
      if (inp.type === 'checkbox' || inp.type === 'file') fld.appendChild(m);
      else { var anchor = $('.grp', fld) || $('.pw', fld) || inp; anchor.insertAdjacentElement('afterend', m); }
      if (!pertama) pertama = inp;
    });
    if (pertama) pertama.focus();
    else if (er && er.message) UI.toast(er.message, 'err');
  },
  sibuk: function (btn, on, teks) {
    if (!btn) return;
    if (on) { btn.dataset.asli = btn.innerHTML; btn.classList.add('is-busy'); btn.innerHTML = '<span class="spin"></span>' + (teks || ''); }
    else { btn.classList.remove('is-busy'); if (btn.dataset.asli != null) btn.innerHTML = btn.dataset.asli; }
  },
  dataForm: function (form) { var o = {}; $$('[name]', form).forEach(function (el) { o[el.name] = el.type === 'checkbox' ? el.checked : el.value; }); return o; },
  /* tombol mata di input password */
  pasangMata: function (root) {
    root.addEventListener('click', function (e) {
      var b = e.target.closest('.eye'); if (!b) return;
      var inp = b.parentNode.querySelector('input'), lihat = inp.type === 'password';
      inp.type = lihat ? 'text' : 'password'; b.innerHTML = ik(lihat ? 'eyeoff' : 'eye');
    });
  },
  pw: function (name, ph, ac) { return '<div class="pw"><input class="in" type="password" name="' + name + '" placeholder="' + esc(ph || '') + '" autocomplete="' + (ac || 'current-password') + '"><button type="button" class="eye" aria-label="Lihat password">' + ik('eye') + '</button></div>'; },
  rupiahInput: function (inp) {
    inp.addEventListener('input', function () {
      var v = hanyaAngka(inp.value);
      var s = v ? angka(v) : '';
      if (inp.value !== s) { inp.value = s; try { inp.setSelectionRange(s.length, s.length); } catch (e) { } }
    });
  }
};

/* ---------- API (turbo2 §4.1) ---------- */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('set.public auth.boot sync.pull pay.status admin.dash admin.tenants admin.payments admin.bukti admin.settings');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  siap: function () { return !!CFG.GAS_API_URL && /^https?:\/\//.test(CFG.GAS_API_URL) && CFG.GAS_API_URL.indexOf('PASTE') < 0; },
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this;
    if (!this.siap()) return Promise.reject(new ApiError('CONFIG', 'Backend belum dihubungkan. Isi GAS_API_URL di js/config.js.'));
    var req = { action: action, token: this.token, payload: Object.assign({}, payload || {}) };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch' || o.ulang;
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },       // simple request: TANPA preflight CORS
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new ApiError('CONFIG', 'Respons bukan JSON. Periksa URL /exec dan akses "Anyone".'); } })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1) + Math.random() * 600).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (err instanceof ApiError) throw err;
        if (bolehUlang && coba < 2 && navigator.onLine !== false) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true;
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
      });
  },
  hangatkan: function (lingkup) {
    if (!this.siap()) return;
    try {
      var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0;
      if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, Date.now());
      fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { });
    } catch (e) { }
  }
};

/* ---------- Data: SWR + dedupe + epoch + batcher + prefetch (turbo2 §4.2) ---------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000, pendengar: [],
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  intip: function (a, p) { var e = this.c[this.kunci(a, p)]; return e ? e.d : undefined; },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false);
  },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      self.pendengar.forEach(function (fn) { try { fn(a, d); } catch (e) { } });
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) {
      var q = minta && minta[i];
      if (r && r.ok && q) {
        self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) };
        self.pendengar.forEach(function (fn) { try { fn(q[0], r.data); } catch (e) { } });
      }
    });
    this.simpanSesi();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.dipakai = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]), e = self.c[k]; if ((!e || e.tulis) && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, !!e); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () {
    try {
      var o = {};
      Object.keys(Data.c).filter(function (k) { return k.indexOf('admin.bukti') !== 0; }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; });
      sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o));
    } catch (e) { }
  }, 1200),
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } },
  dengar: function (fn) { this.pendengar.push(fn); }
};
function Q(a, p, o) { return Data.ambil(a, p, o); }        // baca
function T(a, p, o) { return API.panggil(a, p, o); }       // tulis

/* ---------- Sesi ---------- */
var Sesi = {
  token: '', role: '', uid: 'publik', me: null, set: null, badge: null,
  urai: function (token) {
    try { var b = token.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; return JSON.parse(atob(b)); } catch (e) { return null; }
  },
  muatLokal: function () {
    var t = ls('hj_token'); if (!t) return false;
    var p = this.urai(t);
    if (!p || !p.e || p.e * 1000 < Date.now()) { ls('hj_token', null); return false; }
    this.token = API.token = t; this.role = p.r; this.uid = p.r + p.i;
    var b = ls('hj_boot_' + this.uid);
    if (b) this.terapkanBoot(b, true);
    return true;
  },
  simpan: function (token) { var p = this.urai(token); this.token = API.token = token; this.role = p.r; this.uid = p.r + p.i; ls('hj_token', token); },
  simpanToken: function (t) { this.token = API.token = t; ls('hj_token', t); },
  terapkanBoot: function (b, dariLokal) {
    if (!b) return;
    this.role = b.role; this.me = b.me; this.set = b.set; this.badge = b.badge || null;
    if (!dariLokal) ls('hj_boot_' + this.uid, b);
    if (window.Shell) Shell.segarkan();
  },
  perbaruiMe: function (patch) {
    if (!this.me) return;
    Object.keys(patch).forEach(function (k) { Sesi.me[k] = patch[k]; });
    var b = ls('hj_boot_' + this.uid); if (b) { b.me = this.me; ls('hj_boot_' + this.uid, b); }
  },
  bootTersimpan: function () { return ls('hj_boot_' + this.uid); },
  aktif: function () { return !!this.token && !!this.me; },
  berakhir: function (msg) {
    if (!this.token) return;
    this.hapus();
    UI.toast(msg || 'Sesi berakhir. Silakan masuk kembali.', 'warn');
    location.hash = '#/masuk';
  },
  hapus: function () {
    var uid = this.uid;
    if (window.Sinkron) Sinkron.henti();
    if (window.Toko && this.role === 't') Toko.hapusDb();
    ls('hj_token', null); ls('hj_boot_' + uid, null);
    Data.hapusSemua();
    this.token = API.token = ''; this.role = ''; this.uid = 'publik'; this.me = null; this.set = null; this.badge = null;
    if (window.Shell) Shell.tipe = null;
  }
};
