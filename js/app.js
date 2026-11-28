/*
 * SPDX-License-Identifier: GPL-2.0-only
 * SVGizer - Copyright (C) 2026 nikairo
 *
 * Este programa es software libre: puede redistribuirlo y/o modificarlo bajo los
 * términos de la Licencia Pública General GNU versión 2. Se distribuye SIN NINGUNA
 * GARANTÍA. Ver el archivo LICENSE para más detalles.
 */
(function () {
  'use strict';

  /* ---------- textos ---------- */
  var I18N = {
    es: {
      dropTitle: 'Cargar imagen', dropHint: 'Arrastrá, hacé clic o pegá (Ctrl+V)',
      presetTitle: 'Preset', presetLogo: 'Logo nítido', presetLine: 'Line art', presetJpg: 'JPG ruidoso',
      modeTitle: 'Colores', modeBlack: 'Negro', modeTwo: '2 colores', modeAuto: 'Auto',
      colorCount: 'Cantidad de colores', colorTol: 'Tolerancia de color', colorTolHint: 'Más alto = fusiona colores parecidos',
      threshold: 'Umbral', invert: 'Invertir (claro sobre oscuro)', removeBg: 'Quitar fondo',
      bgAuto: 'Fondo: automático', bgPicked: 'Fondo: elegido a mano', bgAlpha: 'Fondo: transparente', bgNone: 'Fondo: no detectado',
      bgAutoBtn: 'volver a automático', pickTip: 'Clic para elegir el fondo', bgSet: 'Fondo elegido',
      swatchHint: 'Clic en un color para ocultarlo del SVG',
      curvesTitle: 'Curvas', smooth: 'Suavizado', smoothHint: 'Bajo = más esquinas, alto = más curvas',
      curveTol: 'Tolerancia de curva', curveTolHint: 'Más alto = menos nodos, menos fiel',
      speckle: 'Eliminar manchas', speckleHint: 'Ignora islas menores a N px²',
      cleanup: 'Limpieza previa', cleanupHint: 'Suaviza ruido de JPG antes de trazar',
      exportTitle: 'Exportar', useMm: 'Tamaño en mm', widthMm: 'Ancho', heightMm: 'Alto: {h} mm',
      download: 'Descargar SVG', copy: 'Copiar SVG', reset: 'Restablecer ajustes', resetDone: 'Ajustes restablecidos',
      original: 'Original', emptyMsg: 'Cargá una imagen para empezar',
      fit: 'Ajustar', outline: 'Solo curvas', detected: 'Detectados: {n}', bg: 'fondo', hidden: 'oculto',
      sPaths: 'paths', sNodes: 'nodos', sColors: 'colores', sSize: 'tamaño', sTime: 'tiempo', nodesShort: 'n',
      copied: 'SVG copiado al portapapeles', copyFail: 'No se pudo copiar', badFile: 'Ese archivo no es una imagen válida',
      tooBig: 'Imagen demasiado grande ({w}×{h}). Máximo {max} px por lado.',
      warnPhoto: 'La imagen tiene muchos colores ({n}), ¿es una foto? Se limitó a 16. Para fotos conviene el modo Negro o pocos colores.',
      warnNodes: 'Muchos nodos ({n}). Fusion puede ir lento: subí "Tolerancia de curva" o "Eliminar manchas".',
      warnEmpty: 'No quedó ninguna forma. Revisá el umbral, los colores ocultos o "Quitar fondo".',
      error: 'Error al procesar: {e}', theme: 'Tema claro/oscuro',
      source: 'código fuente', legalNoWarranty: 'Software libre, sin ninguna garantía.', legalBasedOn: 'Trazado basado en'
    },
    en: {
      dropTitle: 'Load image', dropHint: 'Drag, click or paste (Ctrl+V)',
      presetTitle: 'Preset', presetLogo: 'Sharp logo', presetLine: 'Line art', presetJpg: 'Noisy JPG',
      modeTitle: 'Colors', modeBlack: 'Black', modeTwo: '2 colors', modeAuto: 'Auto',
      colorCount: 'Number of colors', colorTol: 'Color tolerance', colorTolHint: 'Higher = merges similar colors',
      threshold: 'Threshold', invert: 'Invert (light on dark)', removeBg: 'Remove background',
      bgAuto: 'Background: automatic', bgPicked: 'Background: picked', bgAlpha: 'Background: transparent', bgNone: 'Background: not detected',
      bgAutoBtn: 'back to automatic', pickTip: 'Click to pick the background', bgSet: 'Background picked',
      swatchHint: 'Click a color to hide it from the SVG',
      curvesTitle: 'Curves', smooth: 'Smoothing', smoothHint: 'Low = more corners, high = more curves',
      curveTol: 'Curve tolerance', curveTolHint: 'Higher = fewer nodes, less accurate',
      speckle: 'Remove specks', speckleHint: 'Ignores islands smaller than N px²',
      cleanup: 'Pre-cleanup', cleanupHint: 'Smooths JPG noise before tracing',
      exportTitle: 'Export', useMm: 'Size in mm', widthMm: 'Width', heightMm: 'Height: {h} mm',
      download: 'Download SVG', copy: 'Copy SVG', reset: 'Reset settings', resetDone: 'Settings reset',
      original: 'Original', emptyMsg: 'Load an image to start',
      fit: 'Fit', outline: 'Curves only', detected: 'Detected: {n}', bg: 'background', hidden: 'hidden',
      sPaths: 'paths', sNodes: 'nodes', sColors: 'colors', sSize: 'size', sTime: 'time', nodesShort: 'n',
      copied: 'SVG copied to clipboard', copyFail: 'Could not copy', badFile: 'That file is not a valid image',
      tooBig: 'Image too large ({w}×{h}). Max {max} px per side.',
      warnPhoto: 'The image has many colors ({n}) — is it a photo? Limited to 16. For photos use Black mode or few colors.',
      warnNodes: 'Lots of nodes ({n}). Fusion may get slow: raise "Curve tolerance" or "Remove specks".',
      warnEmpty: 'No shapes left. Check the threshold, hidden colors or "Remove background".',
      error: 'Processing error: {e}', theme: 'Light/dark theme',
      source: 'source code', legalNoWarranty: 'Free software, with absolutely no warranty.', legalBasedOn: 'Tracing based on'
    }
  };

  function $(id) { return document.getElementById(id); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  var lang = lsGet('svgizer-lang') || ((navigator.language || 'es').slice(0, 2) === 'es' ? 'es' : 'en');
  function t(key, vars) {
    var s = (I18N[lang] && I18N[lang][key]) || I18N.es[key] || key;
    if (vars) Object.keys(vars).forEach(function (k) { s = s.replace('{' + k + '}', vars[k]); });
    return s;
  }

  /* ---------- ajustes (persistentes) ---------- */
  var DEFAULTS = {
    mode: 'auto', tol: 16, thr: 128, invert: false, removeBg: true,
    smooth: 1, ctol: 0.2, speck: 6, clean: 0, useMm: false, mmW: 100
  };
  var PRESETS = {
    logo: { smooth: 1, ctol: 0.2, speck: 6, clean: 0, tol: 16 },
    lineart: { mode: 'black', thr: 150, smooth: 0.9, ctol: 0.3, speck: 12, clean: 0.5 },
    jpg: { smooth: 1.1, ctol: 0.4, speck: 25, clean: 1.5, tol: 24 }
  };
  var S = Object.assign({}, DEFAULTS);
  try { Object.assign(S, JSON.parse(lsGet('svgizer-settings') || '{}')); } catch (e) {}
  function saveSettings() {
    var o = {};
    Object.keys(DEFAULTS).forEach(function (k) { o[k] = S[k]; });
    lsSet('svgizer-settings', JSON.stringify(o));
  }

  // estado por imagen (no se guarda)
  var IMG = null;            // { key, el, name, raw, w, h, scale, ow, oh }
  var per = { colors: null, bgPick: null, hidden: {} };
  var result = null, svgText = '', imgSeq = 0;

  /* ---------- controles ---------- */
  var SLIDERS = {
    colors: function (v) { return v; },
    tol: function (v) { return v; },
    thr: function (v) { return v; },
    smooth: function (v) { return (+v).toFixed(2); },
    ctol: function (v) { return (+v).toFixed(2); },
    speck: function (v) { return v; },
    clean: function (v) { return (+v).toFixed(1); }
  };
  function showVal(id) { $(id + 'Out').textContent = SLIDERS[id]($(id).value); }

  Object.keys(SLIDERS).forEach(function (id) {
    $(id).addEventListener('input', function () {
      if (id === 'colors') per.colors = +$(id).value;
      else { S[id] = +$(id).value; saveSettings(); }
      showVal(id);
      markPreset();
      schedule();
    });
  });
  $('invert').addEventListener('change', function (e) { S.invert = e.target.checked; saveSettings(); schedule(); });
  $('removeBg').addEventListener('change', function (e) { S.removeBg = e.target.checked; saveSettings(); schedule(); });

  function syncUI() {
    ['tol', 'thr', 'smooth', 'ctol', 'speck', 'clean'].forEach(function (id) { $(id).value = S[id]; showVal(id); });
    $('invert').checked = S.invert;
    $('removeBg').checked = S.removeBg;
    $('useMm').checked = S.useMm;
    $('mmW').value = S.mmW;
    setMode(S.mode);
    markPreset();
    updateMm();
  }

  function setMode(m) {
    S.mode = m;
    document.body.setAttribute('data-mode-ui', m);
    document.querySelectorAll('#mode button').forEach(function (b) { b.classList.toggle('on', b.dataset.mode === m); });
  }
  $('mode').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    setMode(b.dataset.mode);
    saveSettings(); markPreset();
    schedule(0);
  });

  function markPreset() {
    document.querySelectorAll('#presets .chip').forEach(function (b) {
      var p = PRESETS[b.dataset.preset];
      b.classList.toggle('on', Object.keys(p).every(function (k) { return S[k] === p[k]; }));
    });
  }
  $('presets').addEventListener('click', function (e) {
    var b = e.target.closest('[data-preset]');
    if (!b) return;
    Object.assign(S, PRESETS[b.dataset.preset]);
    saveSettings(); syncUI(); schedule(0);
  });

  $('reset').addEventListener('click', function () {
    S = Object.assign({}, DEFAULTS);
    per = { colors: null, bgPick: null, hidden: {} };
    saveSettings(); syncUI(); toast(t('resetDone')); schedule(0);
  });

  /* ---------- exportación en mm ---------- */
  function updateMm() {
    $('mmRow').classList.toggle('disabled', !S.useMm);
    $('mmH').textContent = IMG ? t('heightMm', { h: fmtMm(S.mmW * IMG.oh / IMG.ow) }) : '';
  }
  function fmtMm(v) { return (Math.round(v * 100) / 100).toString(); }
  $('useMm').addEventListener('change', function (e) { S.useMm = e.target.checked; saveSettings(); updateMm(); buildSVG(); });
  $('mmW').addEventListener('input', function (e) {
    var v = parseFloat(e.target.value);
    if (!(v > 0)) return;
    S.mmW = v; saveSettings(); updateMm(); buildSVG();
  });

  /* ---------- idioma / tema ---------- */
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $('langBtn').textContent = lang === 'es' ? 'EN' : 'ES';
    $('themeBtn').title = t('theme');
    updateMm();
    if (result) renderMeta();
  }
  $('langBtn').addEventListener('click', function () {
    lang = lang === 'es' ? 'en' : 'es';
    lsSet('svgizer-lang', lang);
    applyLang();
  });
  $('themeBtn').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', cur);
    lsSet('svgizer-theme', cur);
  });

  /* ---------- carga de imagen ---------- */
  var MAX_INPUT_SIDE = 12000, MAX_INPUT_PIXELS = 80e6;
  var TARGET_SIDE = 1400, MAX_SIDE = 3000, MAX_UPSCALE = 4;

  function toast(msg, ms) {
    var el = $('toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { el.hidden = true; }, ms || 2200);
  }

  // escala de trabajo: se amplía un poco para que los bordes salgan más suaves
  function rasterize(img) {
    var ow = img.naturalWidth, oh = img.naturalHeight, side = Math.max(ow, oh);
    var s = Math.min(MAX_UPSCALE, Math.max(1, TARGET_SIDE / side));
    if (side * s > MAX_SIDE) s = MAX_SIDE / side;
    var w = Math.max(1, Math.round(ow * s)), h = Math.max(1, Math.round(oh * s));
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, w, h);
    return { raw: ctx.getImageData(0, 0, w, h).data, w: w, h: h, scale: s, ow: ow, oh: oh };
  }

  function loadURL(url, name) {
    var img = new Image();
    img.onload = function () {
      var ow = img.naturalWidth, oh = img.naturalHeight;
      if (!ow || !oh) { toast(t('badFile')); return; }
      if (Math.max(ow, oh) > MAX_INPUT_SIDE || ow * oh > MAX_INPUT_PIXELS) {
        toast(t('tooBig', { w: ow, h: oh, max: MAX_INPUT_SIDE }), 4000); return;
      }
      var r;
      try { r = rasterize(img); } catch (e) { toast(t('error', { e: e.message }), 4000); return; }
      IMG = Object.assign(r, { key: ++imgSeq, el: img, name: (name || 'imagen').replace(/\.[^.]+$/, '') || 'imagen' });
      per = { colors: null, bgPick: null, hidden: {} };
      result = null;
      $('srcImg').src = url;
      $('fileName').textContent = name || '';
      document.body.classList.add('has-image');
      updateMm();
      fitView();
      schedule(0);
    };
    img.onerror = function () { toast(t('badFile')); };
    img.src = url;
  }
  function loadFile(f) {
    if (!f || !/^image\//.test(f.type)) { toast(t('badFile')); return; }
    loadURL(URL.createObjectURL(f), f.name);
  }

  $('file').addEventListener('change', function (e) { loadFile(e.target.files[0]); e.target.value = ''; });
  var drop = $('drop'), dragDepth = 0;
  document.addEventListener('dragenter', function (e) { e.preventDefault(); dragDepth++; drop.classList.add('over'); });
  document.addEventListener('dragover', function (e) { e.preventDefault(); });
  document.addEventListener('dragleave', function () { if (--dragDepth <= 0) { dragDepth = 0; drop.classList.remove('over'); } });
  document.addEventListener('drop', function (e) {
    e.preventDefault(); dragDepth = 0; drop.classList.remove('over');
    if (e.dataTransfer && e.dataTransfer.files[0]) loadFile(e.dataTransfer.files[0]);
  });
  document.addEventListener('paste', function (e) {
    var items = (e.clipboardData && e.clipboardData.items) || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image/') === 0) { loadFile(items[i].getAsFile()); break; }
    }
  });

  /* ---------- procesamiento (en el worker) ---------- */
  var timer = null;
  function schedule(delay) {
    if (!IMG) return;
    clearTimeout(timer);
    $('busy').hidden = false;
    timer = setTimeout(run, delay == null ? 120 : delay);
  }

  function run() {
    var img = IMG;
    EngineHost.run({
      img: img,
      p: {
        mode: S.mode, tol: S.tol, thr: S.thr, invert: S.invert, clean: S.clean,
        colors: per.colors, bgPick: per.bgPick, removeBg: S.removeBg,
        smooth: S.smooth, ctol: S.ctol, speck: S.speck
      },
      done: function (r) {
        if (img !== IMG) return;
        $('busy').hidden = true;
        result = r;
        if (S.mode !== 'black') {
          var c = $('colors');
          c.max = r.detected;
          c.value = r.colorsUsed;
          $('colorsOut').textContent = r.colorsUsed;
        }
        buildSVG();
      },
      fail: function (err) {
        $('busy').hidden = true;
        toast(t('error', { e: err }), 5000);
      }
    });
  }

  function visibleLayers() {
    if (!result) return [];
    return result.layers.filter(function (L) { return !L.removed && L.d && !per.hidden[L.hex]; });
  }

  function buildSVG() {
    if (!result) return;
    var W = result.ow, H = result.oh, idx = 0;
    var groups = visibleLayers().map(function (L) {
      idx++;
      var id = (L.isBg ? 'fondo' : 'color-' + idx) + '-' + L.hex.slice(1);
      return '  <g id="' + id + '" fill="' + L.hex + '">\n    <path fill-rule="evenodd" d="' + L.d + '"/>\n  </g>';
    });
    var size = S.useMm
      ? 'width="' + fmtMm(S.mmW) + 'mm" height="' + fmtMm(S.mmW * H / W) + 'mm"'
      : 'width="' + W + '" height="' + H + '"';
    svgText = '<?xml version="1.0" encoding="UTF-8"?>\n' +
      '<svg xmlns="http://www.w3.org/2000/svg" ' + size + ' viewBox="0 0 ' + W + ' ' + H + '">\n' +
      groups.join('\n') + '\n</svg>\n';
    // la vista previa siempre en px (el tamaño lo maneja el visor)
    $('outStage').innerHTML = svgText.replace(/^<\?xml[^>]*>\s*/, '').replace(/width="[^"]*" height="[^"]*"/, 'width="' + W + '" height="' + H + '"');
    $('download').disabled = $('copy').disabled = !groups.length;
    renderMeta();
  }

  var NODE_WARN = 30000, NODE_WARN_LAYER = 15000;

  function renderMeta() {
    var r = result, sw = $('swatches');
    sw.innerHTML = '';
    if (S.mode !== 'black') {
      r.layers.forEach(function (L) {
        if (L.removed || !L.share) return;
        var b = document.createElement('button');
        var off = !!per.hidden[L.hex];
        b.className = 'sw' + (L.isBg ? ' bg' : '') + (off ? ' off' : '') + (L.nodes > NODE_WARN_LAYER ? ' heavy' : '');
        b.title = L.hex + (L.isBg ? ' (' + t('bg') + ')' : '') + (off ? ' — ' + t('hidden') : '') +
          ' · ' + L.paths + ' ' + t('sPaths') + ' · ' + L.nodes + ' ' + t('sNodes');
        b.innerHTML = '<i style="background:' + L.hex + '"></i>' + (L.share * 100).toFixed(1) + '% · ' +
          L.nodes.toLocaleString() + ' ' + t('nodesShort');
        b.addEventListener('click', function () {
          if (per.hidden[L.hex]) delete per.hidden[L.hex]; else per.hidden[L.hex] = true;
          buildSVG();
        });
        sw.appendChild(b);
      });
      $('detectedHint').textContent = t('detected', { n: r.detected });
      $('bgState').textContent = per.bgPick ? t('bgPicked') : r.bgAlpha ? t('bgAlpha') :
        r.layers.some(function (L) { return L.isBg; }) ? t('bgAuto') : t('bgNone');
      $('bgAuto').hidden = !per.bgPick;
    }

    var vis = visibleLayers(), paths = 0, nodes = 0;
    vis.forEach(function (L) { paths += L.paths; nodes += L.nodes; });
    var kb = new Blob([svgText]).size / 1024;
    $('stats').innerHTML =
      '<span><b>' + vis.length + '</b> ' + t('sColors') + '</span>' +
      '<span><b>' + paths + '</b> ' + t('sPaths') + '</span>' +
      '<span><b>' + nodes.toLocaleString() + '</b> ' + t('sNodes') + '</span>' +
      '<span><b>' + (kb < 1024 ? kb.toFixed(1) + ' KB' : (kb / 1024).toFixed(2) + ' MB') + '</b> ' + t('sSize') + '</span>' +
      '<span><b>' + r.ms + ' ms</b> ' + t('sTime') + '</span>';

    var warns = [];
    if (S.mode !== 'black' && r.capped) warns.push(t('warnPhoto', { n: r.rawCount }));
    if (nodes > NODE_WARN || vis.some(function (L) { return L.nodes > NODE_WARN_LAYER; })) warns.push(t('warnNodes', { n: nodes.toLocaleString() }));
    if (!vis.length) warns.push(t('warnEmpty'));
    $('warn').hidden = !warns.length;
    $('warn').innerHTML = warns.map(function (w) { return '<span>⚠ ' + w + '</span>'; }).join('');
  }

  $('bgAuto').addEventListener('click', function () { per.bgPick = null; schedule(0); });

  /* ---------- exportar ---------- */
  $('download').addEventListener('click', function () {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([svgText], { type: 'image/svg+xml' }));
    a.download = IMG.name + '.svg';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
  $('copy').addEventListener('click', function () {
    function legacy() {
      var ta = document.createElement('textarea');
      ta.value = svgText; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      ta.remove();
      toast(ok ? t('copied') : t('copyFail'));
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(svgText).then(function () { toast(t('copied')); }, legacy);
    } else legacy();
  });

  /* ---------- visor: zoom/pan sincronizado + elegir fondo ---------- */
  var V = { k: 1, tx: 0, ty: 0 };
  var panes = document.querySelectorAll('.pane');

  function applyView() {
    if (!IMG) return;
    document.querySelectorAll('.stage').forEach(function (st) {
      st.style.width = IMG.ow + 'px'; st.style.height = IMG.oh + 'px';
      st.style.transform = 'translate(' + V.tx + 'px,' + V.ty + 'px) scale(' + V.k + ')';
    });
    $('zoomPct').textContent = Math.round(V.k * 100) + '%';
    document.querySelector('.panes').classList.toggle('pixelated', V.k >= 3);
  }
  function fitView() {
    if (!IMG) return;
    var r = panes[0].getBoundingClientRect();
    V.k = Math.min(r.width / IMG.ow, r.height / IMG.oh) * 0.9;
    V.tx = (r.width - IMG.ow * V.k) / 2; V.ty = (r.height - IMG.oh * V.k) / 2;
    applyView();
  }
  function zoomAt(f, cx, cy) {
    var k = Math.min(64, Math.max(0.02, V.k * f));
    f = k / V.k;
    V.tx = cx - (cx - V.tx) * f; V.ty = cy - (cy - V.ty) * f; V.k = k;
    applyView();
  }
  function paneCenter() { var r = panes[0].getBoundingClientRect(); return [r.width / 2, r.height / 2]; }

  function pickBackground(pane, e) {
    if (!IMG || S.mode === 'black') return;
    var r = pane.getBoundingClientRect();
    var ix = (e.clientX - r.left - V.tx) / V.k, iy = (e.clientY - r.top - V.ty) / V.k;
    if (ix < 0 || iy < 0 || ix >= IMG.ow || iy >= IMG.oh) return;
    var x = Math.min(IMG.w - 1, Math.floor(ix * IMG.scale)), y = Math.min(IMG.h - 1, Math.floor(iy * IMG.scale));
    var i = (y * IMG.w + x) * 4, d = IMG.raw;
    if (d[i + 3] < 128) { per.bgPick = null; }
    else per.bgPick = [d[i], d[i + 1], d[i + 2]];
    if (!S.removeBg) { S.removeBg = true; $('removeBg').checked = true; saveSettings(); }
    toast(t('bgSet'));
    schedule(0);
  }

  panes.forEach(function (p) {
    p.addEventListener('wheel', function (e) {
      if (!IMG) return;
      e.preventDefault();
      var r = p.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
    }, { passive: false });
    var drag = null;
    p.addEventListener('pointerdown', function (e) {
      if (!IMG || e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, tx: V.tx, ty: V.ty, moved: false };
      p.setPointerCapture(e.pointerId); p.classList.add('dragging');
    });
    p.addEventListener('pointermove', function (e) {
      if (!drag) return;
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 4) drag.moved = true;
      V.tx = drag.tx + e.clientX - drag.x; V.ty = drag.ty + e.clientY - drag.y;
      applyView();
    });
    p.addEventListener('pointerup', function (e) {
      if (!drag) return;
      var click = !drag.moved;
      drag = null; p.classList.remove('dragging');
      if (click && p.dataset.pane === 'src') pickBackground(p, e);
    });
    p.addEventListener('pointercancel', function () { drag = null; p.classList.remove('dragging'); });
    p.addEventListener('dblclick', fitView);
  });
  $('zoomIn').addEventListener('click', function () { var c = paneCenter(); zoomAt(1.25, c[0], c[1]); });
  $('zoomOut').addEventListener('click', function () { var c = paneCenter(); zoomAt(0.8, c[0], c[1]); });
  $('zoomFit').addEventListener('click', fitView);
  $('outline').addEventListener('change', function (e) { document.querySelector('.panes').classList.toggle('outline', e.target.checked); });
  window.addEventListener('resize', fitView);

  syncUI();
  applyLang();

  // gancho para pruebas
  window.SVGizer = {
    loadURL: loadURL,
    settings: function () { return S; },
    getSVG: function () { return svgText; },
    getResult: function () { return result; },
    usingWorker: function () { return EngineHost.usingWorker(); }
  };
})();
