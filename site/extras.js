/* APP Notas · Mejoras del 2.º trimestre (versión 2.1), comunes a los tres cursos:
   1  Recuperaciones (seguimiento de la evaluación suspendida)      7  Análisis de resultados (departamento)
   2  Fechas de cada evaluación (la evaluación de un producto sale sola)  8  Ficha del alumno/a: evolución
   3  (Alerta temprana: quitada en la 2.2)                          9  Ficha del alumno/a: atención a la diversidad
   4  Notas para Pincel Ekade                                       10 Hoja de registro imprimible (PDF)
   5  Registro rápido (móvil)                                       11 Calendario de productos
   6  Cerrar una evaluación
   Cada curso le pasa un «api» con sus funciones (cálculo, guardado, diálogos…): ver xtApi() en cada curso.
   Datos nuevos:  g.cierres[p] = { fecha, cum, notas: { sid: 'nota' } }     g.recup[p][sid] = { ent, entF, prueba, est, obs }
                  g.anaObs[p] = 'texto'    state.evalIni = { 2: 'aaaa-mm-dd', 3: 'aaaa-mm-dd' }
                  alumno/a: brecha, adap (además de div y dnote, que ya existían)
   Versión 2.2: indicador de guardado y aviso «Deshacer», Registro por evaluaciones, productos de entrega opcional
   (ins.opt: true/false; sin valor = automático por el nombre o la categoría) y calendario escolar (calendario-escolar.js).
   Acciones (data-act) y cambios (data-chg) empiezan por «xt». */
