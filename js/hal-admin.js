/* ============================================================================
   HAJATAN.ID — hal-admin.js : Dashboard · Tenant · Pembayaran · Pengaturan · Password
   Pola turbo2: Q() (SWR + batch), muat(q) per halaman, _sesudah setelah tulis.
   Demi privasi, panel admin TIDAK pernah menampilkan data tamu / nominal amplop tenant.
   ============================================================================ */
'use strict';

function prefetchAdmin() {
  var semua = [];                                    // satu tik → satu batch ke server
  ['admin', 'admin-tenant', 'admin-bayar', 'admin-setelan'].forEach(function (id) { var d = Halaman[id]; if (d && d.muat) semua = semua.concat(d.muat({})); });
  Data.prefetch(semua);
}
/* bukti transfer pengajuan teratas diambil lebih dulu saat idle → halaman Pembayaran 1 panggilan */
Data.dengar(function (a, d) {
  if (a !== 'admin.payments' || !d) return;
  Data.prefetch(d.filter(function (p) { return p.status === 'MENUNGGU'; }).slice(0, 2).map(function (p) { return ['admin.bukti', { id: p.id }]; }));
});
function chipPaket(p) { return p === 'PRO' ? '<span class="chip c-pro">PRO</span>' : '<span class="chip c-mut">GRATIS</span>'; }
function chipStatus(s) { return s === 'AKTIF' ? '<span class="chip c-ok">AKTIF</span>' : '<span class="chip c-bad">DIBLOKIR</span>'; }
function chipBayar(s) { return s === 'MENUNGGU' ? '<span class="chip c-warn">Menunggu</span>' : s === 'DISETUJUI' ? '<span class="chip c-ok">Disetujui</span>' : '<span class="chip c-bad">Ditolak</span>'; }
function noWa(v) { var d = String(v || '').replace(/\D/g, ''); if (d.indexOf('62') === 0) d = '0' + d.slice(2); return d.replace(/(\d{4})(\d{4})(\d+)/, '$1-$2-$3'); }

/* ---------------- DASHBOARD ---------------- */
Router.daftar('admin', {
  akses: 'a', shell: 'admin', judul: 'Dashboard Admin', kerangka: 'dash',
  muat: function () { return [['admin.dash', {}]]; },
  render: function (ctx) {
    return Q('admin.dash', {}).then(function (d) {
      if (ctx.basi()) return;
      ctx.el.innerHTML = '<div class="stats4">' +
        '<div class="card"><div class="sl">Total Tenant</div><div class="sv">' + angka(d.total) + '</div></div>' +
        '<div class="card"><div class="sl">Tenant PRO</div><div class="sv" style="color:var(--em)">' + angka(d.pro) + '</div></div>' +
        '<div class="card"><div class="sl">Tenant Gratis</div><div class="sv">' + angka(d.gratis) + '</div></div>' +
        '<a class="card hl" href="#/admin-bayar" style="color:inherit"><div class="sl">Pembayaran Menunggu</div><div class="sv">' + angka(d.pending) + '</div></a></div>' +
        '<div class="grid2"><div class="card"><div class="card-h"><h3>Pengajuan Pembayaran Terbaru</h3><a class="small" href="#/admin-bayar" style="font-weight:600">Semua</a></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Username</th><th>Acara</th><th>Nominal</th><th>Tanggal</th><th></th></tr></thead><tbody>' +
        (d.payments.length ? d.payments.map(function (p) { return '<tr><td class="mono">@' + esc(p.username) + '</td><td>' + esc(p.nama_acara) + '</td><td class="mono">' + rp(p.nominal) + '</td><td class="small">' + tglPendek(p.created_at) + '</td><td class="r"><a class="btn btn-pri btn-sm" href="#/admin-bayar?id=' + p.id + '">Periksa</a></td></tr>'; }).join('') :
          '<tr><td colspan="5"><div class="empty" style="padding:24px">' + ik('checkc', 'ic-lg') + '<p style="margin-top:8px">Tidak ada pembayaran menunggu.</p></div></td></tr>') +
        '</tbody></table></div></div><div class="card"><div class="card-h"><h3>Pendaftar Terbaru</h3><a class="small" href="#/admin-tenant" style="font-weight:600">Semua</a></div><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Username</th><th>Acara</th><th>Tanggal Daftar</th><th class="r">Paket</th></tr></thead><tbody>' +
        (d.tenants.length ? d.tenants.map(function (t) { return '<tr><td class="mono">@' + esc(t.username) + '</td><td>' + esc(t.nama_acara) + '</td><td class="small">' + tglPendek(t.created_at) + '</td><td class="r">' + chipPaket(t.paket) + '</td></tr>'; }).join('') :
          '<tr><td colspan="4"><div class="empty" style="padding:24px"><p>Belum ada pendaftar.</p></div></td></tr>') +
        '</tbody></table></div></div></div>';
      Shell.badge();
    });
  }
});

