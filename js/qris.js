/* ============================================================================
   HAJATAN.ID — qris.js (dimuat hanya saat dibutuhkan)
   1) Mesin QRIS Dinamis: QRIS Statis resmi → QRIS Dinamis bernominal (EMVCo TLV + CRC16-CCITT-FALSE)
   2) Pembuat gambar QR Code sendiri (byte mode, koreksi galat M, versi 1–20) — tanpa CDN
   Uang yang dibayar masuk 100% ke rekening pemilik QRIS Statis.
   ============================================================================ */
'use strict';
var QRIS = (function () {
  /* ---------- EMVCo ---------- */
  function crc16(str) {
    var crc = 0xFFFF;
    for (var i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (var j = 0; j < 8; j++) crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) & 0xFFFF : (crc << 1) & 0xFFFF;
    }
    return ('000' + crc.toString(16).toUpperCase()).slice(-4);
  }
  function parseTLV(raw) {
    var out = [], i = 0;
    while (i + 4 <= raw.length) {
      var tag = raw.slice(i, i + 2), len = parseInt(raw.slice(i + 2, i + 4), 10);
      if (!/^\d{2}$/.test(tag) || isNaN(len) || i + 4 + len > raw.length) return null;
      out.push({ tag: tag, val: raw.slice(i + 4, i + 4 + len) });
      i += 4 + len;
    }
    return i === raw.length ? out : null;
  }
  function bersih(s) { return String(s || '').replace(/[\r\n\t]+/g, '').trim(); }
  function crcValid(q) { q = bersih(q); return q.length > 12 && q.slice(-8, -4) === '6304' && crc16(q.slice(0, -4)) === q.slice(-4).toUpperCase(); }
  /* Baca isi QRIS → { ok, pesan, nama, kota, nmid, jenis, nominal } */
  function info(q) {
    q = bersih(q);
    if (!q) return { ok: false, pesan: 'Teks QRIS masih kosong.' };
    if (q.indexOf('000201') !== 0) return { ok: false, pesan: 'Bukan teks QRIS: harus diawali 000201.' };
    if (!crcValid(q)) return { ok: false, pesan: 'Checksum (CRC) tidak cocok — teks QRIS terpotong atau salah salin.' };
    var t = parseTLV(q.slice(0, -8));
    if (!t) return { ok: false, pesan: 'Struktur QRIS rusak (format TLV tidak valid).' };
    var m = {}; t.forEach(function (x) { m[x.tag] = x.val; });
    if (m['53'] && m['53'] !== '360') return { ok: false, pesan: 'Mata uang QRIS bukan Rupiah.' };
    if (!m['59']) return { ok: false, pesan: 'Nama merchant (Tag 59) tidak ditemukan.' };
    var nmid = '';
    if (m['51']) { var s = parseTLV(m['51']); if (s) s.forEach(function (x) { if (x.tag === '02') nmid = x.val; }); }
    return { ok: true, nama: m['59'], kota: m['60'] || '', nmid: nmid, jenis: m['01'] === '12' ? 'dinamis' : 'statis', nominal: m['54'] ? +m['54'] : 0 };
  }
  /* QRIS Statis (atau dinamis lama) → QRIS Dinamis dengan nominal terkunci */
  function keDinamis(q, nominal) {
    q = bersih(q); nominal = Math.round(+nominal || 0);
    if (!crcValid(q) || nominal <= 0) return null;
    var t = parseTLV(q.slice(0, -8)); if (!t) return null;
    var hasil = [], ada01 = false, ada54 = false;
    t.forEach(function (x) {
      if (x.tag === '01') { hasil.push({ tag: '01', val: '12' }); ada01 = true; }
      else if (x.tag === '54') return;                                   // buang nominal lama
      else if (x.tag === '58' && !ada54) { hasil.push({ tag: '54', val: String(nominal) }); ada54 = true; hasil.push(x); }
      else hasil.push(x);
    });
    if (!ada01) hasil.splice(1, 0, { tag: '01', val: '12' });
    if (!ada54) hasil.push({ tag: '54', val: String(nominal) });
    var s = hasil.map(function (x) { return x.tag + ('0' + x.val.length).slice(-2) + x.val; }).join('') + '6304';
    return s + crc16(s);
  }

  /* ---------- QR Code encoder (ISO/IEC 18004, level M) ---------- */
  var RS_M = [[1, 26, 16], [1, 44, 28], [1, 70, 44], [2, 50, 32], [2, 67, 43], [4, 43, 27], [4, 49, 31], [2, 60, 38, 2, 61, 39], [3, 58, 36, 2, 59, 37], [4, 69, 43, 1, 70, 44],
    [1, 80, 50, 4, 81, 51], [6, 58, 36, 2, 59, 37], [8, 59, 37, 1, 60, 38], [4, 64, 40, 5, 65, 41], [5, 65, 41, 5, 66, 42], [7, 73, 45, 3, 74, 46], [10, 74, 46, 1, 75, 47], [9, 69, 43, 4, 70, 44], [3, 70, 44, 11, 71, 45], [3, 67, 41, 13, 68, 42]];
  var ALIGN = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78], [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90]];
  function gfMul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; }
  function rsDivisor(deg) {
    var r = []; for (var i = 0; i < deg - 1; i++) r.push(0); r.push(1);
    var root = 1;
    for (var k = 0; k < deg; k++) { for (var j = 0; j < r.length; j++) { r[j] = gfMul(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; } root = gfMul(root, 2); }
    return r;
  }
  function rsSisa(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= gfMul(c, f); }); });
    return r;
  }
  function blok(v) { var t = RS_M[v - 1], b = []; for (var g = 0; g < t.length; g += 3) for (var n = 0; n < t[g]; n++) b.push([t[g + 1], t[g + 2]]); return b; }
  function kapasitas(v) { return blok(v).reduce(function (s, x) { return s + x[1]; }, 0); }

  function encode(teks) {
    var bytes = Array.prototype.slice.call(new TextEncoder().encode(teks)), v = 1;
    for (; v <= 20; v++) if (4 + (v < 10 ? 8 : 16) + bytes.length * 8 <= kapasitas(v) * 8) break;
    if (v > 20) throw new Error('Teks terlalu panjang untuk QR.');
    var cap = kapasitas(v) * 8, bits = [];
    var tulis = function (val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    tulis(4, 4); tulis(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { tulis(b, 8); });
    tulis(0, Math.min(4, cap - bits.length));
    while (bits.length % 8) bits.push(0);
    for (var pad = 0xEC; bits.length < cap; pad ^= 0xEC ^ 0x11) tulis(pad, 8);
    var data = []; for (var i = 0; i < bits.length; i += 8) { var x = 0; for (var j = 0; j < 8; j++) x = (x << 1) | bits[i + j]; data.push(x); }
    // bagi blok + ECC + interleave
    var bl = blok(v), k = 0, dBlk = [], eBlk = [];
    bl.forEach(function (b) { var d = data.slice(k, k + b[1]); k += b[1]; dBlk.push(d); eBlk.push(rsSisa(d, rsDivisor(b[0] - b[1]))); });
    var akhir = [], maxD = Math.max.apply(null, dBlk.map(function (d) { return d.length; }));
    for (i = 0; i < maxD; i++) dBlk.forEach(function (d) { if (i < d.length) akhir.push(d[i]); });
    for (i = 0; i < eBlk[0].length; i++) eBlk.forEach(function (e) { akhir.push(e[i]); });
    // matriks
    var N = 17 + 4 * v, M = [], F = [];
    for (i = 0; i < N; i++) { M.push(new Array(N).fill(false)); F.push(new Array(N).fill(false)); }
    var set = function (x, y, d) { M[y][x] = !!d; F[y][x] = true; };
    for (i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [N - 4, 3], [3, N - 4]].forEach(function (c) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var xx = c[0] + dx, yy = c[1] + dy, dist = Math.max(Math.abs(dx), Math.abs(dy));
        if (xx >= 0 && xx < N && yy >= 0 && yy < N) set(xx, yy, dist !== 2 && dist !== 4);
      }
    });
    var al = ALIGN[v - 1], L = al.length;
    for (i = 0; i < L; i++) for (j = 0; j < L; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === L - 1) || (i === L - 1 && j === 0)) continue;
      for (var ay = -2; ay <= 2; ay++) for (var ax = -2; ax <= 2; ax++) set(al[i] + ax, al[j] + ay, Math.max(Math.abs(ax), Math.abs(ay)) !== 1);
    }
    var format = function (mask) {
      var d = (0 << 3) | mask, r = d;                                   // level M = 00
      for (var q = 0; q < 10; q++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var b = ((d << 10) | r) ^ 0x5412, g = function (n) { return (b >>> n) & 1; };
      for (var q2 = 0; q2 <= 5; q2++) set(8, q2, g(q2));
      set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
      for (q2 = 9; q2 < 15; q2++) set(14 - q2, 8, g(q2));
      for (q2 = 0; q2 < 8; q2++) set(N - 1 - q2, 8, g(q2));
      for (q2 = 8; q2 < 15; q2++) set(8, N - 15 + q2, g(q2));
      set(8, N - 8, 1);
    };
    format(0);
    if (v >= 7) {
      var rem = v; for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
      var vb = (v << 12) | rem;
      for (i = 0; i < 18; i++) { var bit = (vb >>> i) & 1, a = N - 11 + (i % 3), b2 = Math.floor(i / 3); set(a, b2, bit); set(b2, a, bit); }
    }
    // tempatkan data (zig-zag)
    var idx = 0;
    for (var kanan = N - 1; kanan >= 1; kanan -= 2) {
      if (kanan === 6) kanan = 5;
      for (var vert = 0; vert < N; vert++) for (j = 0; j < 2; j++) {
        var xx2 = kanan - j, naik = ((kanan + 1) & 2) === 0, yy2 = naik ? N - 1 - vert : vert;
        if (!F[yy2][xx2] && idx < akhir.length * 8) { M[yy2][xx2] = ((akhir[idx >>> 3] >>> (7 - (idx & 7))) & 1) === 1; idx++; }
      }
    }
    // pilih mask dengan penalti terkecil
    var MASK = [function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; },
      function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }];
    var terapkan = function (m) { for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (!F[y][x] && MASK[m](x, y)) M[y][x] = !M[y][x]; };
    var terbaik = 0, skorMin = Infinity;
    for (var m = 0; m < 8; m++) { terapkan(m); format(m); var s = penalti(M, N); if (s < skorMin) { skorMin = s; terbaik = m; } terapkan(m); }
    terapkan(terbaik); format(terbaik);
    return { ukuran: N, versi: v, modul: M };
  }
  function penalti(M, N) {
    var p = 0, gelap = 0, x, y;
    var baris = function (get) {
      for (var a = 0; a < N; a++) {
        var run = 1, line = [];
        for (var b = 0; b < N; b++) { var c = get(a, b); line.push(c ? 1 : 0); if (b > 0) { if (c === get(a, b - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; } }
        var s = line.join('');
        var pat = /(?=(10111010000|00001011101))/g; while (pat.exec(s)) { p += 40; pat.lastIndex++; }
      }
    };
    baris(function (a, b) { return M[a][b]; }); baris(function (a, b) { return M[b][a]; });
    for (y = 0; y < N - 1; y++) for (x = 0; x < N - 1; x++) { var c = M[y][x]; if (c === M[y][x + 1] && c === M[y + 1][x] && c === M[y + 1][x + 1]) p += 3; }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (M[y][x]) gelap++;
    var tot = N * N; p += (Math.ceil(Math.abs(gelap * 20 - tot * 10) / tot) - 1) * 10;
    return p;
  }
  /* gambar QR ke <canvas> (dengan zona tenang 4 modul) */
  function kanvas(teks, px, warna) {
    var q = encode(teks), tepi = 4, n = q.ukuran + tepi * 2, s = Math.max(2, Math.floor((px || 260) / n));
    var cv = document.createElement('canvas'); cv.width = cv.height = n * s;
    var c = cv.getContext('2d'); c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = warna || '#111111';
    for (var y = 0; y < q.ukuran; y++) for (var x = 0; x < q.ukuran; x++) if (q.modul[y][x]) c.fillRect((x + tepi) * s, (y + tepi) * s, s, s);
    return cv;
  }
  /* kartu PNG siap unduh: nama merchant + QR + nominal (untuk dibayar lewat "upload dari galeri") */
  function kartuPng(teks, judul, nominal, ket) {
    var qr = kanvas(teks, 560), W = 720, H = qr.height + 300, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    c.fillStyle = '#FAF6EE'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#1F4D3A'; c.fillRect(0, 0, W, 96);
    c.fillStyle = '#FFFFFF'; c.font = '600 34px Georgia, serif'; c.textAlign = 'center'; c.fillText('QRIS · Hajatan.ID', W / 2, 60);
    c.fillStyle = '#FFFFFF'; c.fillRect((W - qr.width) / 2 - 12, 118, qr.width + 24, qr.height + 24);
    c.drawImage(qr, (W - qr.width) / 2, 130);
    var y = 130 + qr.height + 56;
    c.fillStyle = '#2B2B2B'; c.font = '600 28px Arial, sans-serif'; c.fillText(judul || '', W / 2, y);
    c.fillStyle = '#1F4D3A'; c.font = '700 44px monospace'; c.fillText(nominal || '', W / 2, y + 58);
    c.fillStyle = '#6B6358'; c.font = '400 20px Arial, sans-serif'; c.fillText(ket || '', W / 2, y + 96);
    return cv.toDataURL('image/png');
  }
  /* baca QRIS dari foto/gambar (Chrome Android & browser yang mendukung BarcodeDetector) */
  function bacaGambar(file) {
    if (!('BarcodeDetector' in window)) return Promise.reject(new Error('Browser ini belum bisa membaca gambar QR. Tempel teks QRIS secara manual.'));
    return createImageBitmap(file).then(function (bmp) { return new window.BarcodeDetector({ formats: ['qr_code'] }).detect(bmp); })
      .then(function (r) { if (!r.length) throw new Error('QR tidak terbaca pada gambar. Coba foto yang lebih jelas.'); return r[0].rawValue; });
  }
  return { crc16: crc16, parseTLV: parseTLV, crcValid: crcValid, info: info, keDinamis: keDinamis, encode: encode, kanvas: kanvas, kartuPng: kartuPng, bacaGambar: bacaGambar };
})();
