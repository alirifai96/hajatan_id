/* ============================================================================
   HAJATAN.ID — toko.js
   Penyimpanan tamu di perangkat (IndexedDB) + mesin sinkronisasi offline-first
   Data disimpan lokal DULU (< 100 ms), lalu dikirim berkelompok saat ada sinyal.
   ============================================================================ */
'use strict';

/* Rekaman tamu: { id, nama, alamat, amplop, del:0|1, c, u, dev, s:'ok'|'pending'|'quota' } */
var Toko = {
  db: null, nama: '', peta: new Map(), meta: { cursor: 0, sinkronAkhir: 0 }, _urut: null, siap: false, pendengar: [],
  buka: function (uid) {
    var self = this, nama = 'hajatan_' + uid;
    if (this.siap && this.nama === nama) return Promise.resolve();
    this.tutup(); this.nama = nama; this.peta = new Map(); this.meta = { cursor: 0, sinkronAkhir: 0 }; this._urut = null;
    return new Promise(function (ok) {
      if (!window.indexedDB) { self.siap = true; return ok(); }
      var rq;
      try { rq = indexedDB.open(nama, 1); } catch (e) { self.siap = true; return ok(); }
      rq.onupgradeneeded = function () { var d = rq.result; d.createObjectStore('tamu', { keyPath: 'id' }); d.createObjectStore('meta', { keyPath: 'k' }); };
      rq.onerror = function () { self.siap = true; ok(); };
      rq.onsuccess = function () {
        self.db = rq.result;
        var tx = self.db.transaction(['tamu', 'meta'], 'readonly');
        tx.objectStore('tamu').getAll().onsuccess = function (e) { (e.target.result || []).forEach(function (r) { self.peta.set(r.id, r); }); };
        tx.objectStore('meta').getAll().onsuccess = function (e) { (e.target.result || []).forEach(function (m) { self.meta[m.k] = m.v; }); };
        tx.oncomplete = function () { self.siap = true; ok(); };
        tx.onerror = function () { self.siap = true; ok(); };
      };
    });
  },
  tutup: function () { if (this.db) { try { this.db.close(); } catch (e) { } } this.db = null; this.siap = false; },
  hapusDb: function () {
    var n = this.nama; this.tutup(); this.peta = new Map(); this._urut = null; this.meta = { cursor: 0, sinkronAkhir: 0 }; this.nama = '';
    if (n && window.indexedDB) try { indexedDB.deleteDatabase(n); } catch (e) { }
  },
  _tulis: function (recs) {
    if (!this.db || !recs.length) return;
    try { var st = this.db.transaction('tamu', 'readwrite').objectStore('tamu'); recs.forEach(function (r) { st.put(r); }); } catch (e) { }
  },
  setMeta: function (k, v) {
    this.meta[k] = v;
    if (this.db) try { this.db.transaction('meta', 'readwrite').objectStore('meta').put({ k: k, v: v }); } catch (e) { }
  },
  _berubah: function () { this._urut = null; this.pendengar.forEach(function (fn) { try { fn(); } catch (e) { } }); },
  dengar: function (fn) { this.pendengar.push(fn); },

  /* daftar aktif, terbaru di atas (disimpan sampai ada perubahan) */
  semua: function () {
    if (!this._urut) {
      var a = [];
      this.peta.forEach(function (r) { if (!r.del) a.push(r); });
      a.sort(function (x, y) { return y.c - x.c || (y.id < x.id ? -1 : 1); });
      this._urut = a;
    }
    return this._urut;
  },
  jumlah: function () { return this.semua().length; },
  total: function () { var t = 0; this.semua().forEach(function (r) { t += +r.amplop || 0; }); return t; },
  antre: function () { var n = 0; this.peta.forEach(function (r) { if (r.s === 'pending') n++; }); return n; },
  kuota: function () { var n = 0; this.peta.forEach(function (r) { if (r.s === 'quota') n++; }); return n; },
  ambil: function (id) { return this.peta.get(id) || null; },

  tambah: function (d) {
    var now = Date.now();
    var r = { id: uuid(), nama: d.nama, alamat: d.alamat, amplop: +d.amplop || 0, del: 0, c: now, u: now, dev: DEV, s: 'pending' };
    this.peta.set(r.id, r); this._tulis([r]); this._berubah(); Sinkron.jadwal();
    return r;
  },
  ubah: function (id, patch) {
    var r = this.peta.get(id); if (!r) return null;
    var n = Object.assign({}, r, patch, { u: Math.max(Date.now(), r.u + 1), s: r.s === 'quota' && !patch.del ? 'quota' : 'pending' });
    this.peta.set(id, n); this._tulis([n]); this._berubah(); Sinkron.jadwal();
    return n;
  },
  hapus: function (id) { return this.ubah(id, { del: 1 }); },
  tandai: function (ids, s) {
    var self = this, ubah = [];
    ids.forEach(function (id) { var r = self.peta.get(id); if (r && r.s !== s) { r = Object.assign({}, r, { s: s }); self.peta.set(id, r); ubah.push(r); } });
    if (ubah.length) { this._tulis(ubah); this._berubah(); }
  },
  /* gabungkan baris dari server [id,nama,alamat,amplop,del,c,u] — perubahan lokal yang lebih baru menang */
  gabung: function (rows) {
    var self = this, ubah = [];
    (rows || []).forEach(function (x) {
      var lok = self.peta.get(x[0]);
      if (lok && lok.s !== 'ok' && lok.u > x[6]) return;
      var r = { id: x[0], nama: x[1], alamat: x[2], amplop: x[3], del: x[4], c: x[5], u: x[6], dev: lok ? lok.dev : '', s: 'ok' };
      if (lok && lok.s === 'ok' && lok.u === r.u && lok.del === r.del && lok.nama === r.nama && lok.alamat === r.alamat && lok.amplop === r.amplop) return;
      self.peta.set(r.id, r); ubah.push(r);
    });
    if (ubah.length) { this._tulis(ubah); this._berubah(); }
    return ubah.length;
  },
  /* alamat yang sering dipakai, untuk saran otomatis */
  saranAlamat: function (q, maks) {
    q = normal(q); if (q.length < 2) return [];
    var hit = {};
    this.semua().forEach(function (r) { var a = String(r.alamat).trim(), n = normal(a); if (n.indexOf(q) >= 0 && n !== q) { hit[n] = hit[n] || { a: a, n: 0, mulai: n.indexOf(q) === 0 }; hit[n].n++; } });
    return Object.keys(hit).map(function (k) { return hit[k]; }).sort(function (a, b) { return (b.mulai - a.mulai) || (b.n - a.n); }).slice(0, maks || 3).map(function (x) { return x.a; });
  },
  /* tamu dengan nama & alamat sama yang dicatat < 30 menit lalu */
  mungkinDobel: function (nama, alamat) {
    var n = normal(nama), a = normal(alamat), batas = Date.now() - 30 * 60000;
    return this.semua().some(function (r) { return r.c > batas && normal(r.nama) === n && normal(r.alamat) === a; });
  }
};

