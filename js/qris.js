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
  /* tabel standar ISO/IEC 18004: blok RS per versi 1–40 (urutan L, M, Q, H) & posisi alignment */
  var RS_ALL = [[1,26,19],[1,26,16],[1,26,13],[1,26,9],[1,44,34],[1,44,28],[1,44,22],[1,44,16],[1,70,55],[1,70,44],[2,35,17],[2,35,13],[1,100,80],[2,50,32],[2,50,24],[4,25,9],[1,134,108],[2,67,43],[2,33,15,2,34,16],[2,33,11,2,34,12],[2,86,68],[4,43,27],[4,43,19],[4,43,15],[2,98,78],[4,49,31],[2,32,14,4,33,15],[4,39,13,1,40,14],[2,121,97],[2,60,38,2,61,39],[4,40,18,2,41,19],[4,40,14,2,41,15],[2,146,116],[3,58,36,2,59,37],[4,36,16,4,37,17],[4,36,12,4,37,13],[2,86,68,2,87,69],[4,69,43,1,70,44],[6,43,19,2,44,20],[6,43,15,2,44,16],[4,101,81],[1,80,50,4,81,51],[4,50,22,4,51,23],[3,36,12,8,37,13],[2,116,92,2,117,93],[6,58,36,2,59,37],[4,46,20,6,47,21],[7,42,14,4,43,15],[4,133,107],[8,59,37,1,60,38],[8,44,20,4,45,21],[12,33,11,4,34,12],[3,145,115,1,146,116],[4,64,40,5,65,41],[11,36,16,5,37,17],[11,36,12,5,37,13],[5,109,87,1,110,88],[5,65,41,5,66,42],[5,54,24,7,55,25],[11,36,12],[5,122,98,1,123,99],[7,73,45,3,74,46],[15,43,19,2,44,20],[3,45,15,13,46,16],[1,135,107,5,136,108],[10,74,46,1,75,47],[1,50,22,15,51,23],[2,42,14,17,43,15],[5,150,120,1,151,121],[9,69,43,4,70,44],[17,50,22,1,51,23],[2,42,14,19,43,15],[3,141,113,4,142,114],[3,70,44,11,71,45],[17,47,21,4,48,22],[9,39,13,16,40,14],[3,135,107,5,136,108],[3,67,41,13,68,42],[15,54,24,5,55,25],[15,43,15,10,44,16],[4,144,116,4,145,117],[17,68,42],[17,50,22,6,51,23],[19,46,16,6,47,17],[2,139,111,7,140,112],[17,74,46],[7,54,24,16,55,25],[34,37,13],[4,151,121,5,152,122],[4,75,47,14,76,48],[11,54,24,14,55,25],[16,45,15,14,46,16],[6,147,117,4,148,118],[6,73,45,14,74,46],[11,54,24,16,55,25],[30,46,16,2,47,17],[8,132,106,4,133,107],[8,75,47,13,76,48],[7,54,24,22,55,25],[22,45,15,13,46,16],[10,142,114,2,143,115],[19,74,46,4,75,47],[28,50,22,6,51,23],[33,46,16,4,47,17],[8,152,122,4,153,123],[22,73,45,3,74,46],[8,53,23,26,54,24],[12,45,15,28,46,16],[3,147,117,10,148,118],[3,73,45,23,74,46],[4,54,24,31,55,25],[11,45,15,31,46,16],[7,146,116,7,147,117],[21,73,45,7,74,46],[1,53,23,37,54,24],[19,45,15,26,46,16],[5,145,115,10,146,116],[19,75,47,10,76,48],[15,54,24,25,55,25],[23,45,15,25,46,16],[13,145,115,3,146,116],[2,74,46,29,75,47],[42,54,24,1,55,25],[23,45,15,28,46,16],[17,145,115],[10,74,46,23,75,47],[10,54,24,35,55,25],[19,45,15,35,46,16],[17,145,115,1,146,116],[14,74,46,21,75,47],[29,54,24,19,55,25],[11,45,15,46,46,16],[13,145,115,6,146,116],[14,74,46,23,75,47],[44,54,24,7,55,25],[59,46,16,1,47,17],[12,151,121,7,152,122],[12,75,47,26,76,48],[39,54,24,14,55,25],[22,45,15,41,46,16],[6,151,121,14,152,122],[6,75,47,34,76,48],[46,54,24,10,55,25],[2,45,15,64,46,16],[17,152,122,4,153,123],[29,74,46,14,75,47],[49,54,24,10,55,25],[24,45,15,46,46,16],[4,152,122,18,153,123],[13,74,46,32,75,47],[48,54,24,14,55,25],[42,45,15,32,46,16],[20,147,117,4,148,118],[40,75,47,7,76,48],[43,54,24,22,55,25],[10,45,15,67,46,16],[19,148,118,6,149,119],[18,75,47,31,76,48],[34,54,24,34,55,25],[20,45,15,61,46,16]];
  var ALIGN = [[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50],[6,30,54],[6,32,58],[6,34,62],[6,26,46,66],[6,26,48,70],[6,26,50,74],[6,30,54,78],[6,30,56,82],[6,30,58,86],[6,34,62,90],[6,28,50,72,94],[6,26,50,74,98],[6,30,54,78,102],[6,28,54,80,106],[6,32,58,84,110],[6,30,58,86,114],[6,34,62,90,118],[6,26,50,74,98,122],[6,30,54,78,102,126],[6,26,52,78,104,130],[6,30,56,82,108,134],[6,34,60,86,112,138],[6,30,58,86,114,142],[6,34,62,90,118,146],[6,30,54,78,102,126,150],[6,24,50,76,102,128,154],[6,28,54,80,106,132,158],[6,32,58,84,110,136,162],[6,26,54,82,110,138,166],[6,30,58,86,114,142,170]];
  function rsRow(v, lv) { return RS_ALL[(v - 1) * 4 + lv]; }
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
  function blok(v, lv) { var t = rsRow(v, lv == null ? 1 : lv), b = []; for (var g = 0; g < t.length; g += 3) for (var n = 0; n < t[g]; n++) b.push([t[g + 1], t[g + 2]]); return b; }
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
  /* ---------- Pembaca QR dari gambar (tanpa pustaka luar) ----------
     binarisasi adaptif → cari 3 finder pattern → perspektif (+alignment) → sampling modul
     → format info → buka mask → Reed-Solomon (koreksi galat) → urai mode numerik/alfanumerik/byte */
  var EXP = new Array(512), LOG = new Array(256);
  (function () { var x = 1; for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11D; } for (i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; })();
  function gm(a, b) { return a && b ? EXP[LOG[a] + LOG[b]] : 0; }
  function gd(a, b) { return a ? EXP[(LOG[a] + 255 - LOG[b]) % 255] : 0; }
  function gpow(a, p) { return EXP[((LOG[a] * p) % 255 + 255) % 255]; }
  /* koreksi satu blok RS; kembalikan array terkoreksi atau null */
  function rsKoreksi(msg, nsym) {
    var n = msg.length, S = [], ada = false, i, j;
    for (j = 0; j < nsym; j++) { var y = 0, a = EXP[j % 255]; for (i = 0; i < n; i++) y = gm(y, a) ^ msg[i]; S.push(y); if (y) ada = true; }
    if (!ada) return msg;
    var C = [1], B = [1], L = 0, m = 1, b = 1;                      // Berlekamp–Massey (koef. rendah→tinggi)
    for (var k = 0; k < nsym; k++) {
      var d = S[k]; for (i = 1; i <= L; i++) d ^= gm(C[i] || 0, S[k - i]);
      if (!d) { m++; continue; }
      var coef = gd(d, b), T = C.slice();
      while (C.length < B.length + m) C.push(0);
      for (i = 0; i < B.length; i++) C[i + m] ^= gm(coef, B[i]);
      if (2 * L <= k) { L = k + 1 - L; B = T; b = d; m = 1; } else m++;
    }
    if (2 * L > nsym) return null;
    var pos = [], X = [];                                           // Chien: akar Λ di X^-1
    for (var l = 0; l < n; l++) {
      var xinv = gpow(2, -l), v = 0, pw = 1;
      for (i = 0; i < C.length; i++) { v ^= gm(C[i], pw); pw = gm(pw, xinv); }
      if (!v) { pos.push(n - 1 - l); X.push(gpow(2, l)); }
    }
    if (pos.length !== L) return null;
    var A = [];                                                     // besar galat: S_j = Σ e_k X_k^j
    for (j = 0; j < L; j++) { var row = []; for (i = 0; i < L; i++) row.push(gpow(X[i], j)); row.push(S[j]); A.push(row); }
    for (i = 0; i < L; i++) {
      var piv = i; while (piv < L && !A[piv][i]) piv++;
      if (piv === L) return null;
      var tmp = A[i]; A[i] = A[piv]; A[piv] = tmp;
      var inv = gd(1, A[i][i]); for (j = i; j <= L; j++) A[i][j] = gm(A[i][j], inv);
      for (var r = 0; r < L; r++) if (r !== i && A[r][i]) { var f = A[r][i]; for (j = i; j <= L; j++) A[r][j] ^= gm(f, A[i][j]); }
    }
    var out = msg.slice(); for (i = 0; i < L; i++) out[pos[i]] ^= A[i][L];
    for (j = 0; j < nsym; j++) { var y2 = 0, a2 = EXP[j % 255]; for (i = 0; i < n; i++) y2 = gm(y2, a2) ^ out[i]; if (y2) return null; }
    return out;
  }
  function binerAdaptif(g, w, h) {
    var W = w + 1, I = new Float64Array(W * (h + 1)), x, y;
    for (y = 0; y < h; y++) { var rs = 0; for (x = 0; x < w; x++) { rs += g[y * w + x]; I[(y + 1) * W + x + 1] = I[y * W + x + 1] + rs; } }
    var r = Math.max(6, Math.round(Math.min(w, h) / 14)), out = new Uint8Array(w * h);
    for (y = 0; y < h; y++) {
      var y0 = Math.max(0, y - r), y1 = Math.min(h - 1, y + r);
      for (x = 0; x < w; x++) {
        var x0 = Math.max(0, x - r), x1 = Math.min(w - 1, x + r);
        var sum = I[(y1 + 1) * W + x1 + 1] - I[y0 * W + x1 + 1] - I[(y1 + 1) * W + x0] + I[y0 * W + x0];
        var mean = sum / ((x1 - x0 + 1) * (y1 - y0 + 1));
        out[y * w + x] = g[y * w + x] < mean - 6 ? 1 : 0;
      }
    }
    return out;
  }
  function binerOtsu(g) {
    var hist = new Array(256).fill(0), n = g.length, i;
    for (i = 0; i < n; i++) hist[g[i]]++;
    var sum = 0; for (i = 0; i < 256; i++) sum += i * hist[i];
    var sB = 0, wB = 0, best = 0, t = 128;
    for (i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; var wF = n - wB; if (!wF) break; sB += i * hist[i]; var mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; t = i; } }
    var out = new Uint8Array(n); for (i = 0; i < n; i++) out[i] = g[i] <= t ? 1 : 0;
    return out;
  }
  function rasio(c, toleran) {
    var t = c[0] + c[1] + c[2] + c[3] + c[4]; if (t < 7) return false;
    for (var i = 0; i < 5; i++) if (!c[i]) return false;
    var m = t / 7, v = m * (toleran || 0.5);
    return Math.abs(m - c[0]) < v && Math.abs(m - c[1]) < v && Math.abs(3 * m - c[2]) < 3 * v && Math.abs(m - c[3]) < v && Math.abs(m - c[4]) < v;
  }
  function silang(get, c, n, maks) {
    var s = [0, 0, 0, 0, 0], i = Math.round(c);
    if (i < 0 || i >= n || !get(i)) return null;
    while (i >= 0 && get(i)) { s[2]++; i--; } if (i < 0) return null;
    while (i >= 0 && !get(i) && s[1] <= maks) { s[1]++; i--; } if (i < 0 || s[1] > maks) return null;
    while (i >= 0 && get(i) && s[0] <= maks) { s[0]++; i--; } if (s[0] > maks) return null;
    i = Math.round(c) + 1;
    while (i < n && get(i)) { s[2]++; i++; } if (i >= n) return null;
    while (i < n && !get(i) && s[3] <= maks) { s[3]++; i++; } if (i >= n || s[3] > maks) return null;
    while (i < n && get(i) && s[4] <= maks) { s[4]++; i++; } if (s[4] > maks) return null;
    if (!rasio(s, 0.7)) return null;
    return { c: i - s[4] - s[3] - s[2] / 2, t: s[0] + s[1] + s[2] + s[3] + s[4] };
  }
  function cariFinder(B, w, h) {
    var cand = [];
    var catat = function (cx, cy, tot) {
      var v = silang(function (i) { return B[i * w + Math.round(cx)]; }, cy, h, tot); if (!v) return;
      var hz = silang(function (i) { return B[Math.round(v.c) * w + i]; }, cx, w, tot); if (!hz) return;
      var m = (v.t + hz.t) / 14, x = hz.c, y = v.c;
      for (var k = 0; k < cand.length; k++) {
        var p = cand[k];
        if (Math.abs(p.x - x) <= Math.max(p.m, m) * 1.5 && Math.abs(p.y - y) <= Math.max(p.m, m) * 1.5 && Math.abs(p.m - m) < Math.max(p.m, m) * 0.6) {
          p.x = (p.x * p.n + x) / (p.n + 1); p.y = (p.y * p.n + y) / (p.n + 1); p.m = (p.m * p.n + m) / (p.n + 1); p.n++; return;
        }
      }
      cand.push({ x: x, y: y, m: m, n: 1 });
    };
    for (var y = 0; y < h; y++) {
      var c = [0, 0, 0, 0, 0], st = 0;
      for (var x = 0; x <= w; x++) {
        var gelap = x < w && B[y * w + x];
        if (gelap) { if (st & 1) st++; c[st]++; }
        else {
          if (st & 1) c[st]++;
          else if (st === 0 && !c[0]) continue;
          else if (st === 4) {
            if (rasio(c)) catat(x - c[4] - c[3] - c[2] / 2, y, c[0] + c[1] + c[2] + c[3] + c[4]);
            c = [c[2], c[3], c[4], 1, 0]; st = 3;
          } else { st++; c[st]++; }
        }
      }
    }
    cand = cand.filter(function (p) { return p.n >= 2; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 12);
    if (cand.length < 3) return null;
    var maxN = cand[0].n, best = null, skor = Infinity, d2 = function (a, b) { return (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y); };
    for (var i = 0; i < cand.length; i++) for (var j = i + 1; j < cand.length; j++) for (var k = j + 1; k < cand.length; k++) {
      var t = [cand[i], cand[j], cand[k]], ms = t.map(function (p) { return p.m; });
      if (Math.max.apply(null, ms) / Math.min.apply(null, ms) > 1.6) continue;
      var s = [[0, 1, 2], [1, 2, 0], [0, 2, 1]].map(function (o) { return { tl: t[o[2]], a: t[o[0]], b: t[o[1]], hyp: d2(t[o[0]], t[o[1]]) }; }).sort(function (p, q) { return q.hyp - p.hyp; })[0];
      var la = d2(s.tl, s.a), lb = d2(s.tl, s.b);
      if (la < 49 * ms[0] * ms[0] || lb < 49 * ms[0] * ms[0]) continue;
      var geo = Math.abs(la - lb) / Math.max(la, lb) + Math.abs(s.hyp - la - lb) / s.hyp;
      var e = geo + 0.6 * (1 - Math.min(t[0].n, t[1].n, t[2].n) / maxN);   // finder asli terkonfirmasi di banyak baris
      if (geo < 0.8 && e < skor) { skor = e; best = s; }
    }
    if (!best) return null;
    var tl = best.tl, a = best.a, b = best.b;
    if ((a.x - tl.x) * (b.y - tl.y) - (a.y - tl.y) * (b.x - tl.x) < 0) { var tm = a; a = b; b = tm; }
    return { tl: tl, tr: a, bl: b, m: (tl.m + a.m + b.m) / 3 };
  }
  /* ukuran modul diukur sepanjang garis antar-finder (tahan rotasi): pusat → tepi luar finder = 3,5 modul */
  function modulArah(B, w, h, p, q) {
    var dx = q.x - p.x, dy = q.y - p.y, L = Math.sqrt(dx * dx + dy * dy); if (!L) return 0;
    var ux = dx / L, uy = dy / L, tot = 0, ok = 0;
    [1, -1].forEach(function (sg) {
      var t = 0, st = 0, prev = 1, batas = p.m * 12;
      while (t < batas) {
        var x = Math.round(p.x + ux * t * sg), y = Math.round(p.y + uy * t * sg);
        if (x < 0 || y < 0 || x >= w || y >= h) break;
        var c = B[y * w + x];
        if (c !== prev) { st++; prev = c; if (st === 3) { tot += t; ok++; break; } }
        t += 0.5;
      }
    });
    return ok === 2 ? tot / 7 : 0;
  }
  /* homografi: titik (u,v) modul → (x,y) gambar dari 4 pasangan titik */
  function homografi(src, dst) {
    var A = [], i, j, k;
    for (i = 0; i < 4; i++) {
      var u = src[i][0], v = src[i][1], x = dst[i][0], y = dst[i][1];
      A.push([u, v, 1, 0, 0, 0, -u * x, -v * x, x]); A.push([0, 0, 0, u, v, 1, -u * y, -v * y, y]);
    }
    for (i = 0; i < 8; i++) {
      var p = i; for (j = i + 1; j < 8; j++) if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      var t = A[i]; A[i] = A[p]; A[p] = t; if (Math.abs(A[i][i]) < 1e-12) return null;
      for (j = 0; j < 8; j++) if (j !== i) { var f = A[j][i] / A[i][i]; for (k = i; k < 9; k++) A[j][k] -= f * A[i][k]; }
    }
    var hh = []; for (i = 0; i < 8; i++) hh.push(A[i][8] / A[i][i]);
    return function (u, v) { var z = hh[6] * u + hh[7] * v + 1; return [(hh[0] * u + hh[1] * v + hh[2]) / z, (hh[3] * u + hh[4] * v + hh[5]) / z]; };
  }
  /* kandidat pusat alignment pattern di sekitar perkiraan (dikembalikan urut skor, beberapa radius) */
  function cariAlignment(B, w, h, ex, ey, m) {
    var get = function (x, y) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < w && y < h ? B[y * w + x] : 0; };
    var hasil = [], R = Math.round(m * 10), step = Math.max(1, Math.round(m / 4));
    for (var dy = -R; dy <= R; dy += step) for (var dx = -R; dx <= R; dx += step) {
      var x = ex + dx, y = ey + dy; if (!get(x, y)) continue;
      var sk = 0;
      for (var a = 0; a < 8; a++) {
        var ang = a * Math.PI / 4, k1 = a % 2 ? 1.414 : 1, cs = Math.cos(ang) * k1, sn = Math.sin(ang) * k1;
        if (!get(x + cs * m, y + sn * m)) sk++; if (get(x + cs * 2 * m, y + sn * 2 * m)) sk++; if (!get(x + cs * 3 * m, y + sn * 3 * m)) sk += 0.25;
      }
      if (sk >= 14) hasil.push({ x: x, y: y, s: sk - Math.sqrt(dx * dx + dy * dy) / (m * 10) });
    }
    hasil.sort(function (p, q) { return q.s - p.s; });
    var pilih = [];                                                  // buang kandidat yang berdekatan
    hasil.forEach(function (c) { if (pilih.length < 5 && !pilih.some(function (p) { return Math.abs(p.x - c.x) < m * 2 && Math.abs(p.y - c.y) < m * 2; })) pilih.push(c); });
    return pilih.map(function (c) { return [c.x, c.y]; });
  }
  function petaFungsi(v) {
    var N = 17 + 4 * v, F = [], i, j, x, y;
    for (i = 0; i < N; i++) F.push(new Array(N).fill(false));
    var kotak = function (x0, y0, x1, y1) { for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++) if (xx >= 0 && yy >= 0 && xx < N && yy < N) F[yy][xx] = true; };
    kotak(0, 0, 8, 8); kotak(N - 8, 0, N - 1, 8); kotak(0, N - 8, 8, N - 1);
    for (i = 0; i < N; i++) { F[6][i] = true; F[i][6] = true; }
    var al = ALIGN[v - 1], L = al.length;
    for (i = 0; i < L; i++) for (j = 0; j < L; j++) { if ((i === 0 && j === 0) || (i === 0 && j === L - 1) || (i === L - 1 && j === 0)) continue; kotak(al[i] - 2, al[j] - 2, al[i] + 2, al[j] + 2); }
    if (v >= 7) { kotak(N - 11, 0, N - 9, 5); kotak(0, N - 11, 5, N - 9); }
    return F;
  }
  var FORMAT = (function () { var o = []; for (var d = 0; d < 32; d++) { var r = d; for (var q = 0; q < 10; q++) r = (r << 1) ^ ((r >>> 9) * 0x537); o.push([((d << 10) | r) ^ 0x5412, d]); } return o; })();
  function bacaFormat(Mx, N) {
    var a = 0, b = 0, i, g = function (x, y) { return Mx[y][x] ? 1 : 0; };
    for (i = 0; i <= 5; i++) a |= g(8, i) << i; a |= g(8, 7) << 6; a |= g(8, 8) << 7; a |= g(7, 8) << 8; for (i = 9; i < 15; i++) a |= g(14 - i, 8) << i;
    for (i = 0; i < 8; i++) b |= g(N - 1 - i, 8) << i; for (i = 8; i < 15; i++) b |= g(8, N - 15 + i) << i;
    var best = null, dmin = 99;
    FORMAT.forEach(function (f) { [a, b].forEach(function (v) { var x = v ^ f[0], c = 0; while (x) { c += x & 1; x >>>= 1; } if (c < dmin) { dmin = c; best = f[1]; } }); });
    return dmin <= 3 ? { lv: [1, 0, 3, 2][best >> 3], mask: best & 7 } : null;             // bit ECL: 01=L 00=M 11=Q 10=H
  }
  var ALNUM = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:';
  function uraiData(bytes, v) {
    var pos = 0, total = bytes.length * 8, out = '', buf = [];
    var baca = function (n) { var x = 0; for (var i = 0; i < n; i++) { if (pos >= total) return -1; x = (x << 1) | ((bytes[pos >> 3] >> (7 - (pos & 7))) & 1); pos++; } return x; };
    var flush = function () { if (buf.length) { try { out += new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(buf)); } catch (e) { out += String.fromCharCode.apply(null, buf); } buf = []; } };
    var ci = v < 10 ? 0 : v < 27 ? 1 : 2;
    while (pos + 4 <= total) {
      var mode = baca(4);
      if (mode <= 0) break;
      if (mode === 4) { var n = baca([8, 16, 16][ci]); for (var i = 0; i < n; i++) { var b = baca(8); if (b < 0) return null; buf.push(b); } }
      else if (mode === 1) { flush(); var n1 = baca([10, 12, 14][ci]); while (n1 >= 3) { var t = baca(10); if (t < 0 || t > 999) return null; out += ('00' + t).slice(-3); n1 -= 3; } if (n1 === 2) out += ('0' + baca(7)).slice(-2); else if (n1 === 1) out += baca(4); }
      else if (mode === 2) { flush(); var n2 = baca([9, 11, 13][ci]); while (n2 >= 2) { var t2 = baca(11); if (t2 < 0 || t2 >= 2025) return null; out += ALNUM[Math.floor(t2 / 45)] + ALNUM[t2 % 45]; n2 -= 2; } if (n2 === 1) out += ALNUM[baca(6)]; }
      else if (mode === 7) { flush(); var e = baca(8); if (e & 0x80) baca(8); }
      else if (mode === 5 || mode === 9) continue;
      else break;
    }
    flush();
    return out;
  }
  function dekodeMatriks(Mx, v) {
    var N = 17 + 4 * v, fmt = bacaFormat(Mx, N); if (!fmt) return null;
    var F = petaFungsi(v), MASKF = [function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x) { return x % 3 === 0; }, function (x, y) { return (x + y) % 3 === 0; },
      function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; }, function (x, y) { return x * y % 2 + x * y % 3 === 0; },
      function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }][fmt.mask];
    var bl = blok(v, fmt.lv), tot = bl.reduce(function (s, b) { return s + b[0]; }, 0), cw = new Array(tot).fill(0), idx = 0, j;
    for (var kanan = N - 1; kanan >= 1; kanan -= 2) {
      if (kanan === 6) kanan = 5;
      for (var vert = 0; vert < N; vert++) for (j = 0; j < 2; j++) {
        var x = kanan - j, naik = ((kanan + 1) & 2) === 0, y = naik ? N - 1 - vert : vert;
        if (!F[y][x] && idx < tot * 8) { var bit = (Mx[y][x] ? 1 : 0) ^ (MASKF(x, y) ? 1 : 0); cw[idx >> 3] |= bit << (7 - (idx & 7)); idx++; }
      }
    }
    var blocks = bl.map(function (b) { return { t: b[0], d: b[1], arr: [] }; }), k = 0, i;
    var maxD = Math.max.apply(null, blocks.map(function (b) { return b.d; }));
    for (i = 0; i < maxD; i++) blocks.forEach(function (b) { if (i < b.d) b.arr.push(cw[k++]); });
    var ec = blocks[0].t - blocks[0].d;
    for (i = 0; i < ec; i++) blocks.forEach(function (b) { b.arr.push(cw[k++]); });
    var data = [];
    for (i = 0; i < blocks.length; i++) { var c = rsKoreksi(blocks[i].arr, ec); if (!c) return null; data = data.concat(c.slice(0, blocks[i].d)); }
    return uraiData(data, v);
  }
  function bacaPiksel(g, w, h) {
    var biner = [binerAdaptif(g, w, h), binerOtsu(g)];
    for (var bi = 0; bi < biner.length; bi++) {
      var B = biner[bi], f = cariFinder(B, w, h); if (!f) continue;
      var dist = function (a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); };
      var m1 = modulArah(B, w, h, f.tl, f.tr), m2 = modulArah(B, w, h, f.tr, f.tl), m3 = modulArah(B, w, h, f.tl, f.bl), m4 = modulArah(B, w, h, f.bl, f.tl);
      var mTop = (m1 && m2) ? (m1 + m2) / 2 : f.m, mLeft = (m3 && m4) ? (m3 + m4) / 2 : f.m;
      var est = Math.round((dist(f.tl, f.tr) / mTop + dist(f.tl, f.bl) / mLeft) / 2) + 7;
      f.m = (mTop + mLeft) / 2;
      var dims = [est, est + 1, est - 1, est + 2, est - 2, est + 3, est - 3, est + 4, est - 4].filter(function (d) { return d >= 21 && d <= 177 && (d - 17) % 4 === 0; });
      for (var di = 0; di < dims.length; di++) {
        var N = dims[di], v = (N - 17) / 4;
        var brP = [f.tr.x + f.bl.x - f.tl.x, f.tr.y + f.bl.y - f.tl.y], coba = [{ br: brP, src: [N - 3.5, N - 3.5] }];
        if (v >= 2) {
          var Haf = homografi([[3.5, 3.5], [N - 3.5, 3.5], [3.5, N - 3.5], [N - 3.5, N - 3.5]], [[f.tl.x, f.tl.y], [f.tr.x, f.tr.y], [f.bl.x, f.bl.y], brP]);
          var e = Haf && Haf(N - 6.5, N - 6.5);
          if (e) coba = cariAlignment(B, w, h, e[0], e[1], f.m).map(function (al) { return { br: al, src: [N - 6.5, N - 6.5] }; }).concat(coba);
        }
        for (var ci = 0; ci < coba.length; ci++) {
          var H = homografi([[3.5, 3.5], [N - 3.5, 3.5], [3.5, N - 3.5], coba[ci].src], [[f.tl.x, f.tl.y], [f.tr.x, f.tr.y], [f.bl.x, f.bl.y], coba[ci].br]);
          if (!H) continue;
          var Mx = [];
          for (var yy = 0; yy < N; yy++) { var row = []; for (var xx = 0; xx < N; xx++) { var p = H(xx + 0.5, yy + 0.5), px = Math.round(p[0]), py = Math.round(p[1]); row.push(px >= 0 && py >= 0 && px < w && py < h ? B[py * w + px] === 1 : false); } Mx.push(row); }
          var hasil = dekodeMatriks(Mx, v);
          if (hasil) return hasil;
        }
      }
    }
    return null;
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
  /* baca QR dari foto/gambar: pakai BarcodeDetector bila ada (Chrome Android), selain itu pembaca bawaan aplikasi */
  function bacaGambar(file) {
    return createImageBitmap(file).then(function (bmp) {
      var asli = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }).detect(bmp).then(function (r) { return r.length ? r[0].rawValue : null; }).catch(function () { return null; }) : Promise.resolve(null);
      return asli.then(function (t) {
        if (t) return t;
        var ukuran = [1000, 1600, 640];
        for (var u = 0; u < ukuran.length; u++) {
          var k = Math.min(1, ukuran[u] / Math.max(bmp.width, bmp.height)), w = Math.max(1, Math.round(bmp.width * k)), h = Math.max(1, Math.round(bmp.height * k));
          var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
          var c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.drawImage(bmp, 0, 0, w, h);
          var d = c.getImageData(0, 0, w, h).data, g = new Uint8Array(w * h);
          for (var i = 0; i < w * h; i++) g[i] = (d[i * 4] * 299 + d[i * 4 + 1] * 587 + d[i * 4 + 2] * 114) / 1000;
          var hasil = bacaPiksel(g, w, h);
          if (hasil) return hasil;
          if (k === 1) break;
        }
        throw new Error('QR tidak terbaca pada gambar. Gunakan gambar QRIS yang lebih jelas (tidak buram, tidak terpotong), atau tempel teksnya.');
      });
    });
  }
  return { bacaPiksel: bacaPiksel, crc16: crc16, parseTLV: parseTLV, crcValid: crcValid, info: info, keDinamis: keDinamis, encode: encode, kanvas: kanvas, kartuPng: kartuPng, bacaGambar: bacaGambar };
})();
