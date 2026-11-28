/*
 * SPDX-License-Identifier: GPL-2.0-only
 * SVGizer - Copyright (C) 2026 nikairo
 *
 * Este programa es software libre: puede redistribuirlo y/o modificarlo bajo los
 * términos de la Licencia Pública General GNU versión 2. Se distribuye SIN NINGUNA
 * GARANTÍA. Ver el archivo LICENSE para más detalles.
 */
/*
 * Análisis de imagen: limpieza, detección de colores, fondo y máscaras por color.
 * Sin dependencias del DOM: se ejecuta en el Web Worker (o en el hilo principal como respaldo).
 */
function ImagingModule(global) {
  'use strict';

  var MAX_COLORS = 16;
  var MIN_SHARE = 0.0015;   // un color necesita al menos 0.15% de píxeles para ser "real"

  /* ---------- color ---------- */
  function srgbToLinear(c) {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  }
  function rgbToLab(r, g, b) {
    var R = srgbToLinear(r), G = srgbToLinear(g), B = srgbToLinear(b);
    var x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
    var y = (R * 0.2126 + G * 0.7152 + B * 0.0722);
    var z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    function f(t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; }
    var fx = f(x), fy = f(y), fz = f(z);
    return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
  }
  function dist(a, b) {
    var d0 = a[0] - b[0], d1 = a[1] - b[1], d2 = a[2] - b[2];
    return Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2);
  }
  function hex(rgb) {
    return '#' + rgb.map(function (v) {
      var s = Math.round(v).toString(16);
      return s.length < 2 ? '0' + s : s;
    }).join('');
  }

  /* ---------- limpieza previa (box blur x2 ≈ gaussiano) ---------- */
  function boxBlur(src, w, h, r) {
    if (r < 1) return src;
    var tmp = new Float32Array(w * h * 4), out = new Uint8ClampedArray(src.length);
    var x, y, c, i, acc, k, win = 2 * r + 1;
    for (y = 0; y < h; y++) {
      for (c = 0; c < 4; c++) {
        acc = 0;
        for (k = -r; k <= r; k++) acc += src[(y * w + Math.min(w - 1, Math.max(0, k))) * 4 + c];
        for (x = 0; x < w; x++) {
          tmp[(y * w + x) * 4 + c] = acc / win;
          i = Math.min(w - 1, x + r + 1); k = Math.max(0, x - r);
          acc += src[(y * w + i) * 4 + c] - src[(y * w + k) * 4 + c];
        }
      }
    }
    for (x = 0; x < w; x++) {
      for (c = 0; c < 4; c++) {
        acc = 0;
        for (k = -r; k <= r; k++) acc += tmp[(Math.min(h - 1, Math.max(0, k)) * w + x) * 4 + c];
        for (y = 0; y < h; y++) {
          out[(y * w + x) * 4 + c] = acc / win;
          i = Math.min(h - 1, y + r + 1); k = Math.max(0, y - r);
          acc += tmp[(i * w + x) * 4 + c] - tmp[(k * w + x) * 4 + c];
        }
      }
    }
    return out;
  }

  function cleanup(raw, w, h, scale, amount) {
    var r = Math.round(amount * scale * 0.75);
    return r > 0 ? boxBlur(boxBlur(raw, w, h, r), w, h, r) : raw;
  }

  /* ---------- análisis de colores ---------- */
  function binOf(r, g, b) { return ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3); }

  /**
   * @param prep {w,h,data}
   * @param tolerance distancia Lab para considerar dos colores el mismo
   * @param bgPick [r,g,b] opcional: color elegido a mano como fondo
   */
  function analyze(prep, tolerance, bgPick) {
    var d = prep.data, n = prep.w * prep.h, i, b;
    var count = new Uint32Array(32768), sr = new Float64Array(32768), sg = new Float64Array(32768), sb = new Float64Array(32768);
    var opaque = 0;
    for (i = 0; i < n; i++) {
      if (d[i * 4 + 3] < 128) continue;
      opaque++;
      b = binOf(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]);
      count[b]++; sr[b] += d[i * 4]; sg[b] += d[i * 4 + 1]; sb[b] += d[i * 4 + 2];
    }
    var bins = [];
    for (b = 0; b < 32768; b++) {
      if (!count[b]) continue;
      var rgb = [sr[b] / count[b], sg[b] / count[b], sb[b] / count[b]];
      bins.push({ count: count[b], rgb: rgb, lab: rgbToLab(rgb[0], rgb[1], rgb[2]) });
    }
    bins.sort(function (a, c) { return c.count - a.count; });

    // picos: el bin más poblado de cada zona de color se vuelve "semilla"
    var minCount = Math.max(4, opaque * MIN_SHARE), centers = [], j, best, bd, dd;
    for (i = 0; i < bins.length; i++) {
      best = -1; bd = Infinity;
      for (j = 0; j < centers.length; j++) {
        dd = dist(bins[i].lab, centers[j].lab);
        if (dd < bd) { bd = dd; best = j; }
      }
      if (best >= 0 && bd < tolerance) centers[best].count += bins[i].count;
      else if (bins[i].count >= minCount) centers.push({ lab: bins[i].lab, rgb: bins[i].rgb, count: bins[i].count });
    }
    if (!centers.length && bins.length) centers.push({ lab: bins[0].lab, rgb: bins[0].rgb, count: bins[0].count });
    removeRamps(centers);
    var rawCount = centers.length;
    while (centers.length > MAX_COLORS) mergeClosest(centers);

    // fondo: elegido a mano, transparencia, o color dominante en los bordes
    var bg = -1, bgAlpha = false;
    if (bgPick) {
      var pl = rgbToLab(bgPick[0], bgPick[1], bgPick[2]);
      bd = Infinity;
      for (j = 0; j < centers.length; j++) { dd = dist(pl, centers[j].lab); if (dd < bd) { bd = dd; bg = j; } }
    } else {
      var bc = borderCounts(prep, centers);
      if (n - opaque > n * 0.01 && bc.alpha >= bc.total * 0.25) bgAlpha = true;
      else {
        var mx = 0;
        for (j = 0; j < centers.length; j++) if (bc.c[j] > mx) { mx = bc.c[j]; bg = j; }
        if (mx < bc.total * 0.4) bg = -1;
      }
    }
    for (j = 0; j < centers.length; j++) centers[j].isBg = j === bg;
    return { centers: centers, bgAlpha: bgAlpha, hasBgCluster: bg >= 0, capped: rawCount > MAX_COLORS, rawCount: rawCount };
  }

  // Un color chico que cae "en el camino" entre dos colores grandes suele ser
  // el degradado del antialiasing de su borde, no un color real: se descarta.
  function removeRamps(centers) {
    var changed = true, i, a, b, A, B, C, ab;
    while (changed && centers.length > 2) {
      changed = false;
      for (i = centers.length - 1; i >= 0 && !changed; i--) {
        C = centers[i];
        for (a = 0; a < centers.length && !changed; a++) {
          A = centers[a];
          if (a === i || A.count < C.count * 2) continue;
          for (b = a + 1; b < centers.length; b++) {
            B = centers[b];
            if (b === i || B.count < C.count * 2) continue;
            ab = dist(A.lab, B.lab);
            if (ab > 0 && dist(A.lab, C.lab) + dist(C.lab, B.lab) <= ab * 1.1) {
              centers.splice(i, 1); changed = true; break;
            }
          }
        }
      }
    }
  }

  function mergeClosest(centers, keepBg) {
    var bi = 0, bj = 1, bd = Infinity, i, j, dd;
    for (i = 0; i < centers.length; i++) for (j = i + 1; j < centers.length; j++) {
      if (keepBg && (centers[i].isBg || centers[j].isBg)) continue;
      dd = dist(centers[i].lab, centers[j].lab);
      if (dd < bd) { bd = dd; bi = i; bj = j; }
    }
    var a = centers[bi], b = centers[bj];
    var keep = a.isBg ? a : b.isBg ? b : (a.count >= b.count ? a : b);
    var merged = {
      lab: keep.lab, rgb: keep.rgb, count: a.count + b.count, isBg: !!(a.isBg || b.isBg),
      members: (a.members || []).concat(b.members || [])
    };
    centers.splice(bj, 1);
    centers[bi] = merged;
  }

  function nearestLUT(centers) {
    var lut = new Int16Array(32768).fill(-1);
    return function (r, g, b) {
      var k = binOf(r, g, b), v = lut[k];
      if (v >= 0) return v;
      var lab = rgbToLab((r & 0xF8) + 4, (g & 0xF8) + 4, (b & 0xF8) + 4), bd = Infinity, j, dd;
      v = 0;
      for (j = 0; j < centers.length; j++) {
        dd = dist(lab, centers[j].lab);
        if (dd < bd) { bd = dd; v = j; }
      }
      lut[k] = v;
      return v;
    };
  }

  function borderCounts(prep, centers) {
    var d = prep.data, w = prep.w, h = prep.h, near = nearestLUT(centers);
    var res = { c: new Array(centers.length).fill(0), alpha: 0, total: 0 };
    function visit(x, y) {
      var i = (y * w + x) * 4;
      res.total++;
      if (d[i + 3] < 128) res.alpha++;
      else res.c[near(d[i], d[i + 1], d[i + 2])]++;
    }
    var x, y;
    for (x = 0; x < w; x++) { visit(x, 0); visit(x, h - 1); }
    for (y = 1; y < h - 1; y++) { visit(0, y); visit(w - 1, y); }
    return res;
  }

  /* ---------- reducción y etiquetas por píxel ---------- */
  // Devuelve los grupos reducidos y un mapa color original -> grupo.
  function reduce(analysis, inks) {
    var centers = analysis.centers.map(function (c, i) { return Object.assign({}, c, { members: [i] }); });
    var target = Math.max(1, inks) + (analysis.hasBgCluster ? 1 : 0);
    // al reducir solo se fusionan colores de tinta entre sí; el fondo queda aparte
    while (centers.length > target) mergeClosest(centers, analysis.hasBgCluster);
    var map = new Uint8Array(analysis.centers.length);
    centers.forEach(function (c, g) { c.members.forEach(function (m) { map[m] = g; }); });
    return { centers: centers, map: map };
  }

  function majorityFilter(lab, w, h) {
    var out = new Uint8Array(lab), x, y, i, v, cnt = new Uint16Array(256), vals = [], k, best, bc, dx, dy, u;
    for (y = 1; y < h - 1; y++) {
      for (x = 1; x < w - 1; x++) {
        i = y * w + x; v = lab[i];
        if (lab[i - 1] === v && lab[i + 1] === v && lab[i - w] === v && lab[i + w] === v) continue;
        vals.length = 0;
        for (dy = -1; dy <= 1; dy++) for (dx = -1; dx <= 1; dx++) {
          u = lab[i + dy * w + dx];
          if (!cnt[u]) vals.push(u);
          cnt[u]++;
        }
        best = v; bc = cnt[v];
        for (k = 0; k < vals.length; k++) if (cnt[vals[k]] > bc) { bc = cnt[vals[k]]; best = vals[k]; }
        if (best !== v && bc >= 5) out[i] = best;
        for (k = 0; k < vals.length; k++) cnt[vals[k]] = 0;
      }
    }
    return out;
  }

  var ALPHA = 255;

  // Cada píxel va a su color original más cercano y luego al grupo reducido de ese color.
  function labelColors(prep, origCenters, map) {
    var d = prep.data, n = prep.w * prep.h, lab = new Uint8Array(n), near = nearestLUT(origCenters), i;
    for (i = 0; i < n; i++) {
      lab[i] = d[i * 4 + 3] < 128 ? ALPHA : map[near(d[i * 4], d[i * 4 + 1], d[i * 4 + 2])];
    }
    return majorityFilter(lab, prep.w, prep.h);
  }

  function labelBlack(prep, threshold, invert) {
    var d = prep.data, n = prep.w * prep.h, lab = new Uint8Array(n), i, l, ink;
    for (i = 0; i < n; i++) {
      if (d[i * 4 + 3] < 128) { lab[i] = 0; continue; }
      l = 0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2];
      ink = l < threshold;
      lab[i] = (ink !== invert) ? 1 : 0;
    }
    return lab;
  }

  function maskOf(labels, value) {
    var m = new Uint8Array(labels.length), i;
    for (i = 0; i < labels.length; i++) if (labels[i] === value) m[i] = 1;
    return m;
  }

  global.Imaging = {
    cleanup: cleanup,
    analyze: analyze,
    reduce: reduce,
    labelColors: labelColors,
    labelBlack: labelBlack,
    maskOf: maskOf,
    hex: hex
  };
}
ImagingModule(window);
