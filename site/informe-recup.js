/* ============================================================
   Informe de alumnado suspenso y plan de recuperación (común a los tres cursos).
   Cada curso le pasa un «ctx» con su alumnado ya calculado:
     { st: state, g: grupo, period, bar: evalBar,
       rows: [{ sid, name, final, minTxt, fail, crits: [{ code, desc, nota, low }] }] }
   Guarda en el grupo g.recInf = { materia, grupo, tutor, localidad, plan:{p}, fecha:{p}, st:{sid:{p:{obs,brecha,neae}}} }
   y en el curso state.riDesc = { 'CE': 'descriptores operativos' }.
   Salidas: vista en la app, .html para imprimir o PDF y .odt editable (Word / LibreOffice).
   ============================================================ */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const xe = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const lines = s => String(s || '').split(/\r?\n/).map(x => x.replace(/^\s*[-•>·*]\s*/, '').trim()).filter(Boolean);
  const ceOf = code => String(code).split('.')[0].trim();

  const PLAN = [
    'Mejorar su expresión oral y escrita, con fluidez, coherencia y corrección adecuadas a los diferentes contextos sociales y académicos.',
    'Comprender, interpretar y valorar con actitud crítica textos orales y escritos de distintos ámbitos, con especial énfasis en los textos académicos.',
    'Localizar, seleccionar y contrastar de manera autónoma la información procedente de diferentes fuentes, integrándola y transformándola en conocimiento.',
    'Utilizar métodos inductivos y deductivos propios del razonamiento matemático en situaciones conocidas, empleando diferentes estrategias para resolver problemas.',
    'Utilizar el pensamiento científico para entender y explicar los fenómenos que ocurren a su alrededor, planteándose preguntas y utilizando herramientas e instrumentos adecuados.',
    'Participar de forma activa y constructiva en el desarrollo de las clases.',
    'Contribuir a los trabajos colaborativos que se propongan, aportando su parte de trabajo y participando en el grupo.',
    'Mejorar la comunicación con los demás miembros del aula, tanto en el trabajo diario como al exponer los trabajos realizados en grupo.',
    'Utilizar la información disponible en internet, aprendiendo a citar las fuentes y a discriminar las distintas informaciones sobre los fenómenos estudiados en clase.',
    'Entregar las tareas asignadas en forma y fecha.',
    'Aprender a leer, interpretar y resolver problemas planteados a partir de situaciones de la vida cotidiana, utilizando las herramientas matemáticas que se aprenden a lo largo del curso.'
  ];
  function planDef(p) {
    const l = PLAN.slice();
    if (p < 3) l.push(`La materia es continua: en la ${p + 1}.ª evaluación se seguirán trabajando las competencias y criterios de la ${p}.ª, junto con los nuevos. Si alcanza un grado adecuado en ellos, la ${p}.ª evaluación quedará recuperada.`);
    return l.join('\n');
  }
  const FRASES = [
    ['Saberes previos', 'Presenta un escaso dominio de los saberes básicos del curso anterior.'],
    ['Actitud pasiva', 'Tiene que reflexionar sobre su proceso de aprendizaje: su actitud pasiva le impide progresar adecuadamente.'],
    ['Autonomía', 'Debe mejorar su proceso de aprendizaje y su autonomía personal.'],
    ['Esfuerzo', 'Debe mejorar las actitudes de trabajo en el aula y en casa: esfuerzo, perseverancia, flexibilidad y aceptación crítica razonada.'],
    ['Curiosidad', 'Tiene que desarrollar actitudes de curiosidad e indagación, planteándose preguntas y buscando respuestas adecuadas, tanto en el estudio de los conceptos como en la resolución de problemas.'],
    ['Tareas', 'No entrega las tareas en forma y fecha.']
  ];

  /* ---------- datos ---------- */
  function D(st, g) {
    if (!g.recInf || typeof g.recInf !== 'object') g.recInf = {};
    const d = g.recInf;
    ['plan', 'fecha', 'st'].forEach(k => { if (!d[k] || typeof d[k] !== 'object') d[k] = {}; });
    if (!st.riDesc || typeof st.riDesc !== 'object') st.riDesc = {};
    return d;
  }
  const hoyISO = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const fCorta = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : ''; };
  const fLarga = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3], 12).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; };
  function anioAc() {
    const a = (window.CURSO_INFO && window.CURSO_INFO.anio) || '', m = /(\d{4})\D+(\d{2,4})/.exec(a);
    if (m) return m[1] + '-' + (m[2].length === 2 ? m[1].slice(0, 2) + m[2] : m[2]);
    const d = new Date(), y = d.getMonth() >= 7 ? d.getFullYear() : d.getFullYear() - 1;
    return y + '-' + (y + 1);
  }
  const docente = () => { try { return (window.DOC_INFO && window.DOC_INFO()) || {}; } catch (e) { return {}; } };
  const img = k => { try { return (window.DOC_IMG && window.DOC_IMG(k)) || ''; } catch (e) { return ''; } };
  const stD = (d, sid, p) => ((d.st[sid] || {})[p]) || {};

  function datos(ctx, r) {
    const d = D(ctx.st, ctx.g), p = ctx.period, s = stD(d, r.sid, p);
    const grp = list => { const m = new Map(); list.forEach(c => { const ce = ceOf(c.code); if (!m.has(ce)) m.set(ce, []); m.get(ce).push(c); });
      return [...m].map(([ce, cs]) => ({ ce, cs, desc: ctx.st.riDesc[ce] || '' })); };
    return {
      anio: anioAc(), p, materia: d.materia || ctx.g.subject || '', docente: docente().nombre || '', grupo: d.grupo || ctx.g.name || '', tutor: d.tutor || '',
      alumno: r.name, final: r.final || '', minTxt: r.minTxt || '', ev: grp(r.crits), ns: grp(r.crits.filter(c => c.low)),
      brecha: s.brecha || '', neae: s.neae || '', obs: s.obs || '', plan: d.plan[p] != null ? d.plan[p] : planDef(p),
      fecha: d.fecha[p] || hoyISO(), localidad: d.localidad || ''
    };
  }
  function lista(ctx) {
    const sel = ctx.st.ui.riSid || 'sus';
    if (sel !== 'sus') { const r = ctx.rows.find(x => x.sid === sel); if (r) return [r]; }
    return ctx.rows.filter(r => r.fail);
  }

  /* ---------- HTML (pantalla y archivo) ---------- */
  const RI_CSS = `.ri .ri-tit{text-align:center;font-weight:700;color:#1F3864;margin:4px 0 10px;line-height:1.45;font-size:14px}
.ri table.ritab{border-collapse:collapse;width:100%;margin:8px 0}
.ri .ritab th,.ri .ritab td{border:1px solid #1B2433;padding:4px 7px;font-size:12px;vertical-align:top;text-align:left;background:#fff;color:#1B2433}
.ri .ritab th{background:#DCE3EF;font-weight:700}
.ri .ri-k th{width:36%}
.ri .ritab td.ce{white-space:nowrap;font-weight:700}
.ri .nota{color:#B3261E;font-weight:700;white-space:nowrap}
.ri .pre{white-space:pre-wrap}
.ri h3{font-size:13px;margin:14px 0 4px;color:#1F3864}
.ri ul{margin:4px 0 6px;padding-left:22px}
.ri .ri-logo{float:right;max-height:64px;max-width:200px;margin:0 0 6px 12px}
.ri .ri-firma img{max-height:60px;max-width:200px;display:block}
.ri textarea,.ri input[type=text]{width:100%;box-sizing:border-box;font:inherit}
.ri .ri-fr{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}`;

  function bloque(ctx, r, file) {
    const x = datos(ctx, r), sid = r.sid, logo = img('logo'), firma = img('firma');
    const inp = (k, v, ph) => file ? esc(v) : `<input type="text" data-chg="riSt" data-k="${k}" data-s="${esc(sid)}" value="${esc(v)}" placeholder="${esc(ph)}">`;
    const ceTab = (h1, h2, h3, list, conNota) => `<table class="ritab"><thead><tr><th style="width:18%">${h1}</th><th>${h2}</th><th style="width:32%">${h3}</th></tr></thead><tbody>${list.length ? list.map(e => `<tr><td class="ce">CE ${esc(e.ce)}</td><td>${
      conNota ? e.cs.map(c => `<div><b>${esc(c.code)}</b> · ${esc(c.desc)} <span class="nota">(${esc(c.nota)})</span></div>`).join('') : e.cs.map(c => esc(c.code)).join(' · ')
    }</td><td>${e.desc ? esc(e.desc) : (file ? '' : '<span class="muted">Escríbelos en la pestaña Criterios</span>')}</td></tr>`).join('') : '<tr><td colspan="3"><span class="muted">Ninguno.</span></td></tr>'}</tbody></table>`;
    let h = `<section class="rep ri">${logo ? `<img class="ri-logo" src="${logo}" alt="Logo del centro">` : ''}
<div class="ri-tit">CURSO ACADÉMICO ${esc(x.anio)}<br>INFORME DE ALUMNADO SUSPENSO POR MATERIA<br>Y PLAN DE RECUPERACIÓN DE LA ${x.p}.ª EVALUACIÓN</div><div style="clear:both"></div>
<table class="ritab ri-k"><tbody>
<tr><th>MATERIA</th><td data-ri="materia">${esc(x.materia)}</td></tr>
<tr><th>DOCENTE</th><td>${esc(x.docente) || (file ? '' : '<span class="muted">Escribe tu nombre en Perfil</span>')}</td></tr>
<tr><th>CURSO / GRUPO</th><td data-ri="grupo">${esc(x.grupo)}</td></tr>
<tr><th>TUTOR/A</th><td data-ri="tutor">${esc(x.tutor)}</td></tr>
<tr><th>NOMBRE Y APELLIDOS DEL ALUMNO/A</th><td><b>${esc(x.alumno)}</b></td></tr>
<tr><th>CALIFICACIÓN DE LA ${x.p}.ª EVALUACIÓN</th><td>${esc(x.final) || '—'}${x.minTxt ? `<div style="font-size:11px">${esc(x.minTxt)}</div>` : ''}</td></tr>
</tbody></table>`;
    h += ceTab('COMPETENCIAS ESPECÍFICAS EVALUADAS', 'CRITERIOS DE EVALUACIÓN EVALUADOS', 'DESCRIPTORES OPERATIVOS DE LAS COMPETENCIAS CLAVE EVALUADOS', x.ev, false);
    h += ceTab('COMPETENCIAS ESPECÍFICAS NO SUPERADAS', 'CRITERIOS DE EVALUACIÓN NO SUPERADOS', 'DESCRIPTORES OPERATIVOS DE LAS COMPETENCIAS CLAVE NO SUPERADOS', x.ns, true);
    h += `<table class="ritab ri-k"><tbody>
<tr><th>DIFICULTADES RELEVANTES (BRECHA SOCIAL O DIGITAL)</th><td>${inp('brecha', x.brecha, 'Si no hay, déjalo en blanco')}</td></tr>
<tr><th>DIFICULTADES RELEVANTES EN LAS ADAPTACIONES DEL ALUMNADO CON NEAE</th><td>${inp('neae', x.neae, 'Si no hay, déjalo en blanco')}</td></tr>
<tr><th>FECHA</th><td data-ri="fecha">${fCorta(x.fecha)}</td></tr>
<tr><th>FIRMA</th><td class="ri-firma">${firma ? `<img src="${firma}" alt="Firma">` : ''}</td></tr>
</tbody></table>`;
    h += '<h3>OBSERVACIONES</h3>';
    if (file) { const o = lines(x.obs); h += o.length ? `<ul>${o.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''; }
    else h += `<textarea data-chg="riSt" data-k="obs" data-s="${esc(sid)}" rows="${Math.max(3, lines(x.obs).length + 1)}" placeholder="Una observación por línea (cada línea sale como un punto)…">${esc(x.obs)}</textarea>
<div class="ri-fr noprint"><span class="muted" style="font-size:12px">Añadir frase:</span>${FRASES.map((f, i) => `<button class="b sec sm" data-act="riFrase" data-s="${esc(sid)}" data-i="${i}" title="${esc(f[1])}">${esc(f[0])}</button>`).join('')}</div>`;
    h += `<h3>PLAN DE RECUPERACIÓN</h3><p style="margin:4px 0">Para adquirir las competencias no superadas, el alumno/a debe:</p><ul data-ri="plan">${lines(x.plan).map(l => `<li>${esc(l)}</li>`).join('')}</ul>`;
    h += `<p style="margin-top:14px" data-ri="lugar">En ${esc(x.localidad || '__________')}, a ${esc(fLarga(x.fecha))}.</p><p>Fdo.: ${esc(x.docente)}</p></section>`;
    return h;
  }

  function view(ctx) {
    const d = D(ctx.st, ctx.g), p = ctx.period, u = ctx.st.ui, sus = ctx.rows.filter(r => r.fail);
    const sel = u.riSid && u.riSid !== 'sus' && ctx.rows.some(r => r.sid === u.riSid) ? u.riSid : 'sus';
    const list = lista(ctx);
    let h = `<style>${RI_CSS}</style><div class="noprint"><h2>Informe de suspenso y plan de recuperación</h2><p class="hint">Para el alumnado que suspende la evaluación: competencias y criterios evaluados y no superados (con su nota), observaciones y plan de recuperación. Los <b>descriptores operativos</b> se escriben una sola vez en la pestaña <b>Criterios</b>.</p></div>`;
    h += ctx.bar(`<label class="f">Alumno/a<select data-chg="riSid"><option value="sus">Alumnado suspenso (${sus.length})</option>${ctx.rows.map(r => `<option value="${esc(r.sid)}" ${r.sid === sel ? 'selected' : ''}>${esc(r.name)}${r.fail ? ' · suspenso' : ''}</option>`).join('')}</select></label>
   <div style="flex:1"></div><button class="b" data-act="riOdt">Descargar editable (.odt)</button><button class="b sec" data-act="riHtml">Descargar para imprimir o PDF (.html)</button>`);
    h += `<div class="card noprint"><div class="row" style="flex-wrap:wrap">
   <label class="f" style="flex:1;min-width:220px">Materia<input type="text" data-chg="riG" data-k="materia" value="${esc(d.materia || '')}" placeholder="${esc(ctx.g.subject || '')}"></label>
   <label class="f" style="min-width:160px">Curso / grupo<input type="text" data-chg="riG" data-k="grupo" value="${esc(d.grupo || '')}" placeholder="${esc(ctx.g.name || '')}"></label>
   <label class="f" style="min-width:200px">Tutor/a<input type="text" data-chg="riG" data-k="tutor" value="${esc(d.tutor || '')}"></label>
   <label class="f" style="min-width:160px">Localidad (para la firma)<input type="text" data-chg="riG" data-k="localidad" value="${esc(d.localidad || '')}"></label>
   <label class="f">Fecha del informe<input type="date" data-chg="riFecha" value="${esc(d.fecha[p] || hoyISO())}"></label></div>
   <label class="f" style="margin-top:8px">Plan de recuperación de la ${p}.ª evaluación (común a todo el grupo; una línea por punto)<textarea data-chg="riPlan" rows="8">${esc(d.plan[p] != null ? d.plan[p] : planDef(p))}</textarea></label>
   <div class="row" style="margin-top:6px"><button class="b sec sm" data-act="riPlanReset">Volver al texto modelo</button></div></div>`;
    const faltan = [...new Set(list.flatMap(r => r.crits.map(c => ceOf(c.code))))].filter(ce => !ctx.st.riDesc[ce]);
    if (list.length && faltan.length) h += `<p class="hint noprint" style="color:#8A5A00">Faltan los descriptores operativos de ${faltan.map(c => 'CE ' + esc(c)).join(', ')}: escríbelos en la pestaña Criterios.</p>`;
    if (!list.length) return h + `<div class="card empty">${sel === 'sus' ? `Nadie ha suspendido la ${p}.ª evaluación.` : 'Sin alumnado.'}</div>`;
    return h + list.map(r => bloque(ctx, r, false)).join('');
  }

  function htmlFile(ctx) {
    const list = lista(ctx);
    return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><title>Informes de suspenso y plan de recuperación · ${esc(ctx.g.name)} · ${ctx.period}.ª evaluación</title>
<style>body{font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#1B2433;margin:20px}.muted{color:#5B6678}section.rep{page-break-after:always;margin-bottom:30px}section.rep:last-child{page-break-after:auto}${RI_CSS}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:14mm}</style></head><body>${list.map(r => bloque(ctx, r, true)).join('')}</body></html>`;
  }

  /* ---------- ODT (zip sin comprimir) ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files, type) {
    const enc = new TextEncoder(), parts = [], cen = []; let off = 0;
    for (const f of files) {
      const nm = enc.encode(f.name), d = f.data, crc = crc32(d);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(12, 0x21, true);
      h.setUint32(14, crc, true); h.setUint32(18, d.length, true); h.setUint32(22, d.length, true); h.setUint16(26, nm.length, true);
      parts.push(new Uint8Array(h.buffer), nm, d);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(14, 0x21, true);
      c.setUint32(16, crc, true); c.setUint32(20, d.length, true); c.setUint32(24, d.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
      cen.push(new Uint8Array(c.buffer), nm);
      off += 30 + nm.length + d.length;
    }
    const size = cen.reduce((n, a) => n + a.length, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type });
  }
  async function imgODT(src, name, maxW, maxH) {
    const m = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(src || ''); if (!m) return null;
    let mime = 'image/' + m[1], b64 = m[2];
    const im = new Image(); im.src = src; try { await im.decode(); } catch (e) { return null; }
    if (m[1] === 'webp') {   // LibreOffice antiguo no abre webp: se pasa a png
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; cv.getContext('2d').drawImage(im, 0, 0);
      b64 = cv.toDataURL('image/png').split(',')[1]; mime = 'image/png';
    }
    const bin = atob(b64), data = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
    const r = Math.min(maxW / im.naturalWidth, maxH / im.naturalHeight);
    const path = 'Pictures/' + name + (mime === 'image/png' ? '.png' : '.jpg');
    return { path, mime, data, w: (im.naturalWidth * r).toFixed(2), h: (im.naturalHeight * r).toFixed(2) };
  }
  const frame = (im, nm) => `<draw:frame draw:style-name="fr1" draw:name="${nm}" text:anchor-type="as-char" svg:width="${im.w}cm" svg:height="${im.h}cm" draw:z-index="0"><draw:image xlink:href="${im.path}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/></draw:frame>`;

  async function odt(ctx) {
    const list = lista(ctx);
    const logo = await imgODT(img('logo'), 'logo', 5, 1.7), firma = await imgODT(img('firma'), 'firma', 5, 1.6);
    const P = (st, t) => `<text:p text:style-name="${st}">${t}</text:p>`;
    const paras = (st, s) => String(s || '').split(/\r?\n/).map(l => P(st, xe(l))).join('') || P(st, '');
    const cell = (inner, st) => `<table:table-cell table:style-name="${st || 'Cell'}" office:value-type="string">${inner}</table:table-cell>`;
    const tKey = rows => `<table:table table:name="T${Math.random().toString(36).slice(2, 8)}" table:style-name="Tab"><table:table-column table:style-name="ColK"/><table:table-column table:style-name="ColV"/>${rows.map(([k, v]) => `<table:table-row>${cell(P('B', xe(k)), 'CellH')}${cell(v)}</table:table-row>`).join('')}</table:table>`;
    const tCE = (h1, h2, h3, grp, conNota) => `<table:table table:name="T${Math.random().toString(36).slice(2, 8)}" table:style-name="Tab"><table:table-column table:style-name="Col1"/><table:table-column table:style-name="Col2"/><table:table-column table:style-name="Col3"/>
<table:table-row>${cell(P('B', xe(h1)), 'CellH')}${cell(P('B', xe(h2)), 'CellH')}${cell(P('B', xe(h3)), 'CellH')}</table:table-row>${grp.length ? grp.map(e => `<table:table-row>${cell(P('B', 'CE ' + xe(e.ce)))}${cell(conNota
      ? e.cs.map(c => P('N', `<text:span text:style-name="Bs">${xe(c.code)}</text:span> · ${xe(c.desc)} <text:span text:style-name="Rs">(${xe(c.nota)})</text:span>`)).join('')
      : P('N', e.cs.map(c => xe(c.code)).join(' · ')))}${cell(P('N', xe(e.desc)))}</table:table-row>`).join('')
      : `<table:table-row>${cell(P('N', 'Ninguno.'))}${cell(P('N', ''))}${cell(P('N', ''))}</table:table-row>`}</table:table>`;
    let body = '';
    list.forEach((r, i) => {
      const x = datos(ctx, r), br = i > 0 ? 'B' : '';
      body += logo ? P('Der' + br, frame(logo, 'logo' + i)) + P('Tit', 'CURSO ACADÉMICO ' + xe(x.anio)) : P('Tit' + br, 'CURSO ACADÉMICO ' + xe(x.anio));
      body += P('Tit', 'INFORME DE ALUMNADO SUSPENSO POR MATERIA') + P('Tit', `Y PLAN DE RECUPERACIÓN DE LA ${x.p}.ª EVALUACIÓN`);
      body += tKey([['MATERIA', P('N', xe(x.materia))], ['DOCENTE', P('N', xe(x.docente))], ['CURSO / GRUPO', P('N', xe(x.grupo))], ['TUTOR/A', P('N', xe(x.tutor))],
        ['NOMBRE Y APELLIDOS DEL ALUMNO/A', P('B', xe(x.alumno))], [`CALIFICACIÓN DE LA ${x.p}.ª EVALUACIÓN`, P('N', xe(x.final || '—')) + (x.minTxt ? P('N', xe(x.minTxt)) : '')]]);
      body += tCE('COMPETENCIAS ESPECÍFICAS EVALUADAS', 'CRITERIOS DE EVALUACIÓN EVALUADOS', 'DESCRIPTORES OPERATIVOS DE LAS COMPETENCIAS CLAVE EVALUADOS', x.ev, false);
      body += tCE('COMPETENCIAS ESPECÍFICAS NO SUPERADAS', 'CRITERIOS DE EVALUACIÓN NO SUPERADOS', 'DESCRIPTORES OPERATIVOS DE LAS COMPETENCIAS CLAVE NO SUPERADOS', x.ns, true);
      body += tKey([['DIFICULTADES RELEVANTES (BRECHA SOCIAL O DIGITAL)', paras('N', x.brecha)], ['DIFICULTADES RELEVANTES EN LAS ADAPTACIONES DEL ALUMNADO CON NEAE', paras('N', x.neae)],
        ['FECHA', P('N', fCorta(x.fecha))], ['FIRMA', P('N', firma ? frame(firma, 'firma' + i) : '')]]);
      body += P('H', 'OBSERVACIONES') + (lines(x.obs).map(l => P('Li', '• ' + xe(l))).join('') || P('N', ''));
      body += P('H', 'PLAN DE RECUPERACIÓN') + P('N', 'Para adquirir las competencias no superadas, el alumno/a debe:') + lines(x.plan).map(l => P('Li', '- ' + xe(l))).join('');
      body += P('Sp', `En ${xe(x.localidad || '__________')}, a ${xe(fLarga(x.fecha))}.`) + P('N', 'Fdo.: ' + xe(x.docente));
    });
    if (!list.length) body = P('N', 'Sin alumnado.');
    const NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.3"';
    const ps = (n, pp, tp) => `<style:style style:name="${n}" style:family="paragraph"><style:paragraph-properties ${pp || ''}/><style:text-properties ${tp || ''}/></style:style>`;
    const content = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content ${NS}><office:automatic-styles>
<style:style style:name="Tab" style:family="table"><style:table-properties style:width="18cm" table:align="margins" fo:margin-top="0.12cm" fo:margin-bottom="0.12cm"/></style:style>
<style:style style:name="ColK" style:family="table-column"><style:table-column-properties style:column-width="6.5cm"/></style:style>
<style:style style:name="ColV" style:family="table-column"><style:table-column-properties style:column-width="11.5cm"/></style:style>
<style:style style:name="Col1" style:family="table-column"><style:table-column-properties style:column-width="3.6cm"/></style:style>
<style:style style:name="Col2" style:family="table-column"><style:table-column-properties style:column-width="8.6cm"/></style:style>
<style:style style:name="Col3" style:family="table-column"><style:table-column-properties style:column-width="5.8cm"/></style:style>
<style:style style:name="Cell" style:family="table-cell"><style:table-cell-properties fo:padding="0.08cm" fo:border="0.5pt solid #000000"/></style:style>
<style:style style:name="CellH" style:family="table-cell"><style:table-cell-properties fo:padding="0.08cm" fo:border="0.5pt solid #000000" fo:background-color="#dce3ef"/></style:style>
${ps('Tit', 'fo:text-align="center"', 'fo:font-weight="bold" fo:font-size="11pt" fo:color="#1f3864"')}
${ps('TitB', 'fo:text-align="center" fo:break-before="page"', 'fo:font-weight="bold" fo:font-size="11pt" fo:color="#1f3864"')}
${ps('Der', 'fo:text-align="end"', '')}
${ps('DerB', 'fo:text-align="end" fo:break-before="page"', '')}
${ps('B', '', 'fo:font-weight="bold" fo:font-size="9pt"')}
${ps('N', '', 'fo:font-size="9pt"')}
${ps('Li', 'fo:margin-left="0.4cm" fo:text-indent="-0.3cm"', 'fo:font-size="10pt"')}
${ps('H', 'fo:margin-top="0.3cm" fo:margin-bottom="0.1cm"', 'fo:font-weight="bold" fo:font-size="11pt" fo:color="#1f3864"')}
${ps('Sp', 'fo:margin-top="0.4cm"', '')}
<style:style style:name="Bs" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style>
<style:style style:name="Rs" style:family="text"><style:text-properties fo:font-weight="bold" fo:color="#b3261e"/></style:style>
<style:style style:name="fr1" style:family="graphic"><style:graphic-properties style:wrap="none" style:vertical-pos="top" style:vertical-rel="baseline" fo:border="none"/></style:style>
</office:automatic-styles><office:body><office:text>${body}</office:text></office:body></office:document-content>`;
    const styles = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles ${NS}><office:styles><style:default-style style:family="paragraph"><style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0.06cm"/><style:text-properties fo:font-family="Arial" fo:font-size="10pt" fo:language="es" fo:country="ES"/></style:default-style></office:styles>
<office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" style:print-orientation="portrait" fo:margin-top="1.5cm" fo:margin-bottom="1.5cm" fo:margin-left="1.5cm" fo:margin-right="1.5cm"/></style:page-layout></office:automatic-styles>
<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"/></office:master-styles></office:document-styles>`;
    const pics = [logo, firma].filter(Boolean);
    const manifest = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3">
<manifest:file-entry manifest:full-path="/" manifest:version="1.3" manifest:media-type="application/vnd.oasis.opendocument.text"/>
<manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/>
<manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/>
${pics.map(p => `<manifest:file-entry manifest:full-path="${p.path}" manifest:media-type="${p.mime}"/>`).join('\n')}
</manifest:manifest>`;
    const enc = new TextEncoder(), MT = 'application/vnd.oasis.opendocument.text';
    return zip([{ name: 'mimetype', data: enc.encode(MT) }, { name: 'META-INF/manifest.xml', data: enc.encode(manifest) },
      { name: 'content.xml', data: enc.encode(content) }, { name: 'styles.xml', data: enc.encode(styles) },
      ...pics.map(p => ({ name: p.path, data: p.data }))], MT);
  }

  /* ---------- eventos ---------- */
  // Devuelve 0 si no es suyo, 1 si hay que guardar y 2 si además hay que volver a pintar.
  function onChange(st, g, t, p) {
    const k = t.dataset.chg; if (!k || k.slice(0, 2) !== 'ri') return 0;
    const d = D(st, g), v = t.value;
    const put = (sel, html) => document.querySelectorAll(sel).forEach(e => { e.innerHTML = html; });
    switch (k) {
      case 'riSid': st.ui.riSid = v; return 2;
      case 'riG': {
        const f = t.dataset.k; if (!['materia', 'grupo', 'tutor', 'localidad'].includes(f)) return 0;
        if (v.trim()) d[f] = v.trim(); else delete d[f];
        if (f === 'localidad') put('[data-ri="lugar"]', `En ${esc(d.localidad || '__________')}, a ${esc(fLarga(d.fecha[p] || hoyISO()))}.`);
        else put(`[data-ri="${f}"]`, esc(d[f] || (f === 'materia' ? g.subject : f === 'grupo' ? g.name : '') || ''));
        return 1;
      }
      case 'riFecha': if (/^\d{4}-\d{2}-\d{2}$/.test(v)) d.fecha[p] = v; else delete d.fecha[p]; return 2;
      case 'riPlan': d.plan[p] = v; put('[data-ri="plan"]', lines(v).map(l => `<li>${esc(l)}</li>`).join('')); return 1;
      case 'riSt': {
        const f = t.dataset.k, sid = t.dataset.s; if (!['obs', 'brecha', 'neae'].includes(f) || !sid) return 0;
        const s = (d.st[sid] = d.st[sid] || {}), e = (s[p] = s[p] || {});
        if (v.trim()) e[f] = v; else delete e[f];
        if (!Object.keys(e).length) delete s[p];
        if (!Object.keys(s).length) delete d.st[sid];
        return 1;
      }
      case 'riDesc': { const ce = t.dataset.ce; if (!ce) return 0; if (v.trim()) st.riDesc[ce] = v.trim(); else delete st.riDesc[ce]; return 1; }
    }
    return 0;
  }
  async function onAct(a, t, ctx, api) {
    const d = D(ctx.st, ctx.g), p = ctx.period, nm = String(ctx.g.name || 'grupo').replace(/[^\wÀ-ÿ]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'grupo';
    switch (a) {
      case 'riFrase': {
        const sid = t.dataset.s, f = FRASES[Number(t.dataset.i)]; if (!sid || !f) return;
        const ta = document.querySelector(`textarea[data-chg="riSt"][data-k="obs"][data-s="${CSS.escape ? CSS.escape(sid) : sid}"]`);
        const cur = ta ? ta.value : (stD(d, sid, p).obs || '');
        if (lines(cur).includes(f[1])) return;
        const nv = (cur.trim() ? cur.replace(/\s+$/, '') + '\n' : '') + f[1];
        if (ta) { ta.value = nv; ta.rows = Math.max(3, lines(nv).length + 1); }
        const s = (d.st[sid] = d.st[sid] || {}); s[p] = Object.assign(s[p] || {}, { obs: nv });
        api.save(); return;
      }
      case 'riPlanReset': delete d.plan[p]; api.save(); api.render(); return;
      case 'riHtml': await api.download(`informes_suspenso_${nm}_${p}evaluacion.html`, htmlFile(ctx), 'text/html;charset=utf-8'); return;
      case 'riOdt': {
        if (!lista(ctx).length) { await api.tell('No hay alumnado para el informe.'); return; }
        await api.download(`informes_suspenso_${nm}_${p}evaluacion.odt`, await odt(ctx), 'application/vnd.oasis.opendocument.text'); return;
      }
    }
  }
  function descEditor(st, g) {
    D(st, g);
    const ces = [...new Set(g.criteria.map(c => ceOf(c.code)))].sort((a, b) => (Number(a) - Number(b)) || String(a).localeCompare(String(b)));
    if (!ces.length) return '';
    return `<h3 style="margin-top:18px">Descriptores operativos de cada competencia específica</h3><p class="hint">Se usan en el informe de suspenso y plan de recuperación (pestaña Informes). Cópialos de tu programación una sola vez, por ejemplo: CCL1, STEM2, CD3, CPSAA4.</p>
<div class="scroll" style="max-height:none"><table style="width:100%"><thead><tr><th>Competencia</th><th class="l">Criterios</th><th class="l">Descriptores operativos</th></tr></thead><tbody>${ces.map(ce => `<tr><td><b>CE ${esc(ce)}</b></td><td class="l">${g.criteria.filter(c => ceOf(c.code) === ce).map(c => esc(c.code)).join(' · ')}</td><td class="l"><input type="text" style="width:100%;min-width:260px" data-chg="riDesc" data-ce="${esc(ce)}" value="${esc(st.riDesc[ce] || '')}" placeholder="CCL1, STEM1, CD2…"></td></tr>`).join('')}</tbody></table></div>`;
  }
  function tipoSel(v) {
    return `<div class="card noprint" style="padding:10px 16px"><label class="f" style="flex-direction:row;align-items:center;gap:8px">Tipo de informe<select data-chg="repTipo"><option value="fam" ${v !== 'rec' ? 'selected' : ''}>Para familias</option><option value="rec" ${v === 'rec' ? 'selected' : ''}>Suspenso y plan de recuperación</option></select></label></div>`;
  }

  window.RECUP = { view, htmlFile, odt, onChange, onAct, descEditor, tipoSel, planDef };
})();
