/* ============================================================
   Sustituto de window.claude para usar las apps fuera de claude.ai.
   - db: documentos guardados en IndexedDB de este navegador, cifrados
     con AES-GCM usando la clave de datos que desbloquea el login.
   - user: un único usuario local.
   - downloads: descarga normal del navegador.
   Sin sesión iniciada, redirige al login.
   ============================================================ */
(function () {
  'use strict';
  var CURSO = (location.pathname.split('/').pop() || 'app').replace(/\.html?$/i, '') || 'app';
  var SESSION_KEY = 'notas.dek';            // clave de datos (base64) de la sesión
  var DB_NAME = 'app-notas', STORE = 'docs';

  function readSessionKey() {
    try { return sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY); } catch (e) { return null; }
  }
  function toLogin() {
    try {
      if (window.top !== window.self) { window.top.postMessage({ type: 'notas:logout' }, location.origin); return; }
    } catch (e) { /* sin acceso al padre */ }
    location.replace('../index.html');
  }

  var raw = readSessionKey();
  if (!raw) { toLogin(); }

  var keyPromise = null;
  function getKey() {
    if (!raw) return Promise.reject(new Error('sin sesión'));
    if (!keyPromise) {
      var bytes = Uint8Array.from(atob(raw), function (c) { return c.charCodeAt(0); });
      keyPromise = crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
    }
    return keyPromise;
  }

  var idbPromise = null;
  function idb() {
    if (!idbPromise) idbPromise = new Promise(function (res, rej) {
      var r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
    });
    return idbPromise;
  }
  function tx(mode, fn) {
    return idb().then(function (db) {
      return new Promise(function (res, rej) {
        var t = db.transaction(STORE, mode), st = t.objectStore(STORE), out;
        var req = fn(st);
        if (req) req.onsuccess = function () { out = req.result; };
        t.oncomplete = function () { res(out); };
        t.onerror = t.onabort = function () { rej(t.error); };
      });
    });
  }

  function docRef(path) {
    var id = CURSO + ':' + path;
    return {
      get: function () {
        return Promise.all([getKey(), tx('readonly', function (st) { return st.get(id); })]).then(function (r) {
          var key = r[0], rec = r[1];
          if (!rec) return { exists: false, data: function () { return undefined; } };
          return crypto.subtle.decrypt({ name: 'AES-GCM', iv: rec.iv }, key, rec.ct).then(function (pt) {
            var d = JSON.parse(new TextDecoder().decode(pt));
            return { exists: true, data: function () { return d; } };
          });
        });
      },
      set: function (data) {
        var iv = crypto.getRandomValues(new Uint8Array(12));
        return getKey().then(function (key) {
          return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(data)));
        }).then(function (ct) {
          return tx('readwrite', function (st) { st.put({ iv: iv, ct: ct, t: Date.now() }, id); });
        });
      }
    };
  }

  var dbApi = {
    doc: function (p) { return docRef(p); },
    collection: function (p) { return { doc: function (d) { return docRef(p + '/' + d); } }; }
  };
  var userApi = { id: function () { return Promise.resolve('local'); } };
  var downloadsApi = {
    save: function (o) {
      var blob = o.data instanceof Blob ? o.data : new Blob([o.data], { type: 'application/octet-stream' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = o.filename || 'archivo';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      return Promise.resolve(true);
    }
  };

  window.claude = {
    use: function (name) {
      if (name === 'downloads') return Promise.resolve(downloadsApi);
      if (!raw) return Promise.resolve(null);
      if (name === 'db') return Promise.resolve(dbApi);
      if (name === 'user') return Promise.resolve(userApi);
      return Promise.resolve(null);
    }
  };
})();
