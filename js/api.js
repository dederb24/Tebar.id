/* api.js — pemanggil backend Google Apps Script */
(function (w) {
  'use strict';
  var CFG = w.TEBAR_CONFIG || {};

  function terkonfigurasi() {
    return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/.test(CFG.API_URL || '');
  }

  function call(action, payload, timeoutMs) {
    if (!terkonfigurasi()) {
      return Promise.resolve({ ok: false, error: 'Aplikasi belum dihubungkan ke backend. Isi API_URL di js/config.js.' });
    }
    var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 45000) : null;
    var body = JSON.stringify(Object.assign({ action: action }, payload || {}));
    return fetch(CFG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // "simple request": tanpa preflight CORS
      body: body,
      redirect: 'follow',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      return res.text();
    }).then(function (txt) {
      if (timer) clearTimeout(timer);
      try { return JSON.parse(txt); }
      catch (e) { return { ok: false, error: 'Balasan server tidak dikenali. Pastikan deployment diatur "Anyone".' }; }
    }).catch(function (err) {
      if (timer) clearTimeout(timer);
      var m = err && err.name === 'AbortError' ? 'Server terlalu lama menjawab. Coba lagi.' : 'Tidak ada koneksi internet atau server tidak bisa dijangkau.';
      return { ok: false, error: m, jaringan: true };
    });
  }

  w.API = { call: call, terkonfigurasi: terkonfigurasi };
})(window);