/* ---------------- TENANT ---------------- */
Router.daftar('admin-tenant', {
  akses: 'a', shell: 'admin', judul: 'Daftar Tenant', kerangka: 'tabel',
  muat: function () { return [['admin.tenants', {}]]; },
  render: function (ctx) {
    var self = this, st = HST.atenant = HST.atenant || { q: '', paket: '', status: '', hal: 1 };
    return Q('admin.tenants', {}).then(function (list) {
      if (ctx.basi()) return;
      ctx.list = list;
      ctx.el.innerHTML = '<div class="alert a-ok" style="margin-bottom:16px">' + ik('shield') + '<span>Demi privasi, data tamu dan nominal amplop tenant tidak ditampilkan.</span></div>' +
        '<div class="filter-bar"><div class="search">' + ik('search') + '<input class="in" id="at-q" type="search" placeholder="Cari username / acara…" value="' + esc(st.q) + '"></div>' +
        '<select class="sel" id="at-paket"><option value="">Paket: Semua</option><option value="PRO"' + (st.paket === 'PRO' ? ' selected' : '') + '>PRO</option><option value="GRATIS"' + (st.paket === 'GRATIS' ? ' selected' : '') + '>GRATIS</option></select>' +
        '<select class="sel" id="at-status"><option value="">Status: Semua</option><option value="AKTIF"' + (st.status === 'AKTIF' ? ' selected' : '') + '>AKTIF</option><option value="DIBLOKIR"' + (st.status === 'DIBLOKIR' ? ' selected' : '') + '>DIBLOKIR</option></select>' +
        '<button class="btn btn-sec" id="at-ref" title="Segarkan">' + ik('refresh', 'ic-sm') + '</button></div><div class="card" id="at-box"></div>';
      var ulang = function () { st.hal = 1; self.isi(ctx); };
      $('#at-q', ctx.el).addEventListener('input', function (e) { st.q = e.target.value; ulang(); });
      $('#at-paket', ctx.el).addEventListener('change', function (e) { st.paket = e.target.value; ulang(); });
      $('#at-status', ctx.el).addEventListener('change', function (e) { st.status = e.target.value; ulang(); });
      $('#at-ref', ctx.el).addEventListener('click', function () { Data.ambil('admin.tenants', {}, { paksa: true }).then(function () { Router.muatUlang(); }); });
      ctx.on('click', '[data-pg]', function (e, b) { st.hal = +b.dataset.pg; self.isi(ctx); });
      ctx.on('click', '[data-menu]', function (e, b) { self.menu(ctx, b); });
      self.isi(ctx);
    });
  },
  isi: function (ctx) {
    var st = HST.atenant, q = normal(st.q);
    var a = ctx.list.filter(function (t) {
      return (!q || normal(t.username).indexOf(q) >= 0 || normal(t.nama_acara).indexOf(q) >= 0 || normal(t.nama_tuan_rumah).indexOf(q) >= 0) &&
        (!st.paket || t.paket === st.paket) && (!st.status || t.status === st.status);
    });
    var per = 20, hal = Math.min(st.hal, Math.max(1, Math.ceil(a.length / per))), s = a.slice((hal - 1) * per, hal * per);
    var box = $('#at-box', ctx.el);
    if (!a.length) { box.innerHTML = '<div class="empty">' + ilustrasi('kosong') + '<h4>Tidak ada tenant</h4><p>Coba ubah kata kunci atau filter.</p></div>'; return; }
    var menuBtn = function (t) { return '<button class="btn-ic" data-menu="' + t.id + '" aria-label="Aksi">' + ik('dots') + '</button>'; };
    box.innerHTML = '<div class="tbl-wrap tbl-tenant"><table class="tbl"><thead><tr><th>Username</th><th>Nama Acara</th><th>Tuan Rumah</th><th>Tgl Acara</th><th>No. WA</th><th>Paket</th><th>Status</th><th class="r">Jumlah Tamu</th><th>Tgl Daftar</th><th class="r">Aksi</th></tr></thead><tbody>' +
      s.map(function (t) {
        return '<tr><td class="mono">' + esc(t.username) + '</td><td>' + esc(t.nama_acara) + '</td><td>' + esc(t.nama_tuan_rumah) + '</td><td class="small">' + tglPendek(t.tanggal_acara) + '</td>' +
          '<td class="mono small"><a href="' + waLink(t.no_wa) + '" target="_blank" rel="noopener">' + noWa(t.no_wa) + '</a></td><td>' + chipPaket(t.paket) + '</td><td>' + chipStatus(t.status) + '</td><td class="r mono">' + angka(t.jumlah_tamu) + '</td><td class="small">' + tglPendek(t.created_at) + '</td><td class="r">' + menuBtn(t) + '</td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="tcards">' + s.map(function (t) {
        return '<div class="tcard"><div style="display:flex;justify-content:space-between;gap:8px"><div style="min-width:0"><div class="mono small">' + esc(t.username) + '</div><div style="font-weight:600">' + esc(t.nama_acara) + '</div><div class="small muted">' + esc(t.nama_tuan_rumah) + '</div></div>' + menuBtn(t) + '</div>' +
          '<div style="display:flex;gap:6px;align-items:center;margin-top:10px">' + chipPaket(t.paket) + chipStatus(t.status) + '<span class="mono small muted" style="margin-left:auto">' + angka(t.jumlah_tamu) + ' tamu</span></div>' +
          '<div style="display:flex;justify-content:space-between;border-top:1px solid var(--line);margin-top:10px;padding-top:8px" class="small muted"><span>' + tglPendek(t.tanggal_acara) + '</span><a class="mono" href="' + waLink(t.no_wa) + '" target="_blank" rel="noopener">' + noWa(t.no_wa) + '</a></div></div>';
      }).join('') + '</div>' + pager(a.length, hal, per);
  },
  menu: function (ctx, b) {
    var t = ctx.list.find(function (x) { return x.id === b.dataset.menu; }); if (!t) return;
    UI.menu(b, [
      { teks: 'Reset Password', ikon: 'key', aksi: function () { resetPwTenant(t); } },
      t.status === 'AKTIF' ? { teks: 'Blokir', ikon: 'ban', aksi: function () { statusTenant(t, 'DIBLOKIR'); } } : { teks: 'Aktifkan', ikon: 'checkc', aksi: function () { statusTenant(t, 'AKTIF'); } },
      { teks: 'Hapus', ikon: 'trash', bad: true, aksi: function () { hapusTenant(t); } }
    ]);
  }
});
function pager(n, hal, per) {
  var jml = Math.max(1, Math.ceil(n / per)), b = [];
  var dari = Math.max(1, Math.min(hal - 2, jml - 4)), ke = Math.min(jml, dari + 4);
  for (var i = dari; i <= ke; i++) b.push('<button data-pg="' + i + '" class="' + (i === hal ? 'on' : '') + '">' + i + '</button>');
  return '<div class="pager"><span>Menampilkan ' + ((hal - 1) * per + 1) + '–' + Math.min(n, hal * per) + ' dari ' + angka(n) + '</span><div class="pg"><button data-pg="' + (hal - 1) + '"' + (hal <= 1 ? ' disabled' : '') + ' aria-label="Sebelumnya">‹</button>' + b.join('') + '<button data-pg="' + (hal + 1) + '"' + (hal >= jml ? ' disabled' : '') + ' aria-label="Berikutnya">›</button></div></div>';
}
function resetPwTenant(t) {
  UI.konfirmasi({ judul: 'Reset password @' + esc(t.username) + '?', isi: 'Pastikan Anda sudah memverifikasi pemilik akun (nama acara, tuan rumah, dan nomor WhatsApp). Semua perangkat tenant akan keluar otomatis.', ya: 'Reset Password', ikon: { n: 'key', warna: '#8A6D14', latar: '#F7EFD6' } }).then(function (y) {
    if (!y) return;
    T('admin.reset', { id: t.id }).then(function (r) {
      var pesan = 'Assalamualaikum, password akun Hajatan.ID Anda (' + r.username + ' · ' + r.nama_acara + ') telah diatur ulang.\nPassword sementara: ' + r.password + '\nSilakan masuk lalu buat password baru.';
      UI.modal({
        judul: 'Password Sementara Dibuat', sub: 'Untuk tenant <span class="mono">' + esc(r.username) + '</span>',
        isi: '<div class="pw-box"><span>' + esc(r.password) + '</span><button class="btn btn-sec btn-sm" data-cp>' + ik('copy', 'ic-sm') + 'Salin</button></div><p class="xs muted">' + ik('info', 'ic-sm') + ' Hanya ditampilkan sekali. Tenant wajib membuat password baru saat masuk.</p>',
        buka: function (el) { $('[data-cp]', el).onclick = function () { salin(r.password); }; },
        tombol: [{ teks: 'Tutup' }, { teks: ik('msg', 'ic-sm') + 'Kirim via WhatsApp', kelas: 'btn-pri', aksi: function () { window.open(waLink(r.no_wa, pesan), '_blank', 'noopener'); return false; } }]
      });
    }).catch(function (er) { UI.toast(er.message, 'err'); });
  });
}
function statusTenant(t, status) {
  var blokir = status === 'DIBLOKIR';
  UI.konfirmasi({ judul: (blokir ? 'Blokir' : 'Aktifkan') + ' @' + esc(t.username) + '?', isi: blokir ? 'Tenant tidak bisa masuk dan semua perangkatnya keluar otomatis.' : 'Tenant dapat masuk kembali.', ya: blokir ? 'Blokir' : 'Aktifkan', kelasYa: blokir ? 'btn-bad' : 'btn-pri', ikon: blokir ? { n: 'ban', warna: '#B42318', latar: '#FDECEA' } : { n: 'checkc', warna: '#1E7B4F', latar: '#E3F3EA' } }).then(function (y) {
    if (!y) return;
    T('admin.setStatus', { id: t.id, status: status }, { sesudah: [['admin.tenants', {}]] }).then(function () { UI.toast('Status @' + t.username + ' diperbarui', 'ok'); Router.muatUlang(); }).catch(function (er) { UI.toast(er.message, 'err'); });
  });
}
function hapusTenant(t) {
  UI.modal({
    judul: 'Hapus Tenant Permanen?', ikon: { n: 'alert', warna: '#B42318', latar: '#FDECEA' },
    isi: '<p class="muted" style="margin-bottom:16px">Tindakan ini tidak dapat dibatalkan. Akun <b class="mono">' + esc(t.username) + '</b> beserta seluruh data tamunya akan dihapus.</p><form id="f-hps"><div class="field" style="margin-bottom:0"><label>Ketik <b class="mono" style="color:var(--bad)">' + esc(t.username) + '</b> untuk konfirmasi</label><input class="in mono" name="konfirmasi" autocomplete="off" autocapitalize="none" placeholder="' + esc(t.username) + '"></div></form>',
    buka: function (el) {
      var inp = $('[name=konfirmasi]', el), btn = $('.mdl-f .btn-bad', el); btn.disabled = true;
      inp.addEventListener('input', function () { btn.disabled = inp.value !== t.username; });
      $('#f-hps', el).addEventListener('submit', function (e) { e.preventDefault(); if (!btn.disabled) btn.click(); });
    },
    tombol: [{ teks: 'Batal' }, {
      teks: 'Hapus Permanen', kelas: 'btn-bad', aksi: function (tutup, el, btn) {
        UI.sibuk(btn, true);
        return T('admin.deleteTenant', { id: t.id, konfirmasi: $('[name=konfirmasi]', el).value }, { sesudah: [['admin.tenants', {}], ['admin.dash', {}]] })
          .then(function () { tutup(); UI.toast('Tenant @' + t.username + ' dihapus', 'ok'); Router.muatUlang(); })
          .catch(function (er) { UI.sibuk(btn, false); UI.toast(er.message, 'err'); });
      }
    }]
  });
}

/* ---------------- PEMBAYARAN (split review) ---------------- */
Router.daftar('admin-bayar', {
  akses: 'a', shell: 'admin', judul: 'Pembayaran', kerangka: 'tabel',
  muat: function () { return [['admin.payments', {}]]; },
  render: function (ctx) {
    var self = this, st = HST.abayar = HST.abayar || { tab: 'MENUNGGU', id: '' };
    if (ctx.q.id) { st.id = ctx.q.id; st.tab = 'MENUNGGU'; }
    return Q('admin.payments', {}).then(function (list) {
      if (ctx.basi()) return;
      var n = { MENUNGGU: 0, DISETUJUI: 0, DITOLAK: 0 };
      list.forEach(function (p) { n[p.status]++; });
      var a = list.filter(function (p) { return p.status === st.tab; });
      if (!a.some(function (p) { return p.id === st.id; })) st.id = a[0] ? a[0].id : '';
      var pil = a.find(function (p) { return p.id === st.id; });
      ctx.el.innerHTML = '<div class="seg">' + [['MENUNGGU', 'Menunggu'], ['DISETUJUI', 'Disetujui'], ['DITOLAK', 'Ditolak']].map(function (x) { return '<button data-tab="' + x[0] + '" class="' + (st.tab === x[0] ? 'on' : '') + '">' + x[1] + ' (' + n[x[0]] + ')</button>'; }).join('') + '</div>' +
        (a.length ? '<div class="split"><div><p class="xs muted" style="letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px">' + (st.tab === 'MENUNGGU' ? 'Antrean verifikasi' : 'Riwayat') + ' · ' + a.length + ' item</p><div class="qlist">' +
          a.map(function (p) { return '<button class="qi' + (p.id === st.id ? ' on' : '') + '" data-pil="' + p.id + '"><div class="qh"><span class="mono">@' + esc(p.username) + '</span>' + chipBayar(p.status) + '</div><div class="qn">' + esc(p.nama_acara) + '</div><div class="qf"><b class="mono">' + rp(p.nominal) + '</b><span class="mono xs muted">' + tglJam(p.created_at) + '</span></div></button>'; }).join('') +
          '</div></div><div class="card card-p" id="ab-detail"></div></div>' :
          '<div class="card"><div class="empty">' + ik('checkc', 'ic-lg') + '<h4 style="margin-top:10px">' + (st.tab === 'MENUNGGU' ? 'Tidak ada pembayaran menunggu' : 'Belum ada data') + '</h4><p>Pengajuan baru akan muncul di sini.</p></div></div>');
      ctx.on('click', '[data-tab]', function (e, b) { st.tab = b.dataset.tab; st.id = ''; Router.segarkanDiam(); });
      ctx.on('click', '[data-pil]', function (e, b) { st.id = b.dataset.pil; Router.segarkanDiam(); });
      if (pil) self.detail(ctx, pil);
      Shell.badge();
    });
  },
  detail: function (ctx, p) {
    var box = $('#ab-detail', ctx.el);
    box.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;border-bottom:1px solid var(--line);padding-bottom:14px;margin-bottom:16px"><h3 style="font-size:22px">Detail Bukti Transfer</h3>' + chipBayar(p.status) + '</div>' +
      '<div class="viewer" id="ab-view"><div class="sk" style="position:absolute;inset:0;border-radius:12px;opacity:.15"></div><span style="color:#ddd;position:relative" class="small">Memuat bukti…</span></div>' +
      '<div class="meta-grid"><div><div class="ml">Username</div><div class="mv mono">@' + esc(p.username) + '</div></div><div><div class="ml">Nama Acara</div><div class="mv">' + esc(p.nama_acara) + '</div></div>' +
      '<div><div class="ml">Nominal (cocokkan persis di mutasi)</div><div class="mv mono" style="font-size:18px;color:var(--em-d)">' + rp(p.nominal) + '</div></div><div><div class="ml">Nama Pengirim</div><div class="mv">' + esc(p.nama_pengirim) + '</div></div>' +
      '<div><div class="ml">Metode / Dibayar dari</div><div class="mv">' + (/^QRIS/.test(p.bank_pengirim) ? '<span class="chip c-info" style="margin-right:6px">QRIS</span>' + esc(String(p.bank_pengirim).replace(/^QRIS( · )?/, '') || '-') : esc(p.bank_pengirim)) + '</div></div><div><div class="ml">Waktu Pengajuan</div><div class="mv mono">' + tglJam(p.created_at) + '</div></div>' +
      (p.status === 'DITOLAK' ? '<div style="grid-column:1/-1"><div class="ml">Alasan Penolakan</div><div class="mv">' + esc(p.catatan_admin) + '</div></div>' : '') + '</div>' +
      (p.status === 'MENUNGGU' ? '<div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn-pri btn-lg" style="flex:3;min-width:200px" data-ok>' + ik('checkc') + 'SETUJUI → Jadikan PRO</button><button class="btn btn-bad-out btn-lg" style="flex:1;min-width:120px" data-no>TOLAK</button></div>' : '');
    Q('admin.bukti', { id: p.id }, { ttl: 864e5 }).then(function (b) {
      var v = $('#ab-view', ctx.el); if (!v || ctx.basi()) return;
      var url = 'data:' + b.mime + ';base64,' + b.data;
      if (b.mime === 'application/pdf') v.innerHTML = '<div class="pdf-note">' + ik('file', 'ic-lg') + '<p style="margin:10px 0 14px">Bukti berupa PDF</p><button class="btn btn-gold" data-buka>Buka PDF</button></div>';
      else v.innerHTML = '<img alt="Bukti transfer" src="' + url + '"><button class="btn btn-sec btn-sm zoom" data-buka>' + ik('zoom', 'ic-sm') + 'Perbesar</button>';
      $('[data-buka]', v).onclick = function () { bukaDataUrl(b.mime, b.data); };
    }).catch(function (er) { var v = $('#ab-view', ctx.el); if (v) v.innerHTML = '<div class="pdf-note">' + ik('alert') + '<p>' + esc(er.message) + '</p></div>'; });
    var ok = $('[data-ok]', box), no = $('[data-no]', box);
    if (ok) ok.onclick = function () {
      UI.konfirmasi({ judul: 'Setujui pembayaran @' + esc(p.username) + '?', isi: 'Cek 3 hal di mutasi rekening / aplikasi merchant (bukan hanya screenshot): nominal persis <b>' + rp(p.nominal) + '</b>, waktu transaksi, dan dana benar-benar masuk. Akun akan langsung menjadi PRO.', ya: 'Setujui', ikon: { n: 'checkc', warna: '#1E7B4F', latar: '#E3F3EA' } }).then(function (y) {
        if (!y) return;
        UI.sibuk(ok, true);
        T('admin.verify', { id: p.id, approve: true }, { sesudah: [['admin.payments', {}], ['admin.dash', {}]] })
          .then(function () { UI.toast('@' + p.username + ' kini PRO', 'ok'); HST.abayar.id = ''; Router.muatUlang(); })
          .catch(function (er) { UI.sibuk(ok, false); UI.toast(er.message, 'err'); });
      });
    };
    if (no) no.onclick = function () {
      UI.modal({
        judul: 'Tolak Pembayaran', sub: 'Pengajuan dari <b>@' + esc(p.username) + '</b> akan ditolak.',
        isi: '<form id="f-tolak"><div class="field" style="margin-bottom:0"><label>Alasan penolakan (wajib)</label><textarea class="ta" name="catatan" maxlength="200" placeholder="Contoh: Bukti transfer buram atau nominal tidak sesuai…"></textarea></div></form>',
        tombol: [{ teks: 'Batal' }, {
          teks: 'Kirim Penolakan', kelas: 'btn-bad', aksi: function (tutup, el, btn) {
            var f = $('#f-tolak', el), c = $('[name=catatan]', f).value.trim();
            if (c.length < 3) { UI.galat(f, { fields: { catatan: 'Alasan penolakan wajib diisi.' } }); return false; }
            UI.sibuk(btn, true);
            return T('admin.verify', { id: p.id, approve: false, catatan: c }, { sesudah: [['admin.payments', {}], ['admin.dash', {}]] })
              .then(function () { tutup(); UI.toast('Pengajuan ditolak', 'ok'); HST.abayar.id = ''; Router.muatUlang(); })
              .catch(function (er) { UI.sibuk(btn, false); UI.galat(f, er); });
          }
        }]
      });
    };
  }
});
function bukaDataUrl(mime, b64) {
  try {
    var bin = atob(b64), u = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([u], { type: mime }));
    window.open(url, '_blank', 'noopener');
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  } catch (e) { UI.toast('Tidak dapat membuka berkas.', 'err'); }
}

/* ---------------- PENGATURAN ---------------- */
Router.daftar('admin-setelan', {
  akses: 'a', shell: 'admin', judul: 'Pengaturan', kerangka: 'kartu',
  muat: function () { return [['admin.settings', {}]]; },
  render: function (ctx) {
    var mesin = muatSkrip('js/qris.js?v=' + (CFG.VERSI || '1')).catch(function () { return null; });
    return Promise.all([Q('admin.settings', {}), mesin]).then(function (hasil) {
      var s = hasil[0];
      if (ctx.basi()) return;
      var wa = String(s.wa_admin || '').replace(/^62/, '');
      ctx.el.innerHTML = '<form id="f-set" novalidate style="max-width:1040px">' +
        '<div class="card set-card"><div class="sh"><span class="si">' + ik('award') + '</span><h3>Paket Pro</h3></div><div class="g2">' +
        '<div class="field"><label>Biaya Upgrade Pro (Rp)</label><div class="grp"><span class="add">Rp</span><input class="in mono" name="biaya_pro" inputmode="numeric" value="' + angka(s.biaya_pro) + '"></div></div>' +
        '<div class="field"><label>Batas Tamu Gratis</label><div class="grp"><input class="in mono" name="batas_gratis" inputmode="numeric" value="' + esc(s.batas_gratis) + '"><span class="add r">Tamu</span></div></div></div>' +
        '<p class="small muted">' + ik('info', 'ic-sm') + ' Perubahan biaya berlaku untuk pengajuan baru.</p></div>' +
        '<div class="card set-card"><div class="sh"><span class="si">' + ik('bank') + '</span><h3>Rekening Tujuan</h3></div><div class="g2">' +
        '<div class="field"><label>Nama Bank</label><input class="in" name="nama_bank" value="' + esc(s.nama_bank) + '"></div>' +
        '<div class="field"><label>Nomor Rekening</label><input class="in mono" name="no_rekening" value="' + esc(s.no_rekening) + '"></div></div>' +
        '<div class="field"><label>Atas Nama</label><input class="in" name="atas_nama" value="' + esc(s.atas_nama) + '"></div></div>' +
        '<div class="card set-card"><div class="sh"><span class="si">' + ik('grid') + '</span><h3>QRIS Dinamis</h3><span class="chip ' + (s.qris_statis ? 'c-ok' : 'c-mut') + '" style="margin-left:auto">' + (s.qris_statis ? 'Aktif' : 'Nonaktif') + '</span></div>' +
        '<div class="qris-adm"><div><div class="field"><label>Teks QRIS Statis resmi milik usaha Anda</label><textarea class="ta mono" name="qris_statis" rows="4" spellcheck="false" placeholder="00020101021126…6304XXXX">' + esc(s.qris_statis || '') + '</textarea>' +
        '<span class="help">Tempel hasil scan QRIS Statis (teks diawali <span class="mono">000201</span>). Kosongkan untuk menonaktifkan QRIS — tenant hanya melihat transfer bank.</span></div>' +
        '<div style="display:flex;gap:10px;flex-wrap:wrap;margin:-4px 0 14px"><label class="btn btn-sec btn-sm" style="cursor:pointer">' + ik('upload', 'ic-sm') + 'Baca dari gambar QRIS<input type="file" accept="image/*" data-baca-qr class="sr"></label><button type="button" class="btn btn-ghost btn-sm" data-hapus-qr>' + ik('x', 'ic-sm') + 'Kosongkan</button></div>' +
        '<div id="qr-info"></div>' +
        '<label class="chk" style="margin-top:14px"><input type="checkbox" name="kode_unik"' + (s.kode_unik ? ' checked' : '') + '> <span>Tambahkan <b>kode unik Rp 1–499</b> ke nominal tiap tenant (mis. Rp ' + angka(s.biaya_pro) + ' → Rp ' + angka(s.biaya_pro + 123) + ') agar setiap pembayaran mudah dicocokkan dengan mutasi.</span></label></div>' +
        '<div class="qprev" id="qr-prev"></div></div></div>' +
        '<div class="card set-card"><div class="sh"><span class="si">' + ik('head') + '</span><h3>Kontak Admin</h3></div>' +
        '<div class="field" style="max-width:520px"><label>Nomor WhatsApp Admin</label><div class="grp"><span class="add">+62</span><input class="in mono" name="wa_admin" inputmode="tel" value="' + esc(wa) + '"></div><span class="help">Digunakan untuk konfirmasi pembayaran dan bantuan lupa password tenant.</span></div></div>' +
        '<div class="sticky-act"><span class="small muted">Tersimpan di Google Sheets (tab Settings)</span><span class="sp"></span><button type="button" class="btn btn-sec" data-batal>Batal</button><button class="btn btn-pri" type="submit">Simpan Pengaturan</button></div></form>';
      var f = $('#f-set', ctx.el);
      UI.rupiahInput($('[name=biaya_pro]', f));
      var ta = $('[name=qris_statis]', f);
      var cekQris = function () {
        var info = $('#qr-info', ctx.el), prev = $('#qr-prev', ctx.el), v = ta.value.trim();
        if (!window.QRIS) { info.innerHTML = ''; prev.innerHTML = ''; return; }
        if (!v) { info.innerHTML = '<div class="alert a-info">' + ik('info') + '<span>QRIS belum diatur. Tenant membayar lewat transfer bank.</span></div>'; prev.innerHTML = '<p class="small muted" style="padding:30px 6px">Pratinjau QR uji muncul di sini.</p>'; return; }
        var i = QRIS.info(v);
        if (!i.ok) { info.innerHTML = '<div class="alert a-bad">' + ik('alertc') + '<span>' + esc(i.pesan) + '</span></div>'; prev.innerHTML = ''; return; }
        info.innerHTML = '<div class="alert a-ok">' + ik('checkc') + '<span><b>QRIS valid</b> · Merchant: <b>' + esc(i.nama) + '</b>' + (i.kota ? ' · ' + esc(i.kota) : '') + (i.nmid ? '<br><span class="mono xs">NMID ' + esc(i.nmid) + '</span>' : '') +
          (i.jenis === 'dinamis' ? '<br><span class="xs">Catatan: yang ditempel QRIS dinamis bernominal; nominalnya akan diganti otomatis.</span>' : '') + '</span></div>';
        prev.innerHTML = '';
        try { prev.appendChild(QRIS.kanvas(QRIS.keDinamis(v, 1000), 220)); } catch (e) { }
        prev.insertAdjacentHTML('beforeend', '<p class="xs" style="margin-top:8px"><b>QR uji Rp 1.000</b><br><span class="muted">Scan dengan HP: pastikan nama merchant &amp; rekening tujuan milik Anda. Tidak perlu dibayar.</span></p>');
      };
      ta.addEventListener('input', debounce(cekQris, 150));
      $('[data-hapus-qr]', f).onclick = function () { ta.value = ''; cekQris(); };
      $('[data-baca-qr]', f).addEventListener('change', function (e) {
        var file = e.target.files[0]; if (!file || !window.QRIS) return;
        QRIS.bacaGambar(file).then(function (teks) { ta.value = teks; cekQris(); UI.toast('QRIS terbaca dari gambar', 'ok'); })
          .catch(function (er) { UI.toast(er.message, 'warn'); });
        e.target.value = '';
      });
      cekQris();
      $('[data-batal]', f).onclick = function () { Router.segarkanDiam(); };
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var d = UI.dataForm(f), btn = $('[type=submit]', f);
        UI.sibuk(btn, true, 'Menyimpan…');
        d.kode_unik = d.kode_unik ? '1' : '0';
        T('admin.saveSettings', d, { sesudah: [['admin.settings', {}]] }).then(function (baru) {
          if (Sesi.set) Object.assign(Sesi.set, baru);
          UI.toast('Pengaturan tersimpan', 'ok'); Router.segarkanDiam();
        }).catch(function (er) { UI.sibuk(btn, false); UI.galat(f, er); });
      });
    });
  }
});

