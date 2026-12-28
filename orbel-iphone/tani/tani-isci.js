/* Recognition core: runs as a classic Web Worker, or as a plain script on the main thread. */
(function (g) {
  'use strict';
  var isci = typeof WorkerGlobalScope !== 'undefined' && g instanceof WorkerGlobalScope;
  var oturum = null, J = null, W = null;

  function yukle(u) {
    if (isci) { importScripts(u); return Promise.resolve(); }
    return new Promise(function (ok, ret) {
      var s = document.createElement('script'); s.src = u;
      s.onload = function () { s.remove(); ok(); }; s.onerror = function () { s.remove(); ret(new Error('ort yuklenemedi')); };
      document.head.appendChild(s);
    });
  }

  // m: {json: string, ort: ArrayBuffer, mjs: ArrayBuffer, wasm: ArrayBuffer, model: ArrayBuffer}
  async function kur(m) {
    J = JSON.parse(m.json);
    var s = atob(J.prototip_f32_b64), b = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    W = new Float32Array(b.buffer); J.prototip_f32_b64 = null;
    var u1 = URL.createObjectURL(new Blob([m.ort], { type: 'text/javascript' }));
    var u2 = URL.createObjectURL(new Blob([m.mjs], { type: 'text/javascript' }));
    try {
      if (!g.ort) await yukle(u1);
      var o = g.ort;
      o.env.logLevel = 'error';
      o.env.wasm.numThreads = 1; o.env.wasm.proxy = false;
      o.env.wasm.wasmPaths = { mjs: u2 }; o.env.wasm.wasmBinary = m.wasm;
      var model = new Uint8Array(m.model); m.model = m.wasm = m.ort = m.mjs = null;
      oturum = await o.InferenceSession.create(model, { executionProviders: ['wasm'], graphOptimizationLevel: 'all', enableMemPattern: false });
      model = null; o.env.wasm.wasmBinary = undefined;
    } finally { URL.revokeObjectURL(u1); URL.revokeObjectURL(u2); }
    // warm-up, so the first real frame is not slow
    await cikar(new Float32Array(3 * J.model.girdi * J.model.girdi));
  }

  function cekirdek(x) { x = Math.abs(x); return x < 1 ? (1.5 * x - 2.5) * x * x + 1 : x < 2 ? ((-0.5 * x + 2.5) * x - 4) * x + 2 : 0; }
  function katsayi(n, N) {
    var o = n / N, f = Math.max(o, 1), r = 2 * f, K = [];
    for (var i = 0; i < N; i++) {
      var c = (i + 0.5) * o, a = Math.max(0, Math.trunc(c - r + 0.5)), z = Math.min(n, Math.trunc(c + r + 0.5)), k = [], t = 0;
      for (var x = a; x < z; x++) { var v = cekirdek((x + 0.5 - c) / f); k.push(v); t += v; }
      for (var j = 0; j < k.length; j++) k[j] /= t;
      K.push([a, k]);
    }
    return K;
  }
  // antialiased bicubic, same maths as the Pillow resize used when tuning. d: RGBA n*n -> normalised CHW
  function hazirla(d, n) {
    var N = J.model.girdi, K = katsayi(n, N), ara = new Uint8ClampedArray(n * N * 3), out = new Float32Array(3 * N * N), x, y, c, i, k, a, t;
    for (y = 0; y < n; y++) for (x = 0; x < N; x++) { a = K[x][0]; k = K[x][1]; for (c = 0; c < 3; c++) { t = 0; for (i = 0; i < k.length; i++) t += k[i] * d[(y * n + a + i) * 4 + c]; ara[(y * N + x) * 3 + c] = t; } }
    for (y = 0; y < N; y++) { a = K[y][0]; k = K[y][1]; for (x = 0; x < N; x++) for (c = 0; c < 3; c++) { t = 0; for (i = 0; i < k.length; i++) t += k[i] * ara[((a + i) * N + x) * 3 + c]; t = Math.round(Math.min(255, Math.max(0, t))); out[(c * N + y) * N + x] = (t / 255 - J.ortalama[c]) / J.sapma[c]; } }
    return out;
  }
  async function cikar(f) {
    var N = J.model.girdi, t = new g.ort.Tensor('float32', f, [1, 3, N, N]), r = await oturum.run({ x: t }), e = r.e.data.slice();
    if (r.e.dispose) r.e.dispose();
    return e;
  }
  async function bak(d, n) {
    var e = await cikar(hazirla(d, n)), A = J.anahtarlar, D = e.length, z = [], m = -1e9, i, j, s;
    for (i = 0; i < A.length; i++) { s = J.yanlilik[i]; for (j = 0; j < D; j++) s += e[j] * W[i * D + j]; s *= J.olcek; z.push(s); if (s > m) m = s; }
    for (s = 0, i = 0; i < z.length; i++) { z[i] = Math.exp(z[i] - m); s += z[i]; }
    // compact fingerprint of the picture, so the app can remember machines the person has confirmed
    for (m = 0, j = 0; j < D; j++) m += e[j] * e[j]; m = Math.sqrt(m) || 1; var v = new Int8Array(D); for (j = 0; j < D; j++) v[j] = Math.max(-127, Math.min(127, Math.round(e[j] / m * 512)));
    var L = A.map(function (k, i) { return { k: k, p: z[i] / s }; }).sort(function (a, b) { return b.p - a.p; }).slice(0, 5); L.e = v; return L;
  }
  async function birak() { var o = oturum; oturum = null; W = null; if (o) await o.release(); }

  if (isci) {
    g.onmessage = async function (ev) {
      var m = ev.data;
      try {
        var r = m.is === 'kur' ? await kur(m.v) : await bak(new Uint8ClampedArray(m.d), m.n);
        g.postMessage({ no: m.no, r: r });
      } catch (e) { g.postMessage({ no: m.no, hata: String((e && e.message) || e) }); }
    };
  } else g.TANI_CEKIRDEK = { kur: kur, bak: bak, birak: birak };
})(self);
