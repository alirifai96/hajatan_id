/* ============================================================================
   HAJATAN.ID — app.js : boot (turbo2 §4.3) · polling adaptif (§4.6) · service worker
   F5 / buka ulang aplikasi = 0 menunggu: shell + halaman digambar dari data tersimpan,
   lalu server dicek diam-diam di latar.
   ============================================================================ */
'use strict';
(function () {
  function mulaiSesi() {
    if (Sesi.role === 't') return Toko.buka(Sesi.uid).then(function () { Sinkron.mulai(); });
    Data.pulihkanSesi(); prefetchAdmin(); return Promise.resolve();
  }
  function cekBootLatar() {
    API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
      var lama = Sesi.bootTersimpan();
      if (!lama || hashData(b) !== hashData(lama)) {
        Sesi.terapkanBoot(b);
        if (b.me && b.me.must_change) return Router.ke('#/ganti-password');
        Router.perbarui();
      }
    }).catch(function () { /* offline: tetap pakai data tersimpan; AUTH_REQUIRED ditangani API */ });
  }

  var punya = Sesi.muatLokal();
  if (punya && Sesi.me) {
    mulaiSesi().then(function () { Router.tampilkan(); cekBootLatar(); });
  } else if (punya) {
    API.panggil('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return mulaiSesi(); })
      .then(function () { Router.tampilkan(); })
      .catch(function (er) { if (er.code !== 'JARINGAN') Sesi.hapus(); Router.tampilkan(); });
  } else {
    Router.tampilkan();
  }
  addEventListener('hashchange', function () { Router.tampilkan(); });

  /* polling adaptif admin: 60 dtk saat aktif, 180 dtk bila diam > 2 menit, hanya saat tab terlihat */
  var aktifAkhir = Date.now(), pollAkhir = Date.now();
  ['pointerdown', 'keydown', 'scroll'].forEach(function (ev) { addEventListener(ev, function () { aktifAkhir = Date.now(); }, { passive: true }); });
  setInterval(function () {
    if (Sesi.role !== 'a' || !Sesi.token || document.visibilityState !== 'visible') return;
    var jeda = Date.now() - aktifAkhir > 120000 ? 180000 : 60000;
    if (Date.now() - pollAkhir < jeda) return;
    pollAkhir = Date.now();
    Data.ambil('admin.dash', {}, { ttl: 50000 }).catch(function () { });
  }, 15000);

  /* service worker: aset statis untuk mode offline (API GAS tidak pernah di-cache) */
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost') && !CFG.TANPA_SW) {
    addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { }); });
  }
})();
