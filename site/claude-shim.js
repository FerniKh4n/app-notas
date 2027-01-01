/* ============================================================
   Sustituto de window.claude para usar las apps fuera de claude.ai.
   - db: documentos en Firestore, a través de la página principal
     (index.html), que es la que tiene la sesión de Firebase.
   - user: un único usuario (el que ha iniciado sesión).
   - downloads: descarga normal del navegador.
   No guarda nada en el navegador. Sin sesión, vuelve al login
   (salvo en modo sin conexión: ver más abajo).
   ============================================================ */
(function () {
  'use strict';
  /* Identificador del curso: ?c=… (cursos creados en el selector) o, si no, el nombre del archivo (mci, mma, uec). */
  var cParam = /[?&]c=([^&#]+)/.exec(location.search);
  var CURSO = (cParam ? decodeURIComponent(cParam[1]) : (location.pathname.split('/').pop() || 'app').replace(/\.html?$/i, '')) || 'app';

  /* Las apps ya no deben guardar nada en el navegador: se anula la escritura en localStorage/sessionStorage. */
  try { Storage.prototype.setItem = function () {}; } catch (e) {}

  var store = null;
  try { if (window.parent !== window && window.parent.notasStore && window.parent.notasStore.ready()) store = window.parent.notasStore; } catch (e) { store = null; }
  /* Datos del curso (currículo elegido y nombre del grupo) para que la app empiece con sus criterios. */
  try { window.CURSO_INFO = (store && store.info) ? store.info(CURSO) : null; } catch (e) { window.CURSO_INFO = null; }
  /* Fecha de la última copia completa descargada desde Perfil (o null). */
  window.notasCopiaCompleta = function () { try { return store && store.copiaCompleta ? store.copiaCompleta() : null; } catch (e) { return null; } };

  /* Perfil (página principal): tema, tamaño de letra, datos del docente y aviso de actividad. */
  var DARK = '@media screen{html{background:#10141B!important;filter:invert(.9) hue-rotate(180deg)!important}' +
    'img,video,picture{filter:invert(1) hue-rotate(180deg)}}';
  window.notasApplyPrefs = function () {
    var p = null; try { p = store && store.prefs ? store.prefs() : null; } catch (e) { p = null; }
    var s = document.getElementById('notas-prefs');
    if (!s) { s = document.createElement('style'); s.id = 'notas-prefs'; (document.head || document.documentElement).appendChild(s); }
    var z = p && +p.letra > 100 ? +p.letra / 100 : 1;
    s.textContent = (z !== 1 ? '@media screen{body{zoom:' + z + '}}' : '') + (p && p.tema === 'oscuro' ? DARK : '');
  };
  window.notasApplyPrefs();
  /* Línea con el centro, el departamento y el docente para la cabecera de informes e impresiones. */
  window.DOC_LINE = function () {
    var d = null; try { d = store && store.docente ? store.docente() : null; } catch (e) { d = null; }
    if (!d) return '';
    var e = function (x) { return String(x).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); };
    var parts = [];
    if (d.centro) parts.push(e(d.centro));
    if (d.dpto) parts.push('Departamento: ' + e(d.dpto));
    if (d.nombre) parts.push('Docente: ' + e(d.nombre) + (d.esp ? ' (' + e(d.esp) + ')' : ''));
    else if (d.esp) parts.push('Especialidad: ' + e(d.esp));
    return parts.length ? '<div class="docline" style="font-size:12px;color:#5B6678;margin:0 0 4px">' + parts.join(' · ') + '</div>' : '';
  };
  /* Logo del centro (Perfil), arriba a la derecha de cada informe. Solo imágenes en data: URL. */
  window.DOC_LOGO = function () {
    var l = null; try { l = store && store.logo ? store.logo() : null; } catch (e) { l = null; }
    if (typeof l !== 'string' || !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(l)) return '';
    return '<img class="replogo" src="' + l + '" alt="Logo del centro" style="float:right;max-height:64px;max-width:200px;margin:0 0 8px 16px">';
  };
  /* Datos del docente (texto) y logo/firma (data: URL) para el informe de suspenso y plan de recuperación. */
  window.DOC_INFO = function () {
    var d = null; try { d = store && store.docente ? store.docente() : null; } catch (e) { d = null; }
    var s = function (x) { return typeof x === 'string' ? x : ''; };
    return d ? { nombre: s(d.nombre), centro: s(d.centro), dpto: s(d.dpto), esp: s(d.esp), direccion: s(d.direccion) } : {};
  };
  window.DOC_IMG = function (k) {
    var v = null; try { v = k === 'logo' ? (store && store.logo ? store.logo() : null) : k === 'firma' ? (store && store.firma ? store.firma() : null) : null; } catch (e) { v = null; }
    return typeof v === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/.test(v) ? v : '';
  };
  var escH = function (x) { return String(x).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); };
  var IMG_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+\/=]+$/;
  /* Año escolar y fecha del informe. */
  window.REP_META = function () {
    var anio = window.CURSO_INFO && window.CURSO_INFO.anio;
    var f = new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    return '<div class="muted" style="font-size:12px;margin-top:2px">' + (anio ? escH(anio) + ' · ' : '') + 'Informe del ' + f + '</div>';
  };
  /* Pie del informe: atención a familias y firma del docente (con la firma escaneada si la hay). */
  window.REP_FOOT = function () {
    var d = null, f = null;
    try { d = store && store.docente ? store.docente() : null; f = store && store.firma ? store.firma() : null; } catch (e) { d = null; f = null; }
    var at = d && d.atencion ? '<div style="font-size:12px;flex:1 1 240px"><b>Atención a familias:</b> ' + escH(d.atencion) + '</div>' : '<div style="flex:1 1 240px"></div>';
    var img = typeof f === 'string' && IMG_RE.test(f) ? '<img class="repfirma" src="' + f + '" alt="Firma" style="max-height:60px;max-width:200px;display:block;margin:0 auto 2px">' : '<div style="height:48px"></div>';
    return '<div class="repfoot" style="display:flex;justify-content:space-between;align-items:flex-end;gap:24px;margin-top:22px;flex-wrap:wrap">' + at +
      '<div style="flex:0 0 220px;text-align:center;font-size:12px">' + img + '<div style="border-top:1px solid #1B2433;padding-top:3px">Fdo.: ' + escH((d && d.nombre) || '') + '</div></div></div>';
  };
  if (store && store.activity) {   // para el cierre de sesión por inactividad
    var lastPing = 0, ping = function () { var n = Date.now(); if (n - lastPing > 5000) { lastPing = n; try { store.activity(); } catch (e) {} } };
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) { window.addEventListener(ev, ping, { passive: true, capture: true }); });
  }

  /* Modo sin conexión (?sin-conexion, o abierto como archivo desde el ordenador):
     los datos solo viven en la memoria de esta página. Se cargan con Ajustes → Restaurar desde copia
     y se guardan con Ajustes → Descargar copia. Al cerrar o recargar se pierden. */
  var OFFLINE = !store && (/[?&]sin-conexion\b/.test(location.search) || location.protocol === 'file:');
  var dirty = false, t0 = Date.now();
  if (OFFLINE) {
    var mem = {};
    store = {
      ready: function () { return true; },
      get: function (c, p) { var j = mem[p]; return Promise.resolve(j === undefined ? { exists: false, data: function () { return undefined; } } : { exists: true, data: function () { return JSON.parse(j); } }); },
      set: function (c, p, d) { mem[p] = JSON.stringify(d); if (!/respaldo/.test(p) && Date.now() - t0 > 3000) dirty = true; return Promise.resolve(); }
    };
    window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
    var putBanner = function () {
      var b = document.createElement('div');
      b.setAttribute('role', 'note');
      b.style.cssText = 'background:#FFE9C7;color:#5A3800;border-bottom:2px solid #E08A00;padding:8px 14px;font:13px/1.45 Arial,Helvetica,sans-serif';
      b.innerHTML = '<b>Modo sin conexión: no se guarda nada.</b> 1) Ajustes → <b>Restaurar desde copia…</b> y elige tu .json de este curso. ' +
        '2) Trabaja con normalidad. 3) Antes de cerrar, Ajustes → <b>Descargar copia</b>. Cuando vuelva la web, restaura esa copia allí. ' +
        '<a href="../sin-conexion.html" style="color:#5A3800">Cambiar de curso</a>';
      document.body.insertBefore(b, document.body.firstChild);
    };
    if (document.body) putBanner(); else document.addEventListener('DOMContentLoaded', putBanner);
  }

  if (!store) {
    try { if (window.top !== window.self) window.top.postMessage({ type: 'notas:logout' }, location.origin); else location.replace('../index.html#' + CURSO); }
    catch (e) { location.replace('../index.html#' + CURSO); }
  }

  /* Al abrir un curso se empieza siempre en la pestaña Resumen: la primera vez que la app lee su
     registro principal se cambia la pestaña guardada (los datos no se tocan). */
  var resumenHecho = false;
  function abrirEnResumen(path, res) {
    if (resumenHecho || !/(^|\/)registro(\/main)?$/.test(path)) return res;
    resumenHecho = true;
    try {
      var d = res && res.exists ? res.data() : null;
      if (!d || typeof d.json !== 'string') return res;
      var st = JSON.parse(d.json);
      if (!st || !st.ui || st.ui.tab === 'resumen') return res;
      st.ui.tab = 'resumen';
      var nd = {}; for (var k in d) nd[k] = d[k]; nd.json = JSON.stringify(st);
      return { exists: true, data: function () { return nd; } };
    } catch (e) { return res; }
  }
  function docRef(path) {
    return {
      get: function () { return store.get(CURSO, path).then(function (r) { return abrirEnResumen(path, r); }); },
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
      if (OFFLINE && /\.json$/i.test(o.filename || '')) dirty = false;   // ya tiene su copia descargada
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
