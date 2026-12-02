/*
 * mp4split.js — memotong file MP4 per N detik di browser, TANPA pustaka luar
 * dan TANPA encode ulang (kualitas tetap, prosesnya sangat cepat).
 * Pemotongan jatuh di keyframe terdekat sebelum titik N detik.
 *
 * Pakai:  const parts = Mp4Split.split(arrayBuffer, 60);   // -> [{data:Uint8Array, start, end}]
 * Jika file tidak didukung (mis. fragmented MP4) fungsi melempar Error.
 */
(function (root) {
  'use strict';

  var enc = function (s) { var a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };

  function concat(list) {
    var n = 0, i;
    for (i = 0; i < list.length; i++) n += list[i].length;
    var out = new Uint8Array(n), p = 0;
    for (i = 0; i < list.length; i++) { out.set(list[i], p); p += list[i].length; }
    return out;
  }
  function mk(type, list) {
    var body = concat(list);
    var out = new Uint8Array(8 + body.length);
    new DataView(out.buffer).setUint32(0, out.length);
    out.set(enc(type), 4);
    out.set(body, 8);
    return out;
  }
  function u32bytes(arr) { // array of numbers -> big endian bytes
    var out = new Uint8Array(arr.length * 4), dv = new DataView(out.buffer);
    for (var i = 0; i < arr.length; i++) dv.setUint32(i * 4, arr[i] >>> 0);
    return out;
  }
  function i32bytes(arr) {
    var out = new Uint8Array(arr.length * 4), dv = new DataView(out.buffer);
    for (var i = 0; i < arr.length; i++) dv.setInt32(i * 4, arr[i] | 0);
    return out;
  }

  function Parser(ab) {
    this.ab = ab;
    this.u8 = new Uint8Array(ab);
    this.dv = new DataView(ab);
  }
  Parser.prototype.str4 = function (o) {
    return String.fromCharCode(this.u8[o], this.u8[o + 1], this.u8[o + 2], this.u8[o + 3]);
  };
  Parser.prototype.boxes = function (start, end) {
    var res = [], pos = start;
    while (pos + 8 <= end) {
      var size = this.dv.getUint32(pos), hdr = 8;
      var type = this.str4(pos + 4);
      if (size === 1) {
        if (pos + 16 > end) break;
        size = Number(this.dv.getBigUint64(pos + 8)); hdr = 16;
      } else if (size === 0) {
        size = end - pos;
      }
      if (size < hdr || pos + size > end) break;
      res.push({ type: type, start: pos, hdr: hdr, size: size, end: pos + size, body: pos + hdr });
      pos += size;
    }
    return res;
  };
  Parser.prototype.kids = function (box) { return this.boxes(box.body, box.end); };
  Parser.prototype.kid = function (box, type) {
    var k = this.kids(box);
    for (var i = 0; i < k.length; i++) if (k[i].type === type) return k[i];
    return null;
  };
  Parser.prototype.raw = function (box) { return this.u8.subarray(box.start, box.end); };

  function parseTrack(p, trak) {
    var tkhd = p.kid(trak, 'tkhd'), mdia = p.kid(trak, 'mdia');
    if (!tkhd || !mdia) return null;
    var mdhd = p.kid(mdia, 'mdhd'), hdlr = p.kid(mdia, 'hdlr'), minf = p.kid(mdia, 'minf');
    if (!mdhd || !hdlr || !minf) return null;
    var stbl = p.kid(minf, 'stbl');
    if (!stbl) return null;
    var dv = p.dv;
    var handler = p.str4(hdlr.body + 8);
    var mdhdVer = p.u8[mdhd.body];
    var timescale = mdhdVer === 1 ? dv.getUint32(mdhd.body + 20) : dv.getUint32(mdhd.body + 12);

    var stsd = p.kid(stbl, 'stsd'), stts = p.kid(stbl, 'stts'), ctts = p.kid(stbl, 'ctts');
    var stss = p.kid(stbl, 'stss'), stsc = p.kid(stbl, 'stsc'), stsz = p.kid(stbl, 'stsz');
    var stco = p.kid(stbl, 'stco'), co64 = p.kid(stbl, 'co64');
    if (!stsd || !stts || !stsc || !stsz || (!stco && !co64)) throw new Error('Struktur MP4 tidak didukung');
    if (dv.getUint32(stsd.body + 4) !== 1) throw new Error('MP4 dengan banyak deskripsi sampel tidak didukung');

    // ukuran sampel
    var fixed = dv.getUint32(stsz.body + 4), n = dv.getUint32(stsz.body + 8), i, j;
    var size = new Uint32Array(n);
    for (i = 0; i < n; i++) size[i] = fixed ? fixed : dv.getUint32(stsz.body + 12 + i * 4);

    // durasi sampel
    var dur = new Uint32Array(n), cnt = dv.getUint32(stts.body + 4), si = 0;
    for (i = 0; i < cnt; i++) {
      var c = dv.getUint32(stts.body + 8 + i * 8), d = dv.getUint32(stts.body + 12 + i * 8);
      for (j = 0; j < c && si < n; j++) dur[si++] = d;
    }

    // composition offset
    var cto = new Int32Array(n), cttsVer = 0;
    if (ctts) {
      cttsVer = p.u8[ctts.body];
      cnt = dv.getUint32(ctts.body + 4); si = 0;
      for (i = 0; i < cnt; i++) {
        var cc = dv.getUint32(ctts.body + 8 + i * 8), oo = dv.getInt32(ctts.body + 12 + i * 8);
        for (j = 0; j < cc && si < n; j++) cto[si++] = oo;
      }
    }

    // sync sample
    var sync = new Uint8Array(n);
    if (stss) {
      cnt = dv.getUint32(stss.body + 4);
      for (i = 0; i < cnt; i++) {
        var idx = dv.getUint32(stss.body + 8 + i * 4) - 1;
        if (idx >= 0 && idx < n) sync[idx] = 1;
      }
    } else { sync.fill(1); }

    // chunk offsets
    var chunkOff = [];
    if (stco) {
      cnt = dv.getUint32(stco.body + 4);
      for (i = 0; i < cnt; i++) chunkOff.push(dv.getUint32(stco.body + 8 + i * 4));
    } else {
      cnt = dv.getUint32(co64.body + 4);
      for (i = 0; i < cnt; i++) chunkOff.push(Number(dv.getBigUint64(co64.body + 8 + i * 8)));
    }
    var scCnt = dv.getUint32(stsc.body + 4), sc = [];
    for (i = 0; i < scCnt; i++) sc.push({ first: dv.getUint32(stsc.body + 8 + i * 12), spc: dv.getUint32(stsc.body + 12 + i * 12) });

    var offset = new Float64Array(n), s = 0;
    for (i = 0; i < sc.length; i++) {
      var lastChunk = (i + 1 < sc.length) ? sc[i + 1].first - 1 : chunkOff.length;
      for (var ch = sc[i].first; ch <= lastChunk; ch++) {
        var off = chunkOff[ch - 1];
        for (j = 0; j < sc[i].spc && s < n; j++) { offset[s] = off; off += size[s]; s++; }
      }
    }
    if (s !== n) throw new Error('Tabel sampel MP4 tidak konsisten');

    var dts = new Float64Array(n), acc = 0;
    for (i = 0; i < n; i++) { dts[i] = acc; acc += dur[i]; }

    return {
      trak: trak, tkhd: tkhd, mdia: mdia, mdhd: mdhd, hdlr: hdlr, minf: minf, stbl: stbl, stsd: stsd,
      handler: handler, timescale: timescale, n: n, size: size, dur: dur, cto: cto, cttsVer: cttsVer,
      hasCtts: !!ctts, hasStss: !!stss, sync: sync, offset: offset, dts: dts, total: acc
    };
  }

  function setDuration(bytes, kind, value) {
    // bytes = salinan box penuh (header 8 byte). kind: 'mvhd'|'mdhd'|'tkhd'
    var dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var ver = bytes[8], b = 8;
    var pos;
    if (kind === 'tkhd') pos = ver === 1 ? b + 4 + 8 + 8 + 4 + 4 : b + 4 + 4 + 4 + 4 + 4;
    else pos = ver === 1 ? b + 4 + 8 + 8 + 4 : b + 4 + 4 + 4 + 4;
    if (ver === 1) dv.setBigUint64(pos, BigInt(Math.round(value)));
    else dv.setUint32(pos, Math.round(value));
  }
  function movieTimescale(p, mvhd) {
    return p.u8[mvhd.body] === 1 ? p.dv.getUint32(mvhd.body + 20) : p.dv.getUint32(mvhd.body + 12);
  }

  function rle(values) {
    var out = [], prev = null, c = 0;
    for (var i = 0; i < values.length; i++) {
      if (values[i] === prev) c++;
      else { if (prev !== null) out.push(c, prev); prev = values[i]; c = 1; }
    }
    if (prev !== null) out.push(c, prev);
    return out;
  }

  function buildMoov(p, mvhd, tracks, ranges, base, mvTs) {
    // tracks: track terpilih; ranges: [s,e) per track; base: offset awal data di file
    var parts = [], maxDur = 0, cursor = base, trakBoxes = [];
    for (var t = 0; t < tracks.length; t++) {
      var tr = tracks[t], s = ranges[t][0], e = ranges[t][1], cnt = e - s, i;
      var durs = [], ctos = [], sizes = [], syncIdx = [], mdur = 0, dsize = 0;
      for (i = s; i < e; i++) {
        durs.push(tr.dur[i]); ctos.push(tr.cto[i]); sizes.push(tr.size[i]);
        if (tr.sync[i]) syncIdx.push(i - s + 1);
        mdur += tr.dur[i]; dsize += tr.size[i];
      }
      var sttsRuns = rle(durs);
      var sttsBox = mk('stts', [u32bytes([0, sttsRuns.length / 2]), u32bytes(sttsRuns)]);
      var stscBox = mk('stsc', [u32bytes([0, 1, 1, cnt, 1])]);
      var stszBox = mk('stsz', [u32bytes([0, 0, cnt]), u32bytes(sizes)]);
      var stcoBox = mk('stco', [u32bytes([0, 1, cursor])]);
      var stblList = [p.raw(tr.stsd), sttsBox];
      if (tr.hasCtts) {
        var cr = rle(ctos);
        stblList.push(mk('ctts', [u32bytes([tr.cttsVer << 24, cr.length / 2]), i32bytes(cr)]));
      }
      if (tr.hasStss) stblList.push(mk('stss', [u32bytes([0, syncIdx.length]), u32bytes(syncIdx)]));
      stblList.push(stscBox, stszBox, stcoBox);
      var stbl = mk('stbl', stblList);

      var minfList = [], mk2 = p.kids(tr.minf);
      for (i = 0; i < mk2.length; i++) if (mk2[i].type !== 'stbl') minfList.push(p.raw(mk2[i]));
      minfList.push(stbl);
      var minf = mk('minf', minfList);

      var mdhdB = new Uint8Array(p.raw(tr.mdhd)); setDuration(mdhdB, 'mdhd', mdur);
      var mdia = mk('mdia', [mdhdB, p.raw(tr.hdlr), minf]);

      var movDur = Math.round(mdur / tr.timescale * mvTs);
      if (movDur > maxDur) maxDur = movDur;
      var tkhdB = new Uint8Array(p.raw(tr.tkhd)); setDuration(tkhdB, 'tkhd', movDur);
      trakBoxes.push(mk('trak', [tkhdB, mdia]));
      cursor += dsize;
    }
    var mvhdB = new Uint8Array(p.raw(mvhd)); setDuration(mvhdB, 'mvhd', maxDur);
    return mk('moov', [mvhdB].concat(trakBoxes));
  }

  function split(ab, partSeconds, opts) {
    opts = opts || {};
    var minTail = opts.minTail == null ? 3 : opts.minTail;
    var p = new Parser(ab);
    var top = p.boxes(0, ab.byteLength), i, moov = null, ftyp = null;
    for (i = 0; i < top.length; i++) {
      if (top[i].type === 'moov') moov = top[i];
      else if (top[i].type === 'ftyp') ftyp = top[i];
      else if (top[i].type === 'moof') throw new Error('MP4 fragmented tidak didukung');
    }
    if (!moov) throw new Error('Bukan file MP4 yang valid (moov tidak ditemukan)');
    var mvhd = p.kid(moov, 'mvhd');
    if (!mvhd) throw new Error('mvhd tidak ditemukan');
    var mvTs = movieTimescale(p, mvhd);

    var tracks = [], kids = p.kids(moov);
    for (i = 0; i < kids.length; i++) {
      if (kids[i].type !== 'trak') continue;
      var tr = parseTrack(p, kids[i]);
      if (tr && (tr.handler === 'vide' || tr.handler === 'soun') && tr.n > 0) tracks.push(tr);
    }
    var video = null;
    for (i = 0; i < tracks.length; i++) if (tracks[i].handler === 'vide') { video = tracks[i]; break; }
    if (!video) throw new Error('Track video tidak ditemukan');

    var vTs = video.timescale, total = video.total / vTs;
    var nParts = Math.max(1, Math.ceil(total / partSeconds - 1e-9));
    if (nParts > 1 && (total - (nParts - 1) * partSeconds) < minTail) nParts--;

    // titik potong pada video (keyframe sebelum k*partSeconds)
    var cut = [0], k;
    for (k = 1; k < nParts; k++) {
      var target = k * partSeconds * vTs, best = -1;
      for (i = 0; i < video.n; i++) {
        if (video.dts[i] > target) break;
        if (video.sync[i]) best = i;
      }
      if (best <= cut[cut.length - 1]) {
        best = -1;
        for (i = cut[cut.length - 1] + 1; i < video.n; i++) if (video.sync[i]) { best = i; break; }
        if (best < 0) break;
      }
      cut.push(best);
    }
    cut.push(video.n);
    var realParts = cut.length - 1;

    var ftypBytes = ftyp ? p.raw(ftyp) : mk('ftyp', [enc('isom'), u32bytes([512]), enc('isomiso2mp41')]);
    var result = [];
    for (k = 0; k < realParts; k++) {
      var startT = video.dts[cut[k]] / vTs;
      var endT = (k + 1 < realParts) ? video.dts[cut[k + 1]] / vTs : Infinity;
      var sel = [], ranges = [];
      for (var t = 0; t < tracks.length; t++) {
        var tr2 = tracks[t], s, e;
        if (tr2 === video) { s = cut[k]; e = cut[k + 1]; }
        else {
          s = tr2.n; e = tr2.n;
          for (i = 0; i < tr2.n; i++) { if (tr2.dts[i] / tr2.timescale >= startT - 1e-6) { s = i; break; } }
          if (endT === Infinity) e = tr2.n;
          else { e = tr2.n; for (i = s; i < tr2.n; i++) { if (tr2.dts[i] / tr2.timescale >= endT - 1e-6) { e = i; break; } } }
        }
        if (e > s) { sel.push(tr2); ranges.push([s, e]); }
      }
      var dataSize = 0, r;
      for (r = 0; r < sel.length; r++) for (i = ranges[r][0]; i < ranges[r][1]; i++) dataSize += sel[r].size[i];
      var moov0 = buildMoov(p, mvhd, sel, ranges, 0, mvTs);
      var base = ftypBytes.length + moov0.length + 8;
      var moov1 = buildMoov(p, mvhd, sel, ranges, base, mvTs);
      var out = new Uint8Array(base + dataSize);
      out.set(ftypBytes, 0);
      out.set(moov1, ftypBytes.length);
      var dvo = new DataView(out.buffer);
      dvo.setUint32(base - 8, dataSize + 8);
      out.set(enc('mdat'), base - 4);
      var pos = base;
      for (r = 0; r < sel.length; r++) {
        for (i = ranges[r][0]; i < ranges[r][1]; i++) {
          var o = sel[r].offset[i], sz = sel[r].size[i];
          out.set(p.u8.subarray(o, o + sz), pos);
          pos += sz;
        }
      }
      var segEnd = (k + 1 < realParts) ? endT : total;
      result.push({ data: out, start: startT, end: segEnd, duration: segEnd - startT });
    }
    return result;
  }

  var api = { split: split };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.Mp4Split = api;
})(typeof window !== 'undefined' ? window : globalThis);
