/*
 * SPDX-License-Identifier: GPL-2.0-only
 * SVGizer - Copyright (C) 2026 nikairo
 *
 * Este programa es software libre: puede redistribuirlo y/o modificarlo bajo los
 * términos de la Licencia Pública General GNU versión 2. Se distribuye SIN NINGUNA
 * GARANTÍA. Ver el archivo LICENSE para más detalles.
 */
/*
 * Motor de vectorización: corre dentro de un Web Worker para no congelar la interfaz.
 * El worker se arma con un Blob a partir de las funciones-módulo, así funciona también
 * abriendo index.html directo (file://). Si el navegador no permite el worker, se usa
 * el hilo principal como respaldo.
 */
function EngineModule(global) {
  'use strict';
  var Imaging = global.Imaging, Potrace = global.Potrace;
  var st = { img: null, cleanKey: null, data: null, anKey: null, an: null };

  /**
   * req: { imgKey, raw?, w, h, scale, ow, oh, p: {mode, tol, thr, invert, clean, colors, bgPick,
   *        removeBg, smooth, ctol, speck} }
   */
  function process(req) {
    var t0 = Date.now();
    if (req.raw) {
      st.img = { key: req.imgKey, raw: new Uint8ClampedArray(req.raw), w: req.w, h: req.h, scale: req.scale, ow: req.ow, oh: req.oh };
      st.cleanKey = null; st.anKey = null;
    }
    if (!st.img || st.img.key !== req.imgKey) throw new Error('NO_IMAGE');

    var I = st.img, p = req.p, s = I.scale;
    if (st.cleanKey !== p.clean) {
      st.data = Imaging.cleanup(I.raw, I.w, I.h, s, p.clean);
      st.cleanKey = p.clean; st.anKey = null;
    }
    var prep = { w: I.w, h: I.h, data: st.data };
    var labels, layers = [], detected = 0, colorsUsed = 0, bgAlpha = false, capped = false, rawCount = 0;

    if (p.mode === 'black') {
      labels = Imaging.labelBlack(prep, p.thr, p.invert);
      layers.push({ value: 1, hex: '#000000', isBg: false });
    } else {
      var anKey = p.tol + '|' + (p.bgPick ? p.bgPick.join(',') : 'auto');
      if (st.anKey !== anKey) { st.an = Imaging.analyze(prep, p.tol, p.bgPick); st.anKey = anKey; }
      var an = st.an;
      bgAlpha = an.bgAlpha; capped = an.capped; rawCount = an.rawCount;
      detected = Math.max(1, an.centers.length - (an.hasBgCluster ? 1 : 0));
      colorsUsed = p.mode === 'two' ? Math.min(2, detected) : (p.colors ? Math.min(p.colors, detected) : detected);
      var red = Imaging.reduce(an, colorsUsed);
      labels = Imaging.labelColors(prep, an.centers, red.map);
      red.centers.forEach(function (c, i) { layers.push({ value: i, hex: Imaging.hex(c.rgb), isBg: !!c.isBg }); });
    }

    var counts = new Uint32Array(256), i, n = labels.length;
    for (i = 0; i < n; i++) counts[labels[i]]++;
    layers.forEach(function (L) { L.share = counts[L.value] / n; });
    layers.sort(function (a, b) { return (b.isBg - a.isBg) || (b.share - a.share); });

    var opts = { turdsize: p.speck * s * s, alphamax: p.smooth, opttolerance: p.ctol * s, scale: 1 / s };
    var out = [];
    layers.forEach(function (L) {
      if (!L.share) return;
      if (L.isBg && p.removeBg && p.mode !== 'black') { out.push({ hex: L.hex, isBg: true, share: L.share, removed: true, d: '', paths: 0, nodes: 0 }); return; }
      var r = Potrace.trace(Imaging.maskOf(labels, L.value), I.w, I.h, opts);
      out.push({ hex: L.hex, isBg: L.isBg, share: L.share, d: r.d, paths: r.paths, nodes: r.nodes });
    });

    return {
      layers: out, detected: detected, colorsUsed: colorsUsed, bgAlpha: bgAlpha,
      capped: capped, rawCount: rawCount, ow: I.ow, oh: I.oh, ms: Date.now() - t0
    };
  }

  global.Engine = { process: process };
}
EngineModule(window);

/* ---------- lado del hilo principal ---------- */
window.EngineHost = (function () {
  'use strict';
  var worker = null, busy = false, pending = null, current = null, workerImg = null, localImg = null, seq = 0;

  function workerSource() {
    return [
      'var window = self;',
      PotraceModule.toString(), ImagingModule.toString(), EngineModule.toString(),
      'PotraceModule(self); ImagingModule(self); EngineModule(self);',
      'self.onmessage = function (e) {',
      '  try { postMessage({ id: e.data.id, ok: true, result: self.Engine.process(e.data) }); }',
      '  catch (err) { postMessage({ id: e.data.id, ok: false, error: String((err && err.message) || err) }); }',
      '};'
    ].join('\n');
  }

  function create() {
    try {
      var url = URL.createObjectURL(new Blob([workerSource()], { type: 'text/javascript' }));
      worker = new Worker(url);
      worker.onmessage = onMessage;
      worker.onerror = function (e) {
        e.preventDefault && e.preventDefault();
        // el worker murió o no pudo arrancar: seguir en el hilo principal
        killWorker();
        if (current) { var job = current; busy = false; current = null; start(job); }
      };
    } catch (e) {
      worker = null;
    }
  }
  function killWorker() {
    if (worker) { try { worker.terminate(); } catch (e) {} }
    worker = null; workerImg = null;
  }

  function message(job, withRaw) {
    var img = job.img, msg = { id: ++seq, imgKey: img.key, w: img.w, h: img.h, scale: img.scale, ow: img.ow, oh: img.oh, p: job.p };
    if (withRaw) msg.raw = img.raw.buffer.slice(0);
    return msg;
  }

  function finish(job, ok, payload) {
    busy = false; current = null;
    if (ok) job.done(payload); else job.fail(payload);
    if (pending) { var next = pending; pending = null; start(next); }
  }

  function start(job) {
    busy = true; current = job;
    if (worker) {
      var withRaw = workerImg !== job.img.key;
      var msg = message(job, withRaw);
      job.id = msg.id;
      workerImg = job.img.key;
      worker.postMessage(msg, withRaw ? [msg.raw] : []);
      return;
    }
    // respaldo: hilo principal (dejar que la UI pinte el spinner primero)
    var localRaw = localImg !== job.img.key;
    localImg = job.img.key;
    setTimeout(function () {
      var res, ok = true;
      try { res = window.Engine.process(message(job, localRaw)); }
      catch (e) { ok = false; res = String((e && e.message) || e); }
      finish(job, ok, res);
    }, 16);
  }

  function onMessage(e) {
    var d = e.data, job = current;
    if (!job || d.id !== job.id) return;
    if (!d.ok && d.error === 'NO_IMAGE') { workerImg = null; busy = false; current = null; start(job); return; }
    finish(job, d.ok, d.ok ? d.result : d.error);
  }

  create();

  return {
    /** job: { img: {key, raw, w, h, scale, ow, oh}, p, done(result), fail(error) } */
    run: function (job) {
      if (busy) { pending = job; return; }
      start(job);
    },
    usingWorker: function () { return !!worker; }
  };
})();
