/* ============================================================
   Sustituto de window.claude para usar las apps fuera de claude.ai.
   - db: documentos en Firestore, a través de la página principal
     (index.html), que es la que tiene la sesión de Firebase.
   - user: un único usuario (el que ha iniciado sesión).
   - downloads: descarga normal del navegador.
   No guarda nada en el navegador. Sin sesión, vuelve al login.
   ============================================================ */
(function () {
  'use strict';
  var CURSO = (location.pathname.split('/').pop() || 'app').replace(/\.html?$/i, '') || 'app';

  /* Las apps ya no deben guardar nada en el navegador: se anula la escritura en localStorage/sessionStorage. */
  try { Storage.prototype.setItem = function () {}; } catch (e) {}

  var store = null;
  try { if (window.parent !== window && window.parent.notasStore && window.parent.notasStore.ready()) store = window.parent.notasStore; } catch (e) { store = null; }
  if (!store) {
    try { if (window.top !== window.self) window.top.postMessage({ type: 'notas:logout' }, location.origin); else location.replace('../index.html#' + CURSO); }
    catch (e) { location.replace('../index.html#' + CURSO); }
  }

  function docRef(path) {
    return {
      get: function () { return store.get(CURSO, path); },
      set: function (data) { return store.set(CURSO, path, data); }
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
      if (!store) return Promise.resolve(null);
      if (name === 'db') return Promise.resolve(dbApi);
      if (name === 'user') return Promise.resolve(userApi);
      return Promise.resolve(null);
    }
  };
})();