(function () {
  'use strict';
  const PN = p => (['1.ª', '2.ª', '3.ª'][p - 1] || p + '.ª');
  const has = v => v !== undefined && v !== null && v !== '';
  const lim = s => String(s || '').replace(/[^\wÀ-ÿ]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'grupo';
  const LVS = ['IN', 'SU', 'BI', 'NT', 'SB'];
  const chk = 'flex-direction:row;align-items:center;gap:6px;font-size:13px;color:var(--txt)';
  const tagSt = (bg, fg) => `style="background:${bg};color:${fg}"`;

  function ensure(g, k) { if (!g[k] || typeof g[k] !== 'object') g[k] = {}; return g[k]; }
  const cierre = (g, p) => ((g.cierres || {})[p]) || null;
  const recE = (g, p, sid) => (((g.recup || {})[p] || {})[sid]) || null;
  const stName = (g, sid) => ((g.students.find(s => s.id === sid) || {}).name || '');
  const chipOf = (api, v) => has(v) ? `<span class="chip lv-${api.band(v)}">${api.esc(api.fmt(v))}</span>` : '<span class="muted">—</span>';
  const divTag = (api, st) => st && st.div ? ` <span class="tag div noprint" title="${api.esc(st.dnote || st.div)}">${api.esc(st.div)}</span>` : '';

  /* ================= 2 · FECHAS DE CADA EVALUACIÓN ================= */
  function periodoDe(api, date) {
    const f = api.st().evalIni || {};
    if (!date || !(f[2] || f[3])) return 0;
    if (f[3] && date >= f[3]) return 3;
    if (f[2] && date >= f[2]) return 2;
    return 1;
  }
  const periodoHoy = api => periodoDe(api, api.today());
  function fechasCard(api) {
    const f = api.st().evalIni || {}, e = api.esc;
    return `<div class="card"><h3 style="margin-top:0">Fechas de cada evaluación</h3>
    <p class="muted" style="margin-top:0">Pon el día en que empieza cada trimestre. Así, al crear un producto, la evaluación se elige sola según su fecha, y si eliges otra distinta la app te pregunta antes de guardar (para que no se cuele, por ejemplo, un examen de enero en la 1.ª). Vale para todos los grupos de este curso.</p>
    <div class="row"><label class="f">Empieza la 2.ª evaluación<input type="date" data-chg="xtIni" data-p="2" value="${e(f[2] || '')}"></label>
    <label class="f">Empieza la 3.ª evaluación<input type="date" data-chg="xtIni" data-p="3" value="${e(f[3] || '')}"></label>
    ${(c => c && c.ini2 && (c.ini2 !== f[2] || c.ini3 !== f[3]) ? `<button class="b sec sm" data-act="xtIniEsc" style="align-self:center">Usar las del calendario escolar (2.ª: ${api.fmtDate(c.ini2)} · 3.ª: ${api.fmtDate(c.ini3)})</button>` : '')(escolar(api))}
    <div class="muted" style="align-self:center;font-size:12px">${periodoHoy(api) ? `Hoy estás en la <b>${PN(periodoHoy(api))} evaluación</b>.` : 'Sin fechas: la evaluación de cada producto se elige a mano.'}</div></div></div>`;
  }
  function fechaProducto(api, input) {
    const p = periodoDe(api, input.value), sel = document.getElementById('f_period');
    if (!p || !sel || String(sel.value) === String(p)) return;
    const cat = document.getElementById('f_cat');
    if (cat && /^recuperaci/i.test(String(cat.value || ''))) return;   // una recuperación va en la evaluación que recupera
    sel.value = String(p); sel.style.outline = '2px solid #2E7D32'; setTimeout(() => { sel.style.outline = ''; }, 1200);
  }
  async function checkPeriodo(api, data) {
    const p = periodoDe(api, data.date);
    if (!p || p === data.period || /^recuperaci/i.test(String(data.cat || ''))) return true;
    return !!(await api.ask(`Según las fechas de Ajustes, el ${api.fmtDate(data.date)} es de la ${PN(p)} evaluación, pero has elegido la ${PN(data.period)}. ¿Guardar el producto en la ${PN(data.period)} de todos modos?`, 'Guardar así'));
  }

  /* ================= 6 · CERRAR UNA EVALUACIÓN ================= */
  let CAM = null;   // cambios desde el cierre, calculados una vez por pintado del Resumen
  function cambios(api, g, p, fresh) {   // fresh: se recalcula (lo pide el Resumen al empezar a pintarse)
    const c = cierre(g, p); if (!c) return {};
    if (!fresh && CAM && CAM.g === g && CAM.p === p) return CAM.m;
    const m = {};
    api.sum(g, p, c.cum !== false).forEach(r => {
      if (!(r.st.id in c.notas)) return;   // alumnado nuevo después del cierre
      const a = c.notas[r.st.id] || '', b = has(r.final) ? api.fmt(r.final) : '';
      if (a !== b) m[r.st.id] = { antes: a, ahora: b };
    });
    CAM = { g, p, m };
    return m;
  }
  function cierreBar(api, g, p) {
    const c = cierre(g, p), e = api.esc;
    if (!c) return `<div class="row" style="align-items:center;gap:8px"><button class="b sec" data-act="xtCerrar" data-p="${p}" title="Guarda tal cual las calificaciones de ahora (las que pasas a Pincel Ekade). Si luego cambia alguna, la app lo marca.">🔒 Cerrar la ${PN(p)} evaluación</button><span class="muted" style="font-size:12px">Ciérrala cuando pases las notas a Pincel Ekade: si después corriges algo que cambie una calificación, lo verás marcado.</span></div>`;
    const m = cambios(api, g, p, true), n = Object.keys(m).length;
    return `<div class="row" style="align-items:center;gap:8px"><span><b>🔒 ${PN(p)} evaluación cerrada</b> el ${api.fmtDate(c.fecha)}${c.cum === false ? ' (no acumulativa)' : ''}.</span>
      ${n ? `<span style="color:#B3261E;font-weight:700">⚠ ${n} calificación${n > 1 ? 'es han' : ' ha'} cambiado desde el cierre (marcad${n > 1 ? 'as' : 'a'} con ⚠ junto al nombre).</span>` : '<span class="muted">Ninguna calificación ha cambiado desde el cierre.</span>'}
      <div style="flex:1"></div>${n ? `<button class="b sec sm" data-act="xtCerrar" data-p="${p}" title="Vuelve a guardar las calificaciones de ahora como las cerradas">Actualizar el cierre</button>` : ''}<button class="b sec sm" data-act="xtReabrir" data-p="${p}">Reabrir</button></div>`;
  }

  /* Bloque que va en el Resumen, encima de la tabla: cierre y Pincel. */
  function resumenTop(api, g) {
    const p = api.st().ui.period;
    return `<div class="card noprint" style="padding:10px 14px">${cierreBar(api, g, p)}
      <div class="row" style="margin-top:6px;gap:8px"><button class="b sec sm" data-act="xtPincel">Notas para Pincel Ekade</button><button class="b sec sm" data-act="tab" data-v="recuperaciones">Recuperaciones</button></div>
      </div>`;
  }
  /* Marcas junto al nombre en el Resumen: diversidad, recuperaciones anteriores y cambios desde el cierre. */
  function marcas(api, g, st, p) {
    let h = divTag(api, st);
    for (let q = 1; q < p; q++) {
      const e = recE(g, q, st.id), c = cierre(g, q), sus = c && (st.id in c.notas) && has(c.notas[st.id]) && api.low(api.val(c.notas[st.id]));
      if (e && e.est === 'si') h += ` <span class="tag noprint" ${tagSt('#DDF2DD', '#1E6B2E')} title="Recuperó la ${PN(q)} evaluación">${PN(q)} recuperada</span>`;
      else if (e && e.est === 'no') h += ` <span class="tag noprint" ${tagSt('#FADBD8', '#8A1C12')} title="No recuperó la ${PN(q)} evaluación">${PN(q)} no recuperada</span>`;
      else if (sus || e) h += ` <span class="tag warn noprint" title="Suspendió la ${PN(q)} evaluación: recuperación pendiente (pestaña Recuperaciones)">${PN(q)} pendiente</span>`;
    }
    const m = cambios(api, g, p)[st.id];
    if (m) h += ` <span class="tag noprint" ${tagSt('#FADBD8', '#8A1C12')} title="Calificación al cerrar la evaluación: ${api.esc(m.antes || '—')}. Ahora: ${api.esc(m.ahora || '—')}.">⚠ ${api.esc(m.antes || '—')} → ${api.esc(m.ahora || '—')}</span>`;
    return h;
  }
  /* Para la tabla de evolución del informe para familias. */
  function recTag(g, sid, p) {
    const e = recE(g, p, sid); if (!e) return '';
    if (e.est === 'si') return ' <span style="font-size:11px;color:#1E6B2E;font-weight:700">recuperada</span>';
    if (e.est === 'no') return ' <span style="font-size:11px;color:#8A1C12;font-weight:700">no recuperada</span>';
    return '';
  }
  /* Aviso en el Registro si el producto es de una evaluación cerrada. */
  function registroAviso(api, g, ins) {
    const c = cierre(g, Number(ins.period));
    return c ? `<div class="card noprint" style="padding:8px 12px;border-color:#E8B4A8;background:#FFF6F3;font-size:13px">🔒 Este producto es de la <b>${PN(Number(ins.period))} evaluación, que cerraste el ${api.fmtDate(c.fecha)}</b>. Si cambias notas, alguna calificación puede dejar de coincidir con la entregada; el Resumen lo marcará con ⚠.</div>` : '';
  }

  /* ================= 4 · NOTAS PARA PINCEL EKADE ================= */
  function pincelText(api, g) {
    const u = api.st().ui, rows = api.sum(g, u.period, u.cum).slice().sort((a, b) => a.st.name.localeCompare(b.st.name, 'es'));
    const v = r => has(r.final) ? api.fmt(r.final) : '';
    return { rows, txt: rows.map(r => u.xtPinSolo ? v(r) : r.st.name + '\t' + v(r)).join('\n') };
  }
  function pincelOpen(api) {
    const g = api.G(), u = api.st().ui, e = api.esc, P = pincelText(api, g);
    api.modalOpen(`<h2>Notas para Pincel Ekade · ${PN(u.period)} evaluación</h2>
    <p class="hint">En orden alfabético de apellidos, como sale la lista en Pincel Ekade. ${api.numeric ? 'La calificación ya lleva el mínimo de 1.' : 'Calificaciones IN, SU, BI, NT o SB.'} Copia y pega; si pegas solo la columna de notas, comprueba antes que la lista de Pincel tiene el mismo alumnado y en el mismo orden.</p>
    <label style="display:flex;gap:6px;margin-bottom:8px"><input type="checkbox" data-chg="xtPinSolo" ${u.xtPinSolo ? 'checked' : ''}> Solo la columna de calificaciones (una por línea)</label>
    <div class="row" style="align-items:flex-start;gap:12px"><div class="scroll" style="max-height:320px;flex:1;min-width:260px"><table style="width:100%"><thead><tr><th>Nº</th><th class="l">Alumno/a</th><th>Calificación</th></tr></thead><tbody>${P.rows.map((r, i) => `<tr><td>${i + 1}</td><td class="l">${e(r.st.name)}</td><td>${chipOf(api, r.final)}</td></tr>`).join('')}</tbody></table></div>
    <textarea id="xtPinArea" readonly style="flex:1;min-width:200px;min-height:300px;font-family:monospace;font-size:12px;white-space:pre">${e(P.txt)}</textarea></div>
    <div class="row" style="margin-top:8px"><button class="b" data-act="xtPinCopy">Copiar al portapapeles</button><span class="muted" id="xtPinMsg"></span></div>`);
  }
  async function pincelCopy() {
    const ta = document.getElementById('xtPinArea'), msg = document.getElementById('xtPinMsg'); if (!ta) return;
    let ok = false;
    try { await navigator.clipboard.writeText(ta.value); ok = true; } catch (e) { try { ta.focus(); ta.select(); ok = document.execCommand('copy'); } catch (e2) {} }
    if (msg) msg.textContent = ok ? 'Copiado. Ya puedes pegarlo en Pincel Ekade.' : 'No se pudo copiar solo: el texto está seleccionado, usa Ctrl+C.';
    if (!ok) { ta.focus(); ta.select(); }
  }

  /* ================= 1 · RECUPERACIONES ================= */
  function recupList(api, g, p) {
    const c = cierre(g, p), u = api.st().ui;
    const now = new Map(api.sum(g, p, c ? c.cum !== false : u.cum).map(r => [r.st.id, r]));
    return g.students.map(st => {
      const r = now.get(st.id), base = c && (st.id in c.notas) ? c.notas[st.id] : (r && has(r.final) ? api.fmt(r.final) : '');
      return { st, r, base, sus: has(base) && api.low(api.val(base)) };
    }).filter(x => x.sus || recE(g, p, x.st.id));
  }
  function viewRecup(api, g) {
    const u = api.st().ui, e = api.esc, p = [1, 2].includes(Number(u.xtRecP)) ? Number(u.xtRecP) : 1, c = cierre(g, p);
    let h = `<div class="noprint"><h2>Recuperaciones</h2><p class="hint">Seguimiento del alumnado que suspendió una evaluación: si entrega los resúmenes y ejercicios del plan de recuperación, la nota de la prueba escrita y si al final la recupera. ${api.numeric ? 'Si registras la prueba como producto de categoría <b>«Recuperación»</b> (en la evaluación que se recupera), su nota sale aquí y cambia la calificación de esa evaluación como ya hacía la app.' : 'Como la evaluación es continua, también puede recuperarse al alcanzar el suficiente en los criterios durante el trimestre siguiente.'} El estado «Recuperada» sale en el Resumen y en el informe para familias.</p></div>`;
    h += `<div class="card noprint"><div class="row" style="align-items:flex-end"><label class="f">Evaluación que se recupera<select data-chg="xtRecP">${[1, 2].map(q => `<option value="${q}" ${q === p ? 'selected' : ''}>${PN(q)} evaluación</option>`).join('')}</select></label>
      <div class="muted" style="font-size:12px;align-self:center">${c ? `Calificaciones de la ${PN(p)} tal como quedaron al <b>cerrarla el ${api.fmtDate(c.fecha)}</b>.` : `La ${PN(p)} evaluación no está cerrada: se usa la calificación de ahora. Ciérrala en el Resumen para conservar la original.`}</div>
      <div style="flex:1"></div>${api.recCat ? `<button class="b sec" data-act="xtRecIns" data-p="${p}" title="Crea un producto de categoría «${api.recCat}» en la ${PN(p)} evaluación con los criterios no superados">+ Producto de recuperación (prueba escrita)</button>` : ''}</div></div>`;
    if (!g.students.length) return h + '<div class="card empty">Este grupo no tiene alumnado.</div>';
    const L = recupList(api, g, p);
    if (!L.length) return h + `<div class="card empty">Nadie tiene suspensa la ${PN(p)} evaluación.</div>`;
    const est = x => (recE(g, p, x.st.id) || {}).est || '';
    const nSi = L.filter(x => est(x) === 'si').length, nNo = L.filter(x => est(x) === 'no').length;
    h += `<div class="card"><b>${L.length}</b> con la ${PN(p)} suspensa · <b style="color:#1E6B2E">${nSi}</b> recuperada${nSi === 1 ? '' : 's'} · <b style="color:#8A1C12">${nNo}</b> no recuperada${nNo === 1 ? '' : 's'} · <b>${L.length - nSi - nNo}</b> pendiente${L.length - nSi - nNo === 1 ? '' : 's'}</div>`;
    const recIns = api.recCat ? g.instruments.filter(i => Number(i.period) === p && String(i.cat || '').trim().toLowerCase() === api.recCat.toLowerCase()) : [];
    h += `<div class="scroll" style="max-height:none"><table style="width:100%"><thead><tr><th class="l">Alumno/a</th><th>${PN(p)} eval.${c ? ' (cerrada)' : ''}</th><th class="l">Criterios no superados</th><th>Resúmenes y ejercicios</th><th>Prueba escrita</th><th>${PN(p)} eval. ahora</th><th>Estado</th><th class="l">Observaciones</th></tr></thead><tbody>`;
    L.forEach(x => {
      const sid = x.st.id, d = recE(g, p, sid) || {}, r = x.r;
      const low = r ? g.criteria.filter(cc => r.per[cc.code] && has(r.per[cc.code].level) && api.low(r.per[cc.code].level)).map(cc => cc.code) : [];
      const pr = recIns.map(i => ({ i, v: ((i.levels[sid] || {})) })).filter(o => Object.values(o.v).some(has));
      const ahora = r && has(r.final) ? r.final : '', ok = has(ahora) && !api.low(ahora);
      const at = (k, extra) => `data-chg="xtRec" data-p="${p}" data-s="${e(sid)}" data-k="${k}"${extra || ''}`;
      h += `<tr><td class="l"><b>${e(x.st.name)}</b>${divTag(api, x.st)}</td><td>${chipOf(api, api.val(x.base))}</td>
        <td class="l">${low.map(cc => `<span class="tag warn">${e(cc)}</span>`).join('') || '<span class="muted">—</span>'}</td>
        <td style="white-space:nowrap"><label style="display:inline-flex;gap:4px;align-items:center"><input type="checkbox" ${at('ent')} ${d.ent ? 'checked' : ''}> Entregados</label><br><input type="date" ${at('entF')} value="${e(d.entF || '')}" style="margin-top:3px;font-size:12px"></td>
        <td style="min-width:110px">${pr.map(o => `<div title="${e(o.i.name)}" style="font-size:11px">${Object.entries(o.v).filter(([, v]) => has(v)).map(([ce, v]) => `${e(ce)} ${chipOf(api, v)}`).join(' ')}</div>`).join('')}<input type="text" ${at('prueba')} value="${e(d.prueba || '')}" placeholder="${pr.length ? 'Comentario' : 'Nota'}" style="width:90px;margin-top:2px"></td>
        <td>${chipOf(api, ahora)}${ok && d.est !== 'si' ? '<div style="font-size:11px;color:#1E6B2E">ya llega al suficiente</div>' : ''}</td>
        <td><select ${at('est')}><option value="">Pendiente</option><option value="si" ${d.est === 'si' ? 'selected' : ''}>Recuperada</option><option value="no" ${d.est === 'no' ? 'selected' : ''}>No recuperada</option></select></td>
        <td class="l"><input type="text" ${at('obs')} value="${e(d.obs || '')}" placeholder="Anotación…" style="width:100%;min-width:150px"></td></tr>`;
    });
    return h + '</tbody></table></div>';
  }

  /* ================= 5 · REGISTRO RÁPIDO (MÓVIL) ================= */
  const quickBtn = api => `<button class="b ${api.st().ui.xtQuick ? '' : 'sec'}" data-act="xtQuick" title="Un alumno/a cada vez, con botones grandes: cómodo en el móvil o la tableta">${api.st().ui.xtQuick ? '✔ Registro rápido (móvil)' : 'Registro rápido (móvil)'}</button> `;
  function quickView(api, g, ins) {
    const u = api.st().ui, e = api.esc, S = g.students, n = S.length;
    let i = Math.min(Math.max(0, Number(u.xtQIdx) || 0), n - 1); u.xtQIdx = i;
    const st = S[i], lv = ins.levels[st.id] || {}, ces = [...ins.ces].sort((a, b) => api.critNum(a) - api.critNum(b));
    const done = sid => ces.every(c => has((ins.levels[sid] || {})[c])), nDone = S.filter(s => done(s.id)).length;
    const cName = code => { const c = g.criteria.find(x => x.code === code); return c ? c.desc : ''; };
    let h = `<div class="card" style="max-width:720px">
      <div class="row" style="align-items:center;gap:8px"><button class="b sec" data-act="xtQNav" data-d="-1" ${i ? '' : 'disabled'} style="min-height:42px">← Anterior</button>
        <select data-chg="xtQSel" style="flex:1;min-width:160px;font-size:15px;min-height:42px">${S.map((s, k) => `<option value="${k}" ${k === i ? 'selected' : ''}>${k + 1}. ${e(s.name)}${done(s.id) ? ' ✔' : ''}</option>`).join('')}</select>
        <button class="b sec" data-act="xtQNav" data-d="1" ${i < n - 1 ? '' : 'disabled'} style="min-height:42px">Siguiente →</button></div>
      <div class="muted" style="font-size:12px;margin-top:4px">${nDone} de ${n} con todo registrado en este producto${ins.nap ? ' · Este producto tiene apartados: aquí pones directamente la nota de cada criterio.' : ''}</div>
      <h2 style="margin:12px 0 4px;font-size:22px">${e(st.name)}${divTag(api, st)}</h2>`;
    ces.forEach(code => {
      const cur = lv[code];
      h += `<div style="margin:10px 0 4px"><b>CE ${e(code)}</b> <span class="muted" style="font-size:12px">${e(cName(code).slice(0, 90))}</span></div><div style="display:flex;flex-wrap:wrap;gap:6px">${api.scale.map(v => {
        const on = has(cur) && String(cur) === String(v);
        return `<button class="lv-${api.band(v)}" data-act="xtQ" data-i="${e(ins.id)}" data-s="${e(st.id)}" data-c="${e(code)}" data-v="${e(String(v))}" style="min-width:46px;min-height:46px;font-size:17px;font-weight:700;border-radius:10px;cursor:pointer;border:${on ? '3px solid #1B2433' : '1px solid rgba(0,0,0,.18)'};opacity:${has(cur) && !on ? '.45' : '1'}">${e(api.fmt(v))}</button>`;
      }).join('')}<button class="b sec" data-act="xtQ" data-i="${e(ins.id)}" data-s="${e(st.id)}" data-c="${e(code)}" data-v="" style="min-height:46px" ${has(cur) ? '' : 'disabled'}>Borrar</button></div>`;
    });
    h += `<label class="f" style="${chk};margin-top:14px"><input type="checkbox" data-chg="xtQAuto" ${u.xtQAuto !== false ? 'checked' : ''}> Pasar solo al siguiente alumno/a al completar todos los criterios</label></div>`;
    return h;
  }

  /* ================= 8 y 9 · FICHA DEL ALUMNO/A ================= */
  function evolucion(api, g, sid) {
    const e = api.esc, cum = api.st().ui.cum;
    const per = [1, 2, 3].map(p => ({ p, own: api.sum(g, p, false).find(r => r.st.id === sid), tot: api.sum(g, p, cum).find(r => r.st.id === sid) }));
    const used = per.filter(x => x.own && g.criteria.some(c => x.own.per[c.code] && x.own.per[c.code].evs.length));
    if (!used.length) return '<p class="muted">Todavía no hay notas de este alumno/a.</p>';
    // gráfica de la calificación de cada evaluación
    const W = 330, H = 150, L0 = 38, T0 = 12, IW = W - L0 - 14, IH = H - T0 - 30;
    const yOf = v => T0 + IH - (api.num(v) - api.min) / (api.max - api.min) * IH, xOf = p => L0 + (p - 1) * IW / 2;
    const pts = per.filter(x => x.tot && has(x.tot.final) && used.some(u => u.p >= x.p));
    const ticks = api.numeric ? [0, 5, 10] : LVS;
    let svg = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Evolución de la calificación" style="max-width:100%">`;
    ticks.forEach(t => { const y = yOf(t); svg += `<line x1="${L0}" x2="${L0 + IW}" y1="${y}" y2="${y}" stroke="#D5DBE6" stroke-width="1"/><text x="${L0 - 6}" y="${y + 4}" font-size="11" text-anchor="end" fill="#5B6678">${e(String(t))}</text>`; });
    if (api.numeric) { const y5 = yOf(5); svg += `<line x1="${L0}" x2="${L0 + IW}" y1="${y5}" y2="${y5}" stroke="#B3261E" stroke-width="1" stroke-dasharray="4 3"/>`; }
    [1, 2, 3].forEach(p => { svg += `<text x="${xOf(p)}" y="${H - 10}" font-size="11" text-anchor="middle" fill="#5B6678">${PN(p)} eval.</text>`; });
    if (pts.length > 1) svg += `<polyline fill="none" stroke="#1F3864" stroke-width="2" points="${pts.map(x => xOf(x.p) + ',' + yOf(x.tot.final)).join(' ')}"/>`;
    pts.forEach(x => { svg += `<circle cx="${xOf(x.p)}" cy="${yOf(x.tot.final)}" r="5" fill="${api.color(api.band(x.tot.final))}" stroke="#1B2433" stroke-width="1"/><text x="${xOf(x.p)}" y="${yOf(x.tot.final) - 9}" font-size="12" font-weight="700" text-anchor="middle" fill="#1B2433">${e(api.fmt(x.tot.final))}</text>`; });
    svg += '</svg>';
    const crits = [...g.criteria].sort((a, b) => api.critNum(a.code) - api.critNum(b.code)).filter(c => used.some(x => has(x.own.per[c.code] && x.own.per[c.code].level)));
    const arrow = (a, b) => { if (!has(a) || !has(b)) return ''; const d = api.num(b) - api.num(a); return d > 0 ? '<b style="color:#1E6B2E" title="Mejora">↑</b>' : d < 0 ? '<b style="color:#B3261E" title="Empeora">↓</b>' : '<span class="muted" title="Igual">=</span>'; };
    let t = `<table style="width:100%"><thead><tr><th>CE</th><th class="l">Criterio</th>${[1, 2, 3].map(p => `<th>${PN(p)}</th>`).join('')}<th></th></tr></thead><tbody>`;
    crits.forEach(c => {
      const v = per.map(x => x.own && x.own.per[c.code] ? x.own.per[c.code].level : ''), fil = v.map((x, k) => ({ x, k })).filter(o => has(o.x));
      t += `<tr><td><b>${e(c.code)}</b></td><td class="l" style="font-size:12px">${e(c.desc)}</td>${v.map(x => `<td class="lvcell ${has(x) ? 'lv-' + api.band(x) : ''}">${has(x) ? e(api.fmt(x)) : ''}</td>`).join('')}<td>${fil.length > 1 ? arrow(fil[fil.length - 2].x, fil[fil.length - 1].x) : ''}</td></tr>`;
    });
    t += '</tbody></table>';
    return `<div class="row" style="align-items:flex-start;gap:16px"><div><b>Calificación de cada evaluación</b>${cum ? ' <span class="muted" style="font-size:12px">(acumulativa, como en el Resumen)</span>' : ''}<br>${svg}</div>
      <div style="flex:1;min-width:280px"><b>Nota de cada criterio en cada evaluación</b> <span class="muted" style="font-size:12px">(solo con lo trabajado en esa evaluación)</span>${t}</div></div>`;
  }
  function fichaOpen(api, sid) {
    const g = api.G(), st = g.students.find(s => s.id === sid); if (!st) return;
    const e = api.esc, at = k => `data-chg="xtSt" data-s="${e(sid)}" data-k="${k}"`;
    api.modalOpen(`<h2>${e(st.name)} · Ficha</h2>
      <h3>Evolución</h3>${evolucion(api, g, sid)}
      <h3 style="margin-top:16px">Atención a la diversidad</h3>
      <p class="muted" style="font-size:12px;margin-top:0">Privado: la marca y la nota no salen en los informes para familias ni en las exportaciones. Lo que escribas en «Brecha social o digital» y «Adaptaciones» se pone solo en el informe de suspenso (en sus casillas), y ahí lo puedes cambiar.</p>
      <div class="row" style="align-items:flex-end"><label class="f">Marca<select ${at('div')}><option value="">—</option>${api.divs.map(d => `<option ${d === st.div ? 'selected' : ''}>${e(d)}</option>`).join('')}</select></label>
      <label class="f" style="flex:1;min-width:220px">Nota privada (medidas, observaciones…)<input type="text" ${at('dnote')} value="${e(st.dnote || '')}"></label></div>
      <label class="f" style="margin-top:8px">Brecha social o digital (para el informe de suspenso)<input type="text" ${at('brecha')} value="${e(st.brecha || '')}" placeholder="Si no hay, déjalo en blanco"></label>
      <label class="f" style="margin-top:8px">Adaptaciones del alumnado con NEAE (para el informe de suspenso)<textarea ${at('adap')} rows="2" placeholder="Por ejemplo: adaptación de acceso, más tiempo en las pruebas…">${e(st.adap || '')}</textarea></label>`);
  }
  const fichaBtn = sid => `<p style="margin-top:10px"><button class="b sec sm" data-act="xtFicha" data-s="${String(sid).replace(/"/g, '&quot;')}">Ver ficha: evolución y atención a la diversidad</button></p>`;

  /* ================= 2.2 · INDICADOR DE GUARDADO Y AVISO «DESHACER» ================= */
  let svKind = '', svAt = 0, svRetry = null, tTimer = null;
  const SV = {
    saving: ['Guardando…', '#FFF1C9', '#7A5B00', 'Guardando los últimos cambios en tu base de datos…'],
    saved: ['✓ Guardado', '#DDF2DD', '#1E6B2E', 'Todo lo que has escrito está guardado en tu base de datos.'],
    error: ['⚠ No se ha guardado', '#B3261E', '#fff', 'No se ha podido guardar el último cambio. Comprueba la conexión: se vuelve a intentar al recuperarla o con el próximo cambio. No cierres la página hasta que ponga «Guardado».'],
    blocked: ['⚠ Guardado detenido', '#B3261E', '#fff', 'El registro ha quedado vacío y no se guarda para proteger tus datos (mira el aviso rojo de arriba).'],
    nodb: ['⚠ Sin guardado automático', '#B3261E', '#fff', 'No hay conexión con tu base de datos: los cambios no se guardan. Descarga una copia antes de cerrar.'],
    offline: ['⚠ Sin conexión', '#B3261E', '#fff', 'No hay conexión a internet: lo que cambies puede no guardarse. No cierres la página hasta que vuelva a poner «Guardado».']
  };
  /* kind: saving | saved | error | blocked | nodb | '' (o el texto antiguo del curso: «Guardado ✓», «Error al guardar»…). */
  function saveInd(kind, retry) {
    const t = String(kind || '');
    svKind = SV[t] ? t : /Guardando/.test(t) ? 'saving' : /✓/.test(t) ? 'saved' : /Error|No se ha/.test(t) ? 'error' : /Sin guardar|detenido/.test(t) ? 'blocked' : /automático/.test(t) ? 'nodb' : '';
    if (svKind === 'saved') svAt = Date.now();
    if (retry) svRetry = retry;
    paintSave();
  }
  function paintSave() {
    const e = document.getElementById('saveState') || document.getElementById('saveInd'); if (!e) return;
    const k = navigator.onLine === false && svKind && svKind !== 'nodb' && svKind !== 'blocked' ? 'offline' : svKind, m = SV[k];
    if (!m) { e.textContent = ''; e.removeAttribute('style'); e.removeAttribute('title'); return; }
    const hh = d => { const x = new Date(d); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };
    e.textContent = m[0] + (k === 'saved' && svAt ? ' · ' + hh(svAt) : ''); e.title = m[3];
    e.className = ''; e.style.cssText = `background:${m[1]};color:${m[2]};padding:3px 11px;border-radius:12px;font-size:12.5px;font-weight:700;white-space:nowrap;opacity:1;line-height:1.3`;
  }
  window.addEventListener('offline', paintSave);
  window.addEventListener('online', () => { paintSave(); if (svKind === 'error' && svRetry) { try { svRetry(); } catch (e) {} } });
  function toastEl() {
    let e = document.getElementById('xtToast');
    if (!e) {
      e = document.createElement('div'); e.id = 'xtToast'; e.className = 'noprint'; e.setAttribute('role', 'status');
      e.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);background:#1F2937;color:#fff;border-radius:10px;padding:7px 8px 7px 14px;display:none;gap:10px;align-items:center;box-shadow:0 4px 18px rgba(0,0,0,.28);z-index:9000;font-size:14px;max-width:94vw';
      e.addEventListener('click', ev => { if (ev.target.closest('[data-act]') || ev.target.closest('[data-xtclose]')) setTimeout(toastHide, 0); });
      document.body.appendChild(e);
    }
    return e;
  }
  const tbtn = 'background:#fff;color:#1F2937;border:0;border-radius:6px;padding:4px 10px;font-weight:700;cursor:pointer;font-size:13px';
  /* Aviso abajo tras cada cambio, con «Deshacer» (el mismo botón ↶ de arriba y Ctrl+Z). */
  function undoToast(where) {
    const e = toastEl(), w = String(where || '').replace(/[<>&"]/g, '');
    e.innerHTML = `<span>Cambio hecho${w ? ' en <b>' + w + '</b>' : ''}</span><button type="button" data-act="undo" style="${tbtn}">↶ Deshacer</button><button type="button" data-xtclose="1" aria-label="Cerrar" style="background:none;border:0;color:#fff;font-size:16px;cursor:pointer;padding:0 4px">✕</button>`;
    e.style.display = 'flex'; clearTimeout(tTimer); tTimer = setTimeout(toastHide, 6000);
  }
  function toastHide() { const e = document.getElementById('xtToast'); if (e) e.style.display = 'none'; clearTimeout(tTimer); }

  /* ================= 2.2 · REGISTRO POR EVALUACIONES ================= */
  const perOf = i => Number(i.period) || 1;
  function regPeriod(api, g) {
    const u = api.st().ui, cur = g.instruments.find(i => i.id === u.instId);
    return cur ? perOf(cur) : (Number(u.xtRegP) || periodoHoy(api) || Number(u.period) || 1);
  }
  function regTabs(api, g, rp) {
    const n = p => g.instruments.filter(i => perOf(i) === p).length;
    return `<div class="row noprint" style="gap:6px;margin:4px 0 10px">${[1, 2, 3].map(p => `<button class="b ${p === rp ? '' : 'sec'}" data-act="xtRegP" data-p="${p}">${PN(p)} evaluación <span style="opacity:.75;font-weight:400">(${n(p)})</span></button>`).join('')}</div>`;
  }

  /* ================= 2.2 · PRODUCTOS DE ENTREGA OPCIONAL ================= */
  const autoOpc = o => /^recuperaci/i.test(String(o.cat || '').trim()) || /recuperaci|subida|subir/i.test(String(o.name || ''));
  const opcional = ins => !!ins && (ins.opt === true || (ins.opt !== false && autoOpc(ins)));
  function optField(ins) {
    return `<label style="display:flex;gap:6px;margin:10px 0"><input type="checkbox" id="f_opt" ${opcional(ins || {}) ? 'checked' : ''}> Entrega opcional (recuperación, subir nota…): quien no la entrega no sale como pendiente en Entregas ni en los informes</label>`;
  }
  /* Valor que se guarda: nada si coincide con lo automático (por el nombre o la categoría), o true/false si lo has cambiado. */
  function optValue(data) { const c = document.getElementById('f_opt'); if (!c) return undefined; return c.checked === autoOpc(data) ? undefined : c.checked; }
  document.addEventListener('input', ev => {
    const t = ev.target; if (!t || !(t.id === 'f_name' || t.id === 'f_cat' || t.id === 'f_catOtraIn')) return;
    const c = document.getElementById('f_opt'); if (!c || c.dataset.touched) return;
    const v = id => (document.getElementById(id) || {}).value || '';
    c.checked = autoOpc({ name: v('f_name'), cat: v('f_cat') === '__otra' ? v('f_catOtraIn') : v('f_cat') });
  }, true);
  document.addEventListener('change', ev => { const t = ev.target; if (t && t.id === 'f_opt') t.dataset.touched = '1'; if (t && (t.id === 'f_cat')) t.dispatchEvent(new Event('input', { bubbles: true })); }, true);
  const pendiente = (ins, e) => e !== 'ok' && e !== 'opc' && !(e === 'np' && opcional(ins));

  /* ================= 2.2 · CALENDARIO ESCOLAR DEL CENTRO ================= */
  const ESC = {
    inicio: ['#C5DDA0', '#3C5A14', 'Inicio de clases'], festivo: ['#F4B6B0', '#8A1C12', 'Festivo'], vacaciones: ['#F9D2A8', '#8A4B00', 'Vacaciones'],
    libre: ['#DCCFEB', '#4B2C73', 'Libre disposición'], nolectivo: ['#BFE3C6', '#1E6B2E', 'No lectivo'], informativa: ['#DCE8F5', '#1F3864', 'Evaluación informativa'],
    evaluacion: ['#BCCDE6', '#1F3864', 'Sesión de evaluación'], familias: ['#FFF3A6', '#6B5800', 'Familias: reunión'], notas: ['#F6D3D1', '#8A1C12', 'Entrega de calificaciones']
  };
  const NOLECT = { festivo: 1, vacaciones: 1, libre: 1, nolectivo: 1 };
  function escolar(api) {
    const C = window.CAL_ESCOLAR, info = window.CURSO_INFO || {}, m = /(\d{4})\s*\/\s*(\d{2,4})/.exec(String(info.anio || ''));
    if (!C || !m) return null;
    return C[`${m[1]}/${m[2].slice(-2)}`] || null;
  }
  /* Mapa fecha → [{ t: tipo, x: texto }] del calendario escolar de este año. */
  function escDias(api) {
    const c = escolar(api), out = {}; if (!c) return out;
    (c.dias || []).forEach(([f, t, x]) => {
      const [a, b] = Array.isArray(f) ? f : [f, f];
      for (let d = D0(a); iso(d) <= b; d.setDate(d.getDate() + 1)) (out[iso(d)] = out[iso(d)] || []).push({ t, x });
    });
    return out;
  }
  function escLeyenda(E) {
    const usados = new Set(); Object.values(E).forEach(L => L.forEach(e => usados.add(e.t)));
    return Object.entries(ESC).filter(([k]) => usados.has(k)).map(([, [bg, fg, t]]) => `<span class="tag" ${tagSt(bg, fg)}>${t}</span>`).join(' ');
  }

  /* ================= 11 · CALENDARIO (pestaña) ================= */
  const D0 = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const lunes = s => { const d = D0(s), k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return iso(d); };
  const DIAS = ['lu', 'ma', 'mi', 'ju', 'vi', 'sá', 'do'];
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const EST = { prox: ['Próximo', '#E3ECF9', '#1F3864'], sin: ['Sin corregir', '#FADBD8', '#8A1C12'], medias: ['A medias', '#FFF1C9', '#7A5B00'], ok: ['Corregido', '#DDF2DD', '#1E6B2E'] };
  function calItems(api, g0) {
    const u = api.st().ui, P = Number(u.xtCalP) || 0, hoy = api.today(), gs = u.xtCalAll ? api.st().groups : [g0], items = [], sinF = [];
    gs.forEach(g => g.instruments.forEach(ins => {
      if (P && Number(ins.period) !== P) return;
      const filled = Object.values(ins.levels || {}).reduce((n, m) => n + Object.values(m).filter(has).length, 0), total = g.students.length * ins.ces.length;
      const k = ins.date && ins.date > hoy ? 'prox' : !filled ? 'sin' : filled < total ? 'medias' : 'ok';
      const it = { g, ins, filled, total, k };
      if (ins.date) items.push(it); else sinF.push(it);
    }));
    items.sort((x, y) => x.ins.date < y.ins.date ? -1 : x.ins.date > y.ins.date ? 1 : 0);
    return { gs, items, sinF };
  }
  const estTxt = it => it.k === 'medias' ? `A medias (${it.filled}/${it.total})` : EST[it.k][0];
  // marcas del calendario: hoy y el comienzo de cada evaluación (Ajustes)
  function hitos(api) { const f = api.st().evalIni || {}, m = {}; [2, 3].forEach(p => { if (f[p]) m[f[p]] = `Empieza la ${PN(p)} evaluación`; }); return m; }
  function viewCal(api, g0) {
    const u = api.st().ui, e = api.esc, hoy = api.today(), P = Number(u.xtCalP) || 0, vista = u.xtCalV === 'sem' ? 'sem' : 'mes';
    let h = `<div class="noprint"><h2>Calendario</h2><p class="hint">Los productos de ${u.xtCalAll ? 'todos tus grupos de este curso' : 'este grupo'} en su fecha, con su estado: <b>próximo</b>, <b>sin corregir</b> (ya pasó la fecha y no tiene ninguna nota), <b>a medias</b> o <b>corregido</b>. Pulsa un producto de este grupo para registrar sus notas. También se marcan hoy, el comienzo de cada evaluación (las fechas de Ajustes) y el calendario escolar del centro: festivos, vacaciones, sesiones de evaluación, reuniones con las familias y entrega de calificaciones.</p></div>
    <div class="card noprint"><div class="row" style="align-items:flex-end;gap:8px">
      <div class="row" style="gap:6px"><button class="b ${vista === 'mes' ? '' : 'sec'} sm" data-act="xtCalV" data-v="mes">Mes</button><button class="b ${vista === 'sem' ? '' : 'sec'} sm" data-act="xtCalV" data-v="sem">Semanas</button></div>
      <label class="f">Evaluación<select data-chg="xtCalP"><option value="0">Todas</option>${[1, 2, 3].map(p => `<option value="${p}" ${p === P ? 'selected' : ''}>${PN(p)}</option>`).join('')}</select></label>
      ${api.st().groups.length > 1 ? `<label class="f" style="${chk}"><input type="checkbox" data-chg="xtCalAll" ${u.xtCalAll ? 'checked' : ''}> Todos los grupos de este curso</label>` : ''}
      ${escolar(api) ? `<label class="f" style="${chk}"><input type="checkbox" data-chg="xtCalEsc" ${u.xtCalEsc !== false ? 'checked' : ''}> Calendario escolar</label>` : ''}
      <div style="flex:1"></div><span style="display:flex;gap:4px;flex-wrap:wrap">${Object.values(EST).map(([t, bg, fg]) => `<span class="tag" ${tagSt(bg, fg)}>${t}</span>`).join('')}</span></div></div>`;
    const C = calItems(api, g0);
    h += vista === 'mes' ? calMes(api, g0, C, hoy) : calSemanas(api, g0, C, hoy);
    if (C.sinF.length) h += `<div class="card"><b>Productos sin fecha</b> <span class="muted" style="font-size:12px">(ponles fecha en Productos → Editar para que salgan en el calendario)</span><div style="margin-top:4px">${C.sinF.map(it => `<span class="tag">${e(it.ins.name)}${C.gs.length > 1 ? ' · ' + e(it.g.name) : ''}</span>`).join(' ')}</div></div>`;
    return h;
  }
  function calMes(api, g0, C, hoy) {
    const u = api.st().ui, e = api.esc, mes = /^\d{4}-\d{2}$/.test(u.xtCalM || '') ? u.xtCalM : hoy.slice(0, 7);
    const [y, m] = mes.split('-').map(Number), ini = new Date(y, m - 1, 1), k0 = (ini.getDay() + 6) % 7, dias = new Date(y, m, 0).getDate();
    const H = hitos(api), porDia = {}; C.items.forEach(it => { (porDia[it.ins.date] = porDia[it.ins.date] || []).push(it); });
    const E = u.xtCalEsc !== false ? escDias(api) : {};
    const prev = iso(new Date(y, m - 2, 1)).slice(0, 7), next = iso(new Date(y, m, 1)).slice(0, 7);
    const nMes = C.items.filter(it => it.ins.date.slice(0, 7) === mes).length;
    let h = `<div class="card"><div class="row" style="align-items:center;gap:8px;margin-bottom:8px"><button class="b sec sm" data-act="xtCalM" data-v="${prev}">← ${MESES[(m + 10) % 12]}</button>
      <h3 style="margin:0;min-width:170px;text-align:center;text-transform:capitalize">${MESES[m - 1]} ${y}</h3><button class="b sec sm" data-act="xtCalM" data-v="${next}">${MESES[m % 12]} →</button>
      ${mes !== hoy.slice(0, 7) ? '<button class="b sec sm" data-act="xtCalM" data-v="">Hoy</button>' : ''}<span class="muted" style="font-size:12px">${nMes} producto${nMes === 1 ? '' : 's'} este mes</span></div>
      <div style="display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px">${DIAS.map((d, i) => `<div style="text-align:center;font-size:12px;font-weight:700;color:${i > 4 ? '#8A93A3' : '#1F3864'};padding:2px 0">${d}</div>`).join('')}`;
    for (let i = 0; i < k0; i++) h += '<div></div>';
    for (let d = 1; d <= dias; d++) {
      const f = iso(new Date(y, m - 1, d)), L = porDia[f] || [], fin = ((k0 + d - 1) % 7) > 4, esHoy = f === hoy;
      const pe = {}; L.forEach(it => { if (/prueba/i.test(it.ins.cat || '')) pe[it.g.id] = (pe[it.g.id] || 0) + 1; });
      const junt = Object.values(pe).some(n => n > 1), ev = E[f] || [], nl = ev.find(x => NOLECT[x.t]);
      h += `<div style="min-height:82px;border:${esHoy ? '2px solid #1F3864' : '1px solid var(--line,#C9D1E0)'};border-radius:6px;padding:3px 4px;background:${nl ? ESC[nl.t][0] : fin ? '#F4F6FA' : 'var(--card,#fff)'};overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px"><b style="${esHoy ? 'background:#1F3864;color:#fff;border-radius:9px;padding:0 6px' : ''}">${d}</b>${junt ? '<span title="Se juntan varias pruebas escritas el mismo día" style="color:#B3261E">⚠</span>' : nl && L.length ? '<span title="Hay un producto en un día no lectivo" style="color:#B3261E">⚠</span>' : ''}</div>
        ${H[f] ? `<div style="font-size:10.5px;font-weight:700;color:#1E6B2E;margin:1px 0">▶ ${H[f]}</div>` : ''}
        ${ev.map(x => `<div title="${e(x.x)}" style="font-size:10.5px;font-weight:700;color:${ESC[x.t][1]};${NOLECT[x.t] ? '' : 'background:' + ESC[x.t][0] + ';'}border-radius:3px;padding:0 3px;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${e(x.x)}</div>`).join('')}
        ${L.map(it => { const [, bg, fg] = EST[it.k], mine = it.g === g0, tt = `${it.ins.name}${C.gs.length > 1 ? ' · ' + it.g.name : ''} · ${it.ins.cat || ''} · ${PN(Number(it.ins.period) || 1)} eval. · ${estTxt(it)}`;
          return `<div ${mine ? `data-act="instGo" data-i="${e(it.ins.id)}"` : ''} title="${e(tt)}" style="background:${bg};color:${fg};font-size:11px;border-radius:4px;padding:1px 4px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${mine ? 'cursor:pointer' : ''}">${e(it.ins.name)}${C.gs.length > 1 ? ` <span style="opacity:.75">· ${e(it.g.name)}</span>` : ''}</div>`; }).join('')}</div>`;
    }
    return h + '</div>' + (Object.keys(E).length ? `<div class="muted" style="margin-top:8px;font-size:12px;display:flex;gap:4px;flex-wrap:wrap;align-items:center">Calendario escolar: ${escLeyenda(E)}</div>` : '') + '</div>';
  }
  function calSemanas(api, g0, C, hoy) {
    const e = api.esc, H = hitos(api), u = api.st().ui, E = u.xtCalEsc !== false ? escDias(api) : {};
    if (!C.items.length) return '<div class="card empty">No hay productos con fecha.</div>';
    const W = new Map(); C.items.forEach(it => { const k = lunes(it.ins.date); if (!W.has(k)) W.set(k, []); W.get(k).push(it); });
    const esta = lunes(hoy); let h = '';
    W.forEach((L, k) => {
      const fin = D0(k); fin.setDate(fin.getDate() + 6); const kf = iso(fin);
      const pe = {}; L.forEach(it => { if (/prueba/i.test(it.ins.cat || '')) pe[it.g.id] = (pe[it.g.id] || 0) + 1; });
      const junt = Object.entries(pe).filter(([, n]) => n > 1).map(([gid, n]) => `⚠ Se juntan ${n} pruebas escritas${C.gs.length > 1 ? ' de ' + e((C.gs.find(x => x.id === gid) || {}).name || '') : ''}`);
      const hi = Object.entries(H).filter(([f]) => f >= k && f <= kf).map(([, t]) => ` <span class="tag" ${tagSt('#DDF2DD', '#1E6B2E')}>▶ ${t}</span>`).join('');
      const evs = {}; Object.keys(E).filter(f => f >= k && f <= kf).sort().forEach(f => E[f].forEach(x => { const id = x.t + '|' + x.x; if (!evs[id]) evs[id] = { x, a: f, b: f }; else evs[id].b = f; }));
      const esc2 = Object.values(evs).map(({ x, a, b }) => ` <span class="tag" ${tagSt(ESC[x.t][0], ESC[x.t][1])}>${e(x.x)} · ${api.fmtDate(a).slice(0, 5)}${b !== a ? '–' + api.fmtDate(b).slice(0, 5) : ''}</span>`).join('');
      h += `<div class="card" style="margin:8px 0;${k === esta ? 'border:2px solid #1F3864' : ''}"><div class="row" style="align-items:center"><b>Semana del ${api.fmtDate(k)} al ${api.fmtDate(kf)}</b>${k === esta ? ' <span class="tag">esta semana</span>' : ''}${hi}${esc2}${junt.map(t => ` <span class="tag warn">${t}</span>`).join('')}</div>
        <table style="width:100%;margin-top:6px"><tbody>${L.map(it => { const [, bg, fg] = EST[it.k], d = D0(it.ins.date);
          return `<tr><td style="width:80px;white-space:nowrap">${DIAS[(d.getDay() + 6) % 7]} ${api.fmtDate(it.ins.date)}</td><td class="l"><b>${e(it.ins.name)}</b>${C.gs.length > 1 ? ` <span class="muted">· ${e(it.g.name)}</span>` : ''} <span class="muted" style="font-size:12px">· ${e(it.ins.cat || '')} · ${PN(Number(it.ins.period) || 1)} eval.</span></td><td style="width:150px"><span class="tag" ${tagSt(bg, fg)}>${estTxt(it)}</span></td><td style="width:90px">${it.g === g0 ? `<button class="b sm" data-act="instGo" data-i="${e(it.ins.id)}">Registrar</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
    });
    return h;
  }


  /* ================= 10 · HOJA DE REGISTRO IMPRIMIBLE (PDF) ================= */
  async function hojaPdf(api, insId) {
    const g = api.G(), ins = g.instruments.find(i => i.id === insId); if (!ins || !window.RECUP || !RECUP.mkPdf) return;
    if (!g.students.length) { await api.tell('Este grupo no tiene alumnado.'); return; }
    const ces = [...ins.ces].sort((a, b) => api.critNum(a) - api.critNum(b)), nap = ins.nap || 0;
    const ncol = ces.length * (nap ? nap + 1 : 1), land = ncol > 5;
    const K = RECUP.mkPdf({ landscape: land, head: `${g.name} · ${g.subject || ''}` }), CM = K.CM;
    const wN = 0.9 * CM, wName = 6 * CM, wObs = Math.max(3.5 * CM, K.CW * 0.22);
    let wc = (K.CW - wN - wName - wObs) / Math.max(1, ncol); if (wc > 2.4 * CM) wc = 2.4 * CM;
    const wObs2 = K.CW - wN - wName - wc * ncol;
    K.para('Hoja de registro · ' + ins.name, 14, true);
    K.para([`${PN(Number(ins.period) || 1)} evaluación`, ins.date ? 'Fecha: ' + api.fmtDate(ins.date) : '', ins.cat || '', (ins.iev || []).length ? 'Instrumentos: ' + ins.iev.join(', ') : ''].filter(Boolean).join(' · '), 9, false);
    K.para(api.numeric ? 'Escribe la nota de 0 a 10 (NP = no presentado).' : 'Escribe el nivel: IN · SU · BI · NT · SB (NP = no presentado).', 8.5, false);
    K.blank(6);
    const head = () => {
      if (nap) {
        K.row([{ t: '', w: wN }, { t: '', w: wName }, ...ces.map(c => ({ t: 'CE ' + c, w: wc * (nap + 1), b: 1, center: 1, size: 8.5, fill: '#DCE3EF' })), { t: '', w: wObs2 }], 0, 2);
        K.row([{ t: 'Nº', w: wN, b: 1, center: 1, size: 8.5, fill: '#DCE3EF' }, { t: 'Alumno/a', w: wName, b: 1, size: 8.5, fill: '#DCE3EF' }, ...ces.flatMap(() => [...Array.from({ length: nap }, (_, k) => ({ t: 'a' + (k + 1), w: wc, center: 1, size: 8, fill: '#EEF2F8' })), { t: 'Nota', w: wc, b: 1, center: 1, size: 8, fill: '#DCE3EF' }]), { t: 'Observaciones', w: wObs2, b: 1, size: 8.5, fill: '#DCE3EF' }], 0, 2);
      } else K.row([{ t: 'Nº', w: wN, b: 1, center: 1, size: 8.5, fill: '#DCE3EF' }, { t: 'Alumno/a', w: wName, b: 1, size: 8.5, fill: '#DCE3EF' }, ...ces.map(c => ({ t: 'CE ' + c, w: wc, b: 1, center: 1, size: 8.5, fill: '#DCE3EF' })), { t: 'Observaciones', w: wObs2, b: 1, size: 8.5, fill: '#DCE3EF' }], 0, 2);
    };
    head(); K.pageHook = head;
    g.students.forEach((s, i) => K.row([{ t: String(i + 1), w: wN, center: 1, size: 8.5 }, { t: s.name, w: wName, size: 8.5 }, ...Array.from({ length: ncol }, () => ({ t: '', w: wc })), { t: '', w: wObs2 }], 0.78 * CM, 2));
    K.pageHook = null;
    await api.download(`hoja_registro_${lim(ins.name)}_${lim(g.name)}.pdf`, K.finish('Hoja de registro · ' + ins.name), 'application/pdf');
  }

  /* ================= 7 · ANÁLISIS DE RESULTADOS ================= */
  function analisisData(api, g, p, cum) {
    const rows = api.sum(g, p, cum), con = rows.filter(r => has(r.final)), ap = con.filter(r => !api.low(r.final));
    const dist = {}; LVS.forEach(l => { dist[l] = con.filter(r => api.band(r.final) === l).length; });
    const nums = con.map(r => api.num(r.final));
    const media = api.numeric && nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length) : null;
    const moda = !api.numeric && con.length ? LVS.reduce((a, l) => dist[l] > dist[a] ? l : a, 'IN') : null;
    const crit = [...g.criteria].sort((a, b) => api.critNum(a.code) - api.critNum(b.code)).map(c => {
      const v = rows.map(r => r.per[c.code] && r.per[c.code].level).filter(has); if (!v.length) return null;
      const ok = v.filter(x => !api.low(x)).length, m = api.numeric ? v.reduce((a, x) => a + api.num(x), 0) / v.length : null;
      return { c, n: v.length, ok, pct: ok / v.length * 100, m };
    }).filter(Boolean);
    return { rows, con, ap, dist, media, moda, crit, sin: rows.length - con.length };
  }
  const pc = x => (Math.round(x * 10) / 10).toLocaleString('es-ES') + ' %';
  const n2 = x => x == null ? '—' : (Math.round(x * 100) / 100).toLocaleString('es-ES');
  function analisis(api, g) {
    const u = api.st().ui, p = u.period, e = api.esc, A = analisisData(api, g, p, u.cum);
    let h = `<div class="noprint"><h2>Análisis de resultados</h2><p class="hint">Resumen del grupo para la sesión de evaluación, el acta o la memoria del departamento: aprobados y suspensos, distribución de calificaciones, criterios con peores resultados y comparación entre tus grupos de este curso. Se descarga en PDF.</p></div>`;
    h += api.bar(`<div style="flex:1"></div><button class="b" data-act="xtAnaPdf">Descargar PDF</button>`);
    if (!g.students.length) return h + '<div class="card empty">Sin alumnado.</div>';
    const N = A.con.length, tot = N || 1;
    h += `<div class="card"><h3 style="margin-top:0">${e(g.name)} · ${e(g.subject || '')} · ${PN(p)} evaluación${u.cum && p > 1 ? ' (acumulativa)' : ''}</h3>
      <div class="row" style="gap:6px 24px"><span><b>Alumnado:</b> ${A.rows.length}${A.sin ? ` <span class="muted">(${A.sin} sin calificación)</span>` : ''}</span><span><b>Aprobados:</b> ${A.ap.length} (${N ? pc(A.ap.length / tot * 100) : '—'})</span><span><b>Suspensos:</b> ${N - A.ap.length} (${N ? pc((N - A.ap.length) / tot * 100) : '—'})</span>${api.numeric ? `<span><b>Media:</b> ${n2(A.media)}</span>` : `<span><b>Calificación más frecuente:</b> ${A.moda || '—'}</span>`}</div>
      <h3>Distribución de calificaciones</h3><div style="display:flex;flex-direction:column;gap:4px;max-width:560px">${LVS.map(l => `<div style="display:flex;align-items:center;gap:8px"><span class="chip lv-${l}" style="min-width:42px;text-align:center">${l}</span><div style="flex:1;background:#EEF1F6;border-radius:4px;height:18px"><div class="lv-${l}" style="height:18px;border-radius:4px;width:${N ? A.dist[l] / tot * 100 : 0}%"></div></div><span style="min-width:90px;font-size:13px">${A.dist[l]} (${N ? pc(A.dist[l] / tot * 100) : '—'})</span></div>`).join('')}</div></div>`;
    h += `<div class="card"><h3 style="margin-top:0">Resultados por criterio</h3><p class="muted" style="font-size:12px;margin-top:0">Ordenados de peor a mejor. En rojo, los que supera menos de la mitad del alumnado con nota.</p>
      ${A.crit.length ? `<table style="width:100%"><thead><tr><th>CE</th><th class="l">Criterio</th><th>Con nota</th><th>Lo superan</th>${api.numeric ? '<th>Media</th>' : ''}</tr></thead><tbody>${A.crit.slice().sort((a, b) => a.pct - b.pct).map(x => `<tr${x.pct < 50 ? ' style="background:#FDECEA"' : ''}><td><b>${e(x.c.code)}</b></td><td class="l" style="font-size:12px">${e(x.c.desc)}</td><td>${x.n}</td><td><b>${x.ok}</b> (${pc(x.pct)})</td>${api.numeric ? `<td>${n2(x.m)}</td>` : ''}</tr>`).join('')}</tbody></table>` : '<p class="muted">Sin criterios con nota en esta evaluación.</p>'}</div>`;
    const gs = api.st().groups;
    if (gs.length > 1) h += `<div class="card"><h3 style="margin-top:0">Comparación entre grupos</h3><table style="width:auto"><thead><tr><th class="l">Grupo</th><th>Con calificación</th><th>Aprobados</th><th>Suspensos</th>${api.numeric ? '<th>Media</th>' : ''}</tr></thead><tbody>${gs.map(gg => { const B = analisisData(api, gg, p, u.cum), M = B.con.length; return `<tr${gg === g ? ' style="font-weight:700"' : ''}><td class="l">${e(gg.name)}</td><td>${M}</td><td>${B.ap.length} (${M ? pc(B.ap.length / M * 100) : '—'})</td><td>${M - B.ap.length} (${M ? pc((M - B.ap.length) / M * 100) : '—'})</td>${api.numeric ? `<td>${n2(B.media)}</td>` : ''}</tr>`; }).join('')}</tbody></table></div>`;
    h += `<div class="card"><h3 style="margin-top:0">Valoración y propuestas de mejora</h3><textarea data-chg="xtAnaObs" rows="5" style="width:100%" placeholder="Causas de los resultados, medidas que se van a tomar… (sale en el PDF)">${e((g.anaObs || {})[p] || '')}</textarea></div>`;
    return h;
  }
  async function analisisPdf(api) {
    const g = api.G(), u = api.st().ui, p = u.period, A = analisisData(api, g, p, u.cum);
    if (!window.RECUP || !RECUP.mkPdf) return;
    const K = RECUP.mkPdf({ head: 'APP Notas · Análisis de resultados' }), CM = K.CM, N = A.con.length, tot = N || 1;
    const doc = (window.DOC_INFO && window.DOC_INFO()) || {}, anio = (window.CURSO_INFO && window.CURSO_INFO.anio) || '';
    K.para('ANÁLISIS DE RESULTADOS', 14, true, { center: 1 });
    K.para(`${g.name} · ${g.subject || ''} · ${PN(p)} evaluación${u.cum && p > 1 ? ' (acumulativa)' : ''}${anio ? ' · ' + anio : ''}`, 10, false, { center: 1 });
    if (doc.nombre) K.para('Docente: ' + doc.nombre, 9, false, { center: 1 });
    K.blank(8);
    const H = t => ({ t, b: 1, size: 9, fill: '#DCE3EF', center: 1 });
    K.para('Resultados del grupo', 11, true); K.blank(3);
    K.row([H('Alumnado'), H('Con calificación'), H('Aprobados'), H('Suspensos'), H(api.numeric ? 'Media' : 'Más frecuente')]);
    K.row([{ t: String(A.rows.length), center: 1 }, { t: String(N), center: 1 }, { t: `${A.ap.length} (${N ? pc(A.ap.length / tot * 100) : '—'})`, center: 1 }, { t: `${N - A.ap.length} (${N ? pc((N - A.ap.length) / tot * 100) : '—'})`, center: 1 }, { t: api.numeric ? n2(A.media) : (A.moda || '—'), center: 1 }]);
    K.blank(8); K.para('Distribución de calificaciones', 11, true); K.blank(3);
    K.row(LVS.map(l => ({ t: api.numeric ? l + ' (' + ({ IN: '0–4', SU: '5', BI: '6', NT: '7–8', SB: '9–10' })[l] + ')' : l, b: 1, size: 9, center: 1, fill: api.color(l) })));
    K.row(LVS.map(l => ({ t: `${A.dist[l]} (${N ? pc(A.dist[l] / tot * 100) : '—'})`, center: 1 })));
    K.blank(8); K.para('Resultados por criterio (de peor a mejor)', 11, true); K.blank(3);
    if (A.crit.length) {
      const hd = () => K.row([{ ...H('CE'), w: 1.4 * CM }, { ...H('Criterio'), center: 0 }, { ...H('Con nota'), w: 2 * CM }, { ...H('Lo superan'), w: 2.8 * CM }, ...(api.numeric ? [{ ...H('Media'), w: 1.6 * CM }] : [])]);
      hd(); K.pageHook = hd;
      A.crit.slice().sort((a, b) => a.pct - b.pct).forEach(x => K.row([{ t: x.c.code, w: 1.4 * CM, center: 1, b: 1, fill: x.pct < 50 ? '#FDECEA' : null }, { t: x.c.desc, size: 8.5, fill: x.pct < 50 ? '#FDECEA' : null }, { t: String(x.n), w: 2 * CM, center: 1 }, { t: `${x.ok} (${pc(x.pct)})`, w: 2.8 * CM, center: 1 }, ...(api.numeric ? [{ t: n2(x.m), w: 1.6 * CM, center: 1 }] : [])]));
      K.pageHook = null;
    } else K.para('Sin criterios con nota en esta evaluación.', 9, false);
    const gs = api.st().groups;
    if (gs.length > 1) {
      K.blank(8); K.para('Comparación entre grupos', 11, true); K.blank(3);
      K.row([{ ...H('Grupo'), center: 0 }, H('Con calificación'), H('Aprobados'), H('Suspensos'), ...(api.numeric ? [H('Media')] : [])]);
      gs.forEach(gg => { const B = analisisData(api, gg, p, u.cum), M = B.con.length; K.row([{ t: gg.name, b: gg === g }, { t: String(M), center: 1 }, { t: `${B.ap.length} (${M ? pc(B.ap.length / M * 100) : '—'})`, center: 1 }, { t: `${M - B.ap.length} (${M ? pc((M - B.ap.length) / M * 100) : '—'})`, center: 1 }, ...(api.numeric ? [{ t: n2(B.media), center: 1 }] : [])]); });
    }
    const obs = ((g.anaObs || {})[p] || '').trim();
    if (obs) { K.blank(8); K.para('Valoración y propuestas de mejora', 11, true); K.blank(3); obs.split(/\r?\n/).forEach(l => K.para(l, 10, false)); }
    await api.download(`analisis_resultados_${lim(g.name)}_${p}evaluacion.pdf`, K.finish('Análisis de resultados · ' + g.name), 'application/pdf');
  }

  /* ================= acciones y cambios ================= */
  async function onAct(a, t, api) {
    const g = api.G(), S = api.st(), u = S.ui, d = t.dataset;
    switch (a) {
      case 'xtRegP': { const p = Number(d.p) || 1, L = g.instruments.filter(i => perOf(i) === p), past = L.filter(i => i.date && i.date <= api.today()).sort((x, y) => x.date < y.date ? 1 : -1); u.xtRegP = p; u.instId = (past[0] || L[0] || {}).id || ''; u.xtQIdx = 0; api.save(); api.render(); return; }
      case 'xtIniEsc': { const c = escolar(api); if (!c) return; S.evalIni = Object.assign({}, S.evalIni || {}, { 2: c.ini2, 3: c.ini3 }); api.save(); api.render(); return; }
      case 'xtCerrar': {
        const p = Number(d.p) || u.period, ya = !!cierre(g, p);
        if (!await api.ask(ya ? `Se guardarán como cerradas las calificaciones de ahora de la ${PN(p)} evaluación, en lugar de las del cierre anterior. ¿Continuar?` : `Se guardan tal cual las calificaciones de ahora de la ${PN(p)} evaluación (las que pasas a Pincel Ekade). Si después cambia alguna, el Resumen la marcará con ⚠. ¿Cerrar la ${PN(p)} evaluación?`, ya ? 'Actualizar' : 'Cerrar')) return;
        const notas = {}; api.sum(g, p, u.cum).forEach(r => { notas[r.st.id] = has(r.final) ? api.fmt(r.final) : ''; });
        ensure(g, 'cierres')[p] = { fecha: api.today(), cum: !!u.cum, notas }; CAM = null;
        api.save(); api.render(); return;
      }
      case 'xtReabrir': {
        const p = Number(d.p) || u.period;
        if (!await api.ask(`¿Reabrir la ${PN(p)} evaluación? Se olvidan las calificaciones guardadas al cerrarla.`, 'Reabrir')) return;
        delete ensure(g, 'cierres')[p]; CAM = null; api.save(); api.render(); return;
      }
      case 'xtPincel': pincelOpen(api); return;
      case 'xtPinCopy': await pincelCopy(); return;
      case 'xtFicha': fichaOpen(api, d.s); return;
      case 'xtQuick': u.xtQuick = !u.xtQuick; api.save(); api.render(); return;
      case 'xtQNav': u.xtQIdx = (Number(u.xtQIdx) || 0) + Number(d.d); api.save(); api.render(); return;
      case 'xtQ': {
        const ins = g.instruments.find(i => i.id === d.i); if (!ins) return;
        api.setLevel(ins.id, d.s, d.c, api.val(d.v));
        const full = ins.ces.every(c => has((ins.levels[d.s] || {})[c]));
        if (has(d.v) && full && u.xtQAuto !== false && (Number(u.xtQIdx) || 0) < g.students.length - 1) u.xtQIdx = (Number(u.xtQIdx) || 0) + 1;
        api.save(); api.render(); return;
      }
      case 'xtCalV': u.xtCalV = d.v === 'sem' ? 'sem' : 'mes'; api.save(); api.render(); return;
      case 'xtCalM': u.xtCalM = d.v || ''; api.save(); api.render(); return;
      case 'xtHoja': await hojaPdf(api, d.i); return;
      case 'xtAnaPdf': await analisisPdf(api); return;
      case 'xtRecIns': {
        const p = Number(d.p) || 1, L = recupList(api, g, p), set = new Set();
        L.forEach(x => { if (x.r) g.criteria.forEach(c => { const l = x.r.per[c.code] && x.r.per[c.code].level; if (has(l) && api.low(l)) set.add(c.code); }); });
        const n = api.mkIns(`Recuperación ${PN(p)} evaluación`, api.recCat, api.today(), [...set], { period: p });
        g.instruments.push(n); api.save(); api.render(); api.instForm(n.id); return;
      }
    }
  }
  async function onChange(k, t, api) {
    const g = api.G(), S = api.st(), u = S.ui, d = t.dataset;
    switch (k) {
      case 'xtIni': { S.evalIni = S.evalIni || {}; if (t.value) S.evalIni[d.p] = t.value; else delete S.evalIni[d.p]; api.save(); api.render(); return; }
      case 'xtPinSolo': u.xtPinSolo = t.checked; api.save(); pincelOpen(api); return;
      case 'xtSt': {
        const st = g.students.find(s => s.id === d.s); if (!st) return;
        st[d.k] = t.value; api.save(); if (d.k === 'div') api.render(); return;
      }
      case 'xtRec': {
        const p = d.p, R = ensure(g, 'recup'); R[p] = R[p] || {}; const e = (R[p][d.s] = R[p][d.s] || {});
        e[d.k] = t.type === 'checkbox' ? t.checked : t.value;
        if (d.k === 'ent' && t.checked && !e.entF) e.entF = api.today();
        api.save(); if (d.k === 'est' || d.k === 'ent') api.render(); return;
      }
      case 'xtRecP': u.xtRecP = Number(t.value) || 1; api.save(); api.render(); return;
      case 'xtQSel': u.xtQIdx = Number(t.value) || 0; api.save(); api.render(); return;
      case 'xtQAuto': u.xtQAuto = t.checked; api.save(); return;
      case 'xtCalAll': u.xtCalAll = t.checked; api.save(); api.render(); return;
      case 'xtCalP': u.xtCalP = Number(t.value) || 0; api.save(); api.render(); return;
      case 'xtCalEsc': u.xtCalEsc = t.checked; api.save(); api.render(); return;
      case 'xtAnaObs': { const A = ensure(g, 'anaObs'); if (t.value.trim()) A[u.period] = t.value; else delete A[u.period]; api.save(); return; }
    }
  }

  window.EXTRAS = { periodoDe, periodoHoy, fechasCard, fechaProducto, checkPeriodo, resumenTop, marcas, recTag, registroAviso,
    viewRecup, quickBtn, quickView, fichaOpen, fichaBtn, viewCal, analisis, saveInd, undoToast, toastHide, regPeriod, regTabs, opcional, optField, optValue, pendiente, onAct, onChange };
})();