/* ---------------- GANTI PASSWORD ADMIN ---------------- */
Router.daftar('admin-password', {
  akses: 'a', shell: 'admin', judul: 'Ganti Password', kerangka: false,
  render: function (ctx) {
    ctx.el.innerHTML = '<div class="card set-card" style="max-width:520px"><div class="sh"><span class="si">' + ik('lockrot') + '</span><h3>Ganti Password</h3></div><form id="f-apw" novalidate>' +
      '<div class="field"><label>Password Lama</label>' + UI.pw('lama', 'Password saat ini') + '</div><div class="field"><label>Password Baru</label>' + UI.pw('baru', 'Minimal 6 karakter', 'new-password') + '</div>' +
      '<div class="field"><label>Ulangi Password Baru</label>' + UI.pw('baru2', 'Ketik ulang password baru', 'new-password') + '</div><button class="btn btn-pri" type="submit">Simpan Password</button></form></div>';
    var f = $('#f-apw', ctx.el); UI.pasangMata(f);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = UI.dataForm(f), fe = {};
      if (!d.lama) fe.lama = 'Password lama wajib diisi.';
      if (d.baru.length < 6) fe.baru = 'Password minimal 6 karakter.'; else if (d.baru !== d.baru2) fe.baru2 = 'Password tidak sama.';
      if (Object.keys(fe).length) return UI.galat(f, { fields: fe });
      var btn = $('[type=submit]', f); UI.sibuk(btn, true);
      T('auth.changePw', { lama: d.lama, baru: d.baru }).then(function () { UI.sibuk(btn, false); f.reset(); UI.toast('Password berhasil diganti', 'ok'); })
        .catch(function (er) { UI.sibuk(btn, false); UI.galat(f, er); });
    });
  }
});
