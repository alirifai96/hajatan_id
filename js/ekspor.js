/* ============================================================================
   HAJATAN.ID — ekspor.js (dimuat hanya saat dibutuhkan)
   XLSX & PDF berkop dibuat 100% di perangkat — tanpa pustaka/CDN, tanpa beban server.
   ============================================================================ */
'use strict';
var Ekspor = (function () {
  /* ---------- util umum ---------- */
  function slug(s) { return String(s || 'acara').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'acara'; }
  function tglFile() { var d = new Date(); return d.getFullYear() + '-' + dua(d.getMonth() + 1) + '-' + dua(d.getDate()); }
  function namaFile(me, ext) { return 'Buku-Tamu_' + slug(me.nama_acara) + '_' + tglFile() + '.' + ext; }
  function unduh(bytes, mime, nama) {
    var blob = new Blob([bytes], { type: mime }), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = nama; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }
  function infoKop(me) {
    return {
      tuan: me.nama_tuan_rumah ? 'Tuan Rumah: ' + me.nama_tuan_rumah : '',
      tgl: me.tanggal_acara ? 'Tanggal: ' + tglPanjang(me.tanggal_acara) : '',
      alamat: me.alamat_acara ? 'Alamat: ' + me.alamat_acara : ''
    };
  }

  /* ---------- ZIP (store, tanpa kompresi) ---------- */
  var CRC = (function () { var t = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    var d = new Date(), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, tm, true); h.setUint16(12, dt, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, tm, true); c.setUint16(14, dt, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name);
      off += 30 + name.length + data.length;
    });
    var cdLen = central.reduce(function (s, p) { return s + p.length; }, 0);
    var e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cdLen, true); e.setUint32(16, off, true);
    var all = parts.concat(central, [new Uint8Array(e.buffer)]), len = all.reduce(function (s, p) { return s + p.length; }, 0), out = new Uint8Array(len), p = 0;
    all.forEach(function (a) { out.set(a, p); p += a.length; });
    return out;
  }

  /* ---------- XLSX ---------- */
  function x(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function sel(ref, v, s) {
    if (typeof v === 'number') return '<c r="' + ref + '" s="' + s + '"><v>' + v + '</v></c>';
    return '<c r="' + ref + '" t="inlineStr" s="' + s + '"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
  }
  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;Rp&quot; #,##0"/></numFmts>' +
    '<fonts count="7"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="18"/><color rgb="FF1F4D3A"/><name val="Cambria"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>' +
    '<font><i/><sz val="9"/><color rgb="FF6B6358"/><name val="Calibri"/></font><font><b/><sz val="10"/><color rgb="FF8A6D14"/><name val="Calibri"/></font>' +
    '<font><sz val="10"/><color rgb="FF403B33"/><name val="Calibri"/></font></fonts>' +
    '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FF1F4D3A"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF1EDE4"/><bgColor indexed="64"/></patternFill></fill>' +
    '<fill><patternFill patternType="solid"><fgColor rgb="FFFAF6EE"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="4"><border><left/><right/><top/><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="thin"><color rgb="FFE8E1D3"/></bottom><diagonal/></border>' +
    '<border><left/><right/><top style="medium"><color rgb="FF1F4D3A"/></top><bottom/><diagonal/></border>' +
    '<border><left/><right/><top/><bottom style="double"><color rgb="FF1F4D3A"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="15">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +                                                                                  // 0
    '<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>' +              // 1 BUKU TAMU
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' + // 2 judul
    '<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' + // 3 info
    '<xf numFmtId="0" fontId="3" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>' + // 4 header
    '<xf numFmtId="0" fontId="3" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="right" vertical="center"/></xf>' + // 5 header kanan
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' +     // 6 teks
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>' + // 7 no
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' + // 8 amplop
    '<xf numFmtId="0" fontId="1" fillId="3" borderId="2" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>' +                                       // 9 total label
    '<xf numFmtId="164" fontId="1" fillId="3" borderId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"/>' +                // 10 total nilai
    '<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +                                                                     // 11 catatan
    '<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>' + // 12 teks zebra
    '<xf numFmtId="0" fontId="0" fillId="4" borderId="1" xfId="0" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>' + // 13 no zebra
    '<xf numFmtId="164" fontId="0" fillId="4" borderId="1" xfId="0" applyNumberFormat="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top"/></xf>' + // 14 amplop zebra
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function xlsx(rows, me) {
    var k = infoKop(me), H = 6, awal = H + 1, akhir = H + rows.length, tRow = akhir + 1, total = 0;
    var r = [];
    r.push('<row r="1" ht="18" customHeight="1">' + sel('A1', 'BUKU TAMU', 1) + '</row>');
    r.push('<row r="2" ht="32" customHeight="1">' + sel('A2', me.nama_acara || '', 2) + '</row>');
    r.push('<row r="3" ht="18" customHeight="1">' + sel('A3', [k.tuan, k.tgl].filter(Boolean).join('   ·   '), 3) + '</row>');
    r.push('<row r="4" ht="30" customHeight="1">' + sel('A4', k.alamat, 3) + '</row>');
    r.push('<row r="5" ht="8" customHeight="1"></row>');
    r.push('<row r="6" ht="22" customHeight="1">' + sel('A6', 'No', 4) + sel('B6', 'Nama', 4) + sel('C6', 'Alamat', 4) + sel('D6', 'Amplop', 5) + '</row>');
    rows.forEach(function (g, i) {
      var n = awal + i, z = i % 2 === 1; total += +g.amplop || 0;
      r.push('<row r="' + n + '">' + sel('A' + n, i + 1, z ? 13 : 7) + sel('B' + n, g.nama, z ? 12 : 6) + sel('C' + n, g.alamat, z ? 12 : 6) + sel('D' + n, +g.amplop || 0, z ? 14 : 8) + '</row>');
    });
    r.push('<row r="' + tRow + '" ht="22" customHeight="1">' + sel('A' + tRow, 'Jumlah Tamu: ' + angka(rows.length), 9) + sel('B' + tRow, '', 9) + sel('C' + tRow, 'Total Amplop', 9) +
      '<c r="D' + tRow + '" s="10"><f>SUM(D' + awal + ':D' + akhir + ')</f><v>' + total + '</v></c></row>');
    r.push('<row r="' + (tRow + 2) + '">' + sel('A' + (tRow + 2), 'Dicetak dari Hajatan.ID · ' + tglCetak(), 11) + '</row>');
    var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:D' + (tRow + 2) + '"/>' +
      '<sheetViews><sheetView workbookViewId="0" showGridLines="0"><pane ySplit="6" topLeftCell="A7" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="18"/><cols><col min="1" max="1" width="7" customWidth="1"/><col min="2" max="2" width="34" customWidth="1"/><col min="3" max="3" width="50" customWidth="1"/><col min="4" max="4" width="19" customWidth="1"/></cols>' +
      '<sheetData>' + r.join('') + '</sheetData>' +
      '<autoFilter ref="A6:D' + Math.max(akhir, 7) + '"/>' +
      '<mergeCells count="6"><mergeCell ref="A1:D1"/><mergeCell ref="A2:D2"/><mergeCell ref="A3:D3"/><mergeCell ref="A4:D4"/><mergeCell ref="A' + tRow + ':B' + tRow + '"/><mergeCell ref="A' + (tRow + 2) + ':D' + (tRow + 2) + '"/></mergeCells>' +
      '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="portrait" fitToWidth="1" fitToHeight="0"/>' +
      '<headerFooter><oddFooter>&amp;L&amp;8Dicetak dari Hajatan.ID&amp;R&amp;8Halaman &amp;P dari &amp;N</oddFooter></headerFooter></worksheet>';
    var nmSheet = 'Buku Tamu';
    var files = [
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>' },
      { name: 'docProps/core.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + x('Buku Tamu — ' + (me.nama_acara || '')) + '</dc:title><dc:creator>Hajatan.ID</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date().toISOString().slice(0, 19) + 'Z</dcterms:created></cp:coreProperties>' },
      { name: 'xl/workbook.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="' + nmSheet + '" sheetId="1" r:id="rId1"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">\'' + nmSheet + '\'!$A$6:$D$' + Math.max(akhir, 7) + '</definedName><definedName name="_xlnm.Print_Titles" localSheetId="0">\'' + nmSheet + '\'!$6:$6</definedName></definedNames></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { name: 'xl/styles.xml', data: STYLES },
      { name: 'xl/worksheets/sheet1.xml', data: sheet }
    ];
    var bytes = zip(files);
    if (Ekspor.uji) return bytes;
    unduh(bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', namaFile(me, 'xlsx'));
  }

  /* ---------- PDF (A4, font standar Helvetica/Times, WinAnsi) ---------- */
  var W_H = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  var W_HB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
  var WIN = { 8217: 146, 8216: 145, 8220: 147, 8221: 148, 8211: 150, 8212: 151, 8226: 149, 8230: 133, 8364: 128 };
  function win(s) {
    var o = '';
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); if (WIN[c]) c = WIN[c]; else if (c > 255) c = 63; o += String.fromCharCode(c); }
    return o;
  }
  function lebar(s, font, size) {
    var t = font === 'F2' ? W_HB : W_H, k = font === 'F3' ? 1.04 : 1, w = 0;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); w += c >= 32 && c <= 126 ? t[c - 32] : 556; }
    return w * size / 1000 * k;
  }
  function bungkus(teks, font, size, maks) {
    var kata = String(teks || '').split(/\s+/).filter(Boolean), baris = [], b = '';
    kata.forEach(function (w) {
      while (lebar(w, font, size) > maks) {                   // kata sangat panjang: potong per huruf
        var j = w.length; while (j > 1 && lebar((b ? b + ' ' : '') + w.slice(0, j), font, size) > maks) j--;
        if (b && j <= 1) { baris.push(b); b = ''; continue; }
        baris.push((b ? b + ' ' : '') + w.slice(0, j)); b = ''; w = w.slice(j);
      }
      var c = b ? b + ' ' + w : w;
      if (lebar(c, font, size) <= maks) b = c; else { if (b) baris.push(b); b = w; }
    });
    if (b) baris.push(b);
    return baris.length ? baris : [''];
  }
  function pdfStr(s) { return '(' + s.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)').replace(/\r?\n/g, ' ') + ')'; }
  function f2(n) { return (Math.round(n * 100) / 100).toString(); }

  function pdf(rows, me) {
    var PW = 595.28, PH = 841.89, ML = 40, MR = 40, MT = 46, MB = 56, CW = PW - ML - MR;
    var COL = [34, 168, CW - 34 - 168 - 100, 100], FS = 9.5, LH = 12.2, PAD = 5.5, HH = 24;
    var EM = '0.122 0.302 0.227', GOLD = '0.541 0.427 0.078', INK = '0.169 0.169 0.169', GRAY = '0.42 0.39 0.345';
    var k = infoKop(me), total = 0;
    rows.forEach(function (r) { total += +r.amplop || 0; });
    // susun baris tabel
    var data = rows.map(function (r, i) {
      var n = win(r.nama), a = win(r.alamat);
      var ln = bungkus(n, 'F1', FS, COL[1] - 2 * PAD), la = bungkus(a, 'F1', FS, COL[2] - 2 * PAD);
      var L = Math.max(ln.length, la.length);
      return { no: String(i + 1), ln: ln, la: la, amp: win(rp(r.amplop)), h: L * LH + 2 * PAD - (LH - FS) + 2 };
    });
    // kop
    var judul = bungkus(win(me.nama_acara || ''), 'F3', 20, CW), info = [];
    [k.tuan && k.tgl ? k.tuan + '  ·  ' + k.tgl : (k.tuan || k.tgl), k.alamat].filter(Boolean).forEach(function (s) { info = info.concat(bungkus(win(s.replace('·', '·')), 'F1', 9.5, CW)); });
    var tinggiKop = 14 + judul.length * 25 + info.length * 13 + 22;
    // bagi halaman
    var hal = [], cur = { kop: true, rows: [] }, y = PH - MT - tinggiKop - HH;
    data.forEach(function (d) {
      if (y - d.h < MB) { hal.push(cur); cur = { kop: false, rows: [] }; y = PH - MT - HH; }
      cur.rows.push(d); y -= d.h;
    });
    if (y - 28 < MB) { hal.push(cur); cur = { kop: false, rows: [] }; }
    cur.total = true; hal.push(cur);
    var N = hal.length, cetak = win('Dicetak dari Hajatan.ID · ' + tglCetak());

    var streams = hal.map(function (pg, pi) {
      var s = [], yy = PH - MT;
      var teks = function (str, font, size, x, y, warna, tc) { s.push('BT /' + font + ' ' + size + ' Tf ' + (warna || INK) + ' rg ' + (tc ? tc + ' Tc ' : '') + f2(x) + ' ' + f2(y) + ' Td ' + pdfStr(str) + ' Tj ' + (tc ? '0 Tc ' : '') + 'ET'); };
      var tengah = function (str, font, size, y, warna, tc) { var w = lebar(str, font, size) + (tc ? tc * (str.length - 1) : 0); teks(str, font, size, ML + (CW - w) / 2, y, warna, tc); };
      var kanan = function (str, font, size, xKanan, y, warna) { teks(str, font, size, xKanan - lebar(str, font, size), y, warna); };
      if (pg.kop) {
        tengah('BUKU TAMU', 'F2', 9, yy - 9, GOLD, 2.2); yy -= 14;
        judul.forEach(function (l) { yy -= 25; tengah(l, 'F3', 20, yy + 5, EM); });
        info.forEach(function (l) { yy -= 13; tengah(l, 'F1', 9.5, yy, '0.25 0.23 0.2'); });
        yy -= 10;
        s.push(EM + ' RG 1.6 w ' + ML + ' ' + f2(yy) + ' m ' + (PW - MR) + ' ' + f2(yy) + ' l S');
        s.push(GOLD + ' RG 0.6 w ' + ML + ' ' + f2(yy - 3) + ' m ' + (PW - MR) + ' ' + f2(yy - 3) + ' l S');
        yy -= 12;
      }
      // header tabel (berulang tiap halaman)
      s.push(EM + ' rg ' + ML + ' ' + f2(yy - HH) + ' ' + f2(CW) + ' ' + HH + ' re f');
      var hy = yy - HH / 2 - 3.3, x0 = ML;
      teks('No', 'F2', FS, x0 + (COL[0] - lebar('No', 'F2', FS)) / 2, hy, '1 1 1'); x0 += COL[0];
      teks('Nama', 'F2', FS, x0 + PAD, hy, '1 1 1'); x0 += COL[1];
      teks('Alamat', 'F2', FS, x0 + PAD, hy, '1 1 1');
      kanan('Amplop', 'F2', FS, PW - MR - PAD, hy, '1 1 1');
      yy -= HH;
      pg.rows.forEach(function (d, ri) {
        var idx = +d.no;
        if (idx % 2 === 0) s.push('0.98 0.965 0.933 rg ' + ML + ' ' + f2(yy - d.h) + ' ' + f2(CW) + ' ' + f2(d.h) + ' re f');
        s.push('0.91 0.882 0.827 RG 0.5 w ' + ML + ' ' + f2(yy - d.h) + ' m ' + (PW - MR) + ' ' + f2(yy - d.h) + ' l S');
        var ty = yy - PAD - FS + 1.5, x = ML;
        teks(d.no, 'F1', FS - 0.5, x + (COL[0] - lebar(d.no, 'F1', FS - 0.5)) / 2, ty, GRAY); x += COL[0];
        d.ln.forEach(function (l, j) { teks(l, 'F1', FS, x + PAD, ty - j * LH); }); x += COL[1];
        d.la.forEach(function (l, j) { teks(l, 'F1', FS, x + PAD, ty - j * LH); });
        kanan(d.amp, 'F1', FS, PW - MR - PAD, ty);
        yy -= d.h;
      });
      if (pg.total) {
        var th = 26;
        s.push('0.945 0.929 0.894 rg ' + ML + ' ' + f2(yy - th) + ' ' + f2(CW) + ' ' + th + ' re f');
        s.push(EM + ' RG 1.2 w ' + ML + ' ' + f2(yy) + ' m ' + (PW - MR) + ' ' + f2(yy) + ' l S');
        teks(win('Jumlah Tamu: ' + angka(rows.length)), 'F2', 10, ML + PAD + 4, yy - 17);
        kanan(win('Total Amplop: ' + rp(total)), 'F2', 10, PW - MR - PAD, yy - 17);
      }
      // footer
      s.push('0.91 0.882 0.827 RG 0.5 w ' + ML + ' 40 m ' + (PW - MR) + ' 40 l S');
      teks(cetak, 'F1', 7.5, ML, 28, GRAY);
      kanan('Halaman ' + (pi + 1) + ' dari ' + N, 'F1', 7.5, PW - MR, 28, GRAY);
      return s.join('\n');
    });

    // rakit objek PDF
    var obj = [], kids = [];
    obj[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    obj[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>';
    obj[4] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>';
    obj[5] = '<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>';
    obj[6] = '<< /Title ' + pdfStr(win('Buku Tamu - ' + (me.nama_acara || ''))) + ' /Producer (Hajatan.ID) /Creator (Hajatan.ID) >>';
    var n = 7;
    streams.forEach(function (st) {
      var pid = n++, cid = n++;
      kids.push(pid + ' 0 R');
      obj[pid] = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> >> /Contents ' + cid + ' 0 R >>';
      obj[cid] = '<< /Length ' + st.length + ' >>\nstream\n' + st + '\nendstream';
    });
    obj[2] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>';
    var out = '%PDF-1.4\n%âãÏÓ\n', xref = [];
    for (var i = 1; i < obj.length; i++) { xref[i] = out.length; out += i + ' 0 obj\n' + obj[i] + '\nendobj\n'; }
    var xs = out.length;
    out += 'xref\n0 ' + obj.length + '\n0000000000 65535 f \n';
    for (var j = 1; j < obj.length; j++) out += ('0000000000' + xref[j]).slice(-10) + ' 00000 n \n';
    out += 'trailer\n<< /Size ' + obj.length + ' /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xs + '\n%%EOF';
    var bytes = new Uint8Array(out.length);
    for (var b = 0; b < out.length; b++) bytes[b] = out.charCodeAt(b) & 255;
    if (Ekspor.uji) return bytes;
    unduh(bytes, 'application/pdf', namaFile(me, 'pdf'));
  }
  return { xlsx: xlsx, pdf: pdf, uji: false };
})();