/* ---------- Mesin sinkron ---------- */
var Sinkron = {
  status: 'online', jalan: false, timer: null, tarikT: 0, gagal: 0, aktif: false, _jadwal: null, _jitter: 0,
  mulai: function () {
    if (this.aktif) return;
    this.aktif = true; this.gagal = 0;
    var self = this;
    this._on = function () { self.setStatus(); self._jitter = Math.random() * 4000; setTimeout(function () { self.jalankan(); }, self._jitter); };
    this._off = function () { self.setStatus(); };
    this._vis = function () { if (document.visibilityState === 'visible') self.jalankan(true); };
    addEventListener('online', this._on); addEventListener('offline', this._off); document.addEventListener('visibilitychange', this._vis);
    this.timer = setInterval(function () { self.detak(); }, 5000);
    this.setStatus();
    this.jalankan(Date.now() - this.tarikT > 25000);     // baru login: data awal sudah ikut di respons login
  },
  henti: function () {
    if (!this.aktif) return;
    this.aktif = false; clearInterval(this.timer); clearTimeout(this._jadwal);
    removeEventListener('online', this._on); removeEventListener('offline', this._off); document.removeEventListener('visibilitychange', this._vis);
  },
  /* setelah simpan: kirim 2,5 dtk setelah input terakhir, atau langsung bila antrean ≥ 20 */
  jadwal: function () {
    var self = this; clearTimeout(this._jadwal);
    this.setStatus();
    this._jadwal = setTimeout(function () { self.jalankan(); }, Toko.antre() >= 20 ? 0 : 2500);
  },
  detak: function () {
    if (!this.aktif || document.visibilityState !== 'visible') return;
    var tunggu = Math.min(60000, 15000 * Math.pow(2, Math.max(0, this.gagal - 1)));
    var antre = Toko.antre() > 0 || (Sesi.me && Sesi.me.paket === 'PRO' && Toko.kuota() > 0);
    if (antre && this.gagal && Date.now() - this.tarikT < tunggu) return;
    if (antre || Date.now() - this.tarikT > 30000) this.jalankan();
  },
  setStatus: function (s) {
    if (s) this.status = s;
    else if (navigator.onLine === false || (API.putus && this.gagal)) this.status = 'offline';
    else if (!this.jalan) this.status = 'online';
    var el = document.getElementById('pill-sync'); if (!el) return;
    var n = Toko.antre(), cls, isi;
    if (this.status === 'offline') { cls = 'p-off'; isi = ik('wifioff') + 'Offline' + (n ? ' (' + n + ' menunggu)' : ''); }
    else if (this.status === 'sync') { cls = 'p-sync'; isi = ik('refresh') + 'Menyinkronkan' + (n ? ' (' + n + ')' : ''); }
    else if (n) { cls = 'p-wait'; isi = ik('hour') + n + ' menunggu'; }
    else { cls = 'p-on'; isi = '<span class="dot"></span>Online'; }
    el.className = 'pill ' + cls; el.innerHTML = isi;
  },
  jalankan: function (paksaTarik) {
    var self = this;
    if (!this.aktif || this.jalan || !Sesi.token || Sesi.role !== 't') return Promise.resolve();
    if (navigator.onLine === false) { this.setStatus('offline'); return Promise.resolve(); }
    this.jalan = true;
    var pro = Sesi.me && Sesi.me.paket === 'PRO';
    var kirim = [];
    Toko.peta.forEach(function (r) { if (kirim.length < 50 && (r.s === 'pending' || (pro && r.s === 'quota'))) kirim.push(r); });
    var p;
    if (kirim.length) {
      this.setStatus('sync');
      p = API.panggil('sync.push', { items: kirim.map(function (r) { return { id: r.id, nama: r.nama, alamat: r.alamat, amplop: r.amplop, del: r.del, c: r.c, u: r.u, dev: r.dev }; }) },
        { diam: true, ulang: true, lengkap: true, sesudah: [['sync.pull', { since: Toko.meta.cursor || 0 }]] })
        .then(function (res) {
          var h = res.data || {}, kirimU = {};
          kirim.forEach(function (r) { kirimU[r.id] = r.u; });
          // tandai ok hanya bila rekaman tidak berubah lagi selama pengiriman
          var okId = (h.ok || []).concat(h.tolak || []).filter(function (id) { var r = Toko.peta.get(id); return r && r.u === kirimU[id]; });
          Toko.tandai(okId, 'ok');
          Toko.tandai((h.kuota || []).filter(function (id) { var r = Toko.peta.get(id); return r && r.u === kirimU[id]; }), 'quota');
          var pull = res.sesudah && res.sesudah[0];
          if (pull && pull.ok) self.terapkanTarik(pull.data);
          return kirim.length >= 50 || Toko.antre() > 0 ? 'lagi' : null;
        });
    } else if (paksaTarik || Date.now() - this.tarikT > 25000) {
      p = API.panggil('sync.pull', { since: Toko.meta.cursor || 0 }, { diam: true }).then(function (d) { self.terapkanTarik(d); });
    } else p = Promise.resolve();
    return p.then(function (lagi) {
      self.jalan = false; self.gagal = 0; self.setStatus('online'); self.setStatus();
      if (lagi === 'lagi' && Toko.antre() > 0) return jeda(300).then(function () { return self.jalankan(); });
    }, function (er) {
      self.jalan = false; self.gagal++;
      self.tarikT = Date.now();
      if (er && er.code === 'AUTH_REQUIRED') return;
      self.setStatus(er && er.code === 'JARINGAN' ? 'offline' : null); self.setStatus();
    });
  },
  terapkanTarik: function (d) {
    if (!d) return;
    this.tarikT = Date.now();
    Toko.gabung(d.rows);
    if (d.cursor != null) Toko.setMeta('cursor', d.cursor);
    Toko.setMeta('sinkronAkhir', Date.now());
    if (d.me && Sesi.me) {
      var jadiPro = d.me.paket === 'PRO' && Sesi.me.paket !== 'PRO';
      Sesi.perbaruiMe({ paket: d.me.paket, jumlah_tamu: d.me.jumlah_tamu, batas: d.me.batas, status: d.me.status });
      if (jadiPro) {
        UI.toast('Selamat! Akun Anda kini PRO. Semua fitur premium aktif.', 'ok');
        Shell.segarkan(); Router.perbarui();
        if (Toko.kuota() > 0) this.jadwal();
      }
    }
    this.setStatus();
  }
};
