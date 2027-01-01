/* ============================================================
   Informe de alumnado suspenso y plan de recuperación (común a los tres cursos).
   Copia la estética del modelo del centro: Arial, títulos en negrita subrayados, una tabla con bordes
   negros (texto de 9 pt), cabecera con el logo del centro y el de la Consejería, y la dirección del
   centro al pie.
   Cada curso le pasa un «ctx» con su alumnado ya calculado:
     { st: state, g: grupo, period, bar: evalBar,
       rows: [{ sid, name, final, fail, crits: [{ code, desc, nota, low }] }] }
   Guarda en el grupo g.recInf = { materia, grupo, tutor, localidad, cierre:{p}, fecha:{p}, st:{sid:{p:{obs,brecha,neae}}} }
   y en el curso state.riDesc = { 'CE': 'descriptores operativos' }.
   Salidas: vista en la app, .pdf y .odt editable (Word / LibreOffice).
   ============================================================ */
(function () {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const xe = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  const lines = s => String(s || '').split(/\r?\n/).map(x => x.replace(/^\s*[-•>·*]\s*/, '').trim()).filter(Boolean);
  const ceOf = code => String(code).split('.')[0].trim();
  const ceLab = ce => 'CE' + (/^\d$/.test(ce) ? '0' + ce : ce);          // CE02, como en el modelo
  const crLab = code => 'CEVA' + code;                                   // CEVA2.1
  const GOB = '../img/cabecera-gobcan.jpg';                              // Gobierno de Canarias · Consejería de Educación
  const GOB_W = 9, GOB_H = 1.916;                                        // cm, como en el modelo

  // Plan de recuperación por defecto: evaluación continua y cómo se recupera (se puede cambiar en la pantalla del informe).
  function cierreDef(p) {
    if (p >= 3) return '';
    return [`La materia es de evaluación continua, por lo que durante la ${p + 1}.ª evaluación se seguirán trabajando los criterios de evaluación y las competencias específicas de la ${p}.ª evaluación, junto con los nuevos contenidos. Si el alumno/a alcanza un nivel de logro suficiente en ellos, la ${p}.ª evaluación quedará recuperada.`,
      'Como plan de recuperación, el alumno/a dispondrá en la plataforma Classroom/EVAGD de resúmenes y ejercicios que deberá entregar en mano al profesor durante el trimestre siguiente. Posteriormente realizará una prueba escrita para comprobar que ha alcanzado el nivel de logro requerido.'].join('\n');
  }
  // Frases rápidas para «Observaciones»: [botón, texto, grupo]. Grupo 'a' = para el alumno/a; 'f' = orientaciones para la familia.
  const FRASES = [
    ['Saberes previos', 'Presenta un escaso dominio de los saberes básicos del curso anterior.', 'a'],
    ['Actitud pasiva', 'Tiene que reflexionar sobre su proceso de aprendizaje: su actitud pasiva le impide progresar adecuadamente.', 'a'],
    ['Autonomía', 'Debe mejorar su proceso de aprendizaje y su autonomía personal.', 'a'],
    ['Esfuerzo', 'Debe mantener una actitud de trabajo constante, tanto en el aula como en casa, con esfuerzo, perseverancia, flexibilidad y aceptación crítica razonada.', 'a'],
    ['Atención', 'Debe mejorar la atención y la concentración durante las sesiones de clase, evitando distracciones que interfieran en su aprendizaje.', 'a'],
    ['Estudio', 'Debe dedicar más tiempo al estudio y a la preparación de las pruebas, repasando los contenidos de manera progresiva.', 'a'],
    ['Práctica', 'Debe afianzar los saberes básicos mediante la realización de ejercicios y problemas de aplicación práctica.', 'a'],
    ['Resolución de problemas', 'Debe seguir los pasos trabajados en clase para resolver problemas: comprender el enunciado, identificar los datos, plantear, resolver, comprobar el resultado y justificar cada paso.', 'a'],
    ['Pruebas', 'Debe leer detenidamente los enunciados, gestionar adecuadamente el tiempo durante las pruebas y procurar responder a todas las cuestiones planteadas.', 'a'],
    ['Respuestas', 'Debe mejorar la construcción de sus respuestas: ordenadas, razonadas y con el vocabulario científico y matemático adecuado, revisando antes de entregar la presentación, la ortografía y los cálculos.', 'a'],
    ['Curiosidad', 'Tiene que desarrollar actitudes de curiosidad e indagación, planteándose preguntas y buscando respuestas adecuadas, tanto en el estudio de los conceptos como en la resolución de problemas.', 'a'],
    ['Tareas', 'No entrega las tareas en forma y fecha.', 'a'],
    ['Comportamiento infantil', 'Debe mejorar su comportamiento en el aula: muestra actitudes infantiles, impropias de su edad, que dificultan su aprendizaje y el del resto del grupo.', 'a'],
    ['Rutina de estudio', 'Se recomienda a la familia favorecer una rutina diaria de estudio en un espacio adecuado y libre de distracciones.', 'f'],
    ['Seguimiento', 'Se recomienda a la familia realizar un seguimiento periódico del trabajo personal y de la preparación de las pruebas, fomentando su autonomía y responsabilidad.', 'f'],
    ['Hábitos', 'Se recomienda a la familia reforzar los hábitos de concentración, organización y aprovechamiento del tiempo de estudio.', 'f'],
    ['Lectura', 'Se recomienda a la familia promover la lectura habitual y el diálogo sobre lo leído, que ayudan a comprender e interpretar los enunciados de los problemas.', 'f']
  ];

  /* ---------- datos ---------- */
  function D(st, g) {
    if (!g.recInf || typeof g.recInf !== 'object') g.recInf = {};
    const d = g.recInf;
    ['cierre', 'fecha', 'st'].forEach(k => { if (!d[k] || typeof d[k] !== 'object') d[k] = {}; });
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
  // Localidad por defecto: la de la dirección del centro (línea con el código postal).
  // Descriptores operativos del currículo (descriptores.js): los de cada criterio, juntos y en el orden oficial.
  const DORD = ['CCL', 'CP', 'STEM', 'CD', 'CPSAA', 'CC', 'CE', 'CCEC'];
  function dopDe(cur, codes) {
    const m = (window.DESCRIPTORES || {})[cur] || {}, set = new Set();
    codes.forEach(c => String(m[c] || '').split(',').map(x => x.trim()).filter(Boolean).forEach(x => set.add(x)));
    const k = x => { const p = /^([A-Z]+)(\d+)(?:\.(\d+))?/.exec(x) || []; return [DORD.indexOf(p[1]), +p[2] || 0, +p[3] || 0]; };
    return [...set].sort((a, b) => { const p = k(a), q = k(b); return p[0] - q[0] || p[1] - q[1] || p[2] - q[2]; }).join(', ');
  }
  const locDef = dir => { const m = /\b\d{5}\.?\s*([^\n.,]+)/.exec(dir || ''); return m ? m[1].trim() : ''; };

  function datos(ctx, r) {
    const d = D(ctx.st, ctx.g), p = ctx.period, s = stD(d, r.sid, p), doc = docente();
    const grp = list => { const m = new Map(); list.forEach(c => { const ce = ceOf(c.code); if (!m.has(ce)) m.set(ce, []); m.get(ce).push(c); });
      return [...m].map(([ce, cs]) => ({ ce, cs, desc: ctx.st.riDesc[ce] || dopDe(ctx.cur, cs.map(c => c.code)) })); };
    return {
      anio: anioAc(), p, materia: d.materia || ctx.g.subject || '', docente: doc.nombre || '', grupo: d.grupo || ctx.g.name || '', tutor: d.tutor || '',
      alumno: r.name, final: r.final || '', ev: grp(r.crits), ns: grp(r.crits.filter(c => c.low)),
      brecha: s.brecha || r.brecha || '', neae: s.neae || r.neae || '',   // por defecto, lo de la ficha del alumno/a obs: s.obs || '', cierre: d.cierre[p] != null ? d.cierre[p] : cierreDef(p),
      fecha: d.fecha[p] || hoyISO(), localidad: d.localidad || locDef(doc.direccion), dir: doc.direccion || ''
    };
  }
  function lista(ctx) {
    const sel = ctx.st.ui.riSid || 'sus';
    if (sel !== 'sus') { const r = ctx.rows.find(x => x.sid === sel); if (r) return [r]; }
    return ctx.rows.filter(r => r.fail);
  }
  const lugarTxt = x => `En ${String(x.localidad || '').replace(/^\s*en\s+/i, '') || '__________'} a ${fLarga(x.fecha)}`;   // por si se escribe «En …» en la localidad

  /* ---------- HTML (pantalla y archivo) ---------- */
  const RI_CSS = `.ri{font-family:Arial,Helvetica,sans-serif;color:#000;background:#fff;padding:14px 18px;max-width:20cm;margin:0 auto}
.ri .ri-cab{display:flex;align-items:center;gap:0;margin:0 0 44px;min-height:78px}
.ri .ri-cab .ri-logo{height:76px;max-width:110px;object-fit:contain;margin-left:10px}
.ri .ri-cab .ri-gob{height:72px;margin-left:auto;margin-right:auto}
.ri .ri-tit{text-align:center;font-weight:700;font-size:12pt;text-decoration:underline;line-height:1.2;margin:0 0 12px}
.ri table.ritab{border-collapse:collapse;width:100%;margin:0;table-layout:fixed}
.ri .ritab td{border:1px solid #000;padding:2px 7px;font-size:9pt;vertical-align:middle;text-align:left;background:#fff;color:#000;height:24px}
.ri .ritab td.k{font-weight:700}
.ri .ritab td.b{font-weight:700}
.ri .ritab td.c{text-align:center;font-size:8pt}
.ri .ritab .nota{white-space:nowrap}
.ri .ri-obsh{font-size:9pt;font-weight:700;text-decoration:underline;margin:26px 0 2px}
.ri .ri-l{font-size:12pt;margin:0;line-height:1.2}
.ri .ri-plh{text-align:center;font-size:12pt;font-weight:700;text-decoration:underline;margin:18px 0 6px}
.ri .ri-lug{font-size:12pt;margin:16px 0 0}
.ri .ri-pie{font-size:7pt;margin-top:22px;white-space:pre-line;line-height:1.25}
.ri .ri-firma{margin-top:8px}
.ri .ri-firma img{max-height:56px;max-width:190px;display:block}
.ri textarea,.ri input[type=text]{width:100%;box-sizing:border-box;font:inherit;font-size:10pt}
.ri .ri-fr{display:flex;flex-wrap:wrap;gap:4px;margin:4px 0}`;

  function bloque(ctx, r, file, gobSrc) {
    const x = datos(ctx, r), sid = r.sid, logo = img('logo'), firma = img('firma');
    const inp = (k, v, ph) => file ? esc(v) : `<input type="text" data-chg="riSt" data-k="${k}" data-s="${esc(sid)}" value="${esc(v)}" placeholder="${esc(ph)}">`;
    const kv = (k, v, bold, ri) => `<tr><td colspan="2" class="k">${k}</td><td${bold ? ' class="b"' : ''}${ri ? ` data-ri="${ri}"` : ''}>${v}</td></tr>`;
    const ceRows = (h1, h2, h3, list) => `<tr><td class="k">${h1}</td><td class="k">${h2}</td><td class="k">${h3}</td></tr>` + (list.length ? list.map(e => `<tr><td class="c">${esc(ceLab(e.ce))}</td><td class="c">${
      e.cs.map(c => esc(crLab(c.code))).join(' ; ')
    }</td><td style="font-size:8pt">${e.desc ? esc(e.desc) : (file ? '' : '<span class="muted">Escríbelos en la pestaña Criterios</span>')}</td></tr>`).join('') : '<tr><td class="c">—</td><td class="c">—</td><td></td></tr>');
    let h = `<section class="rep ri"><div class="ri-cab">${logo ? `<img class="ri-logo" src="${logo}" alt="Logo del centro">` : ''}${gobSrc ? `<img class="ri-gob" src="${gobSrc}" alt="Gobierno de Canarias · Consejería de Educación">` : ''}</div>
<div class="ri-tit">CURSO ACADÉMICO ${esc(x.anio)}<br>INFORME ALUMNADO SUSPENSO POR MATERIA<br>Y PLAN DE RECUPERACIÓN DE LA ${x.p}ª EVALUACIÓN</div>
<table class="ritab"><colgroup><col style="width:22%"><col style="width:23%"><col style="width:55%"></colgroup><tbody>`;
    h += kv('MATERIA', esc(x.materia), true, 'materia');
    h += kv('DOCENTE', esc(x.docente) || (file ? '' : '<span class="muted">Escribe tu nombre en Perfil</span>'));
    h += kv('CURSO/GRUPO', esc(x.grupo), true, 'grupo');
    h += kv('TUTOR/A', esc(x.tutor), false, 'tutor');
    h += kv('NOMBRE Y APELLIDOS ALUMNO/A', esc(x.alumno), true);
    h += kv(`CALIFICACIÓN DE LA ${x.p}ª EVALUACIÓN`, esc(x.final) || '—');
    h += ceRows('COMPETENCIAS ESPECÍFICAS EVALUADAS', 'CRITERIOS DE EVALUACIÓN EVALUADOS', 'DESCRIPTORES OPERATIVOS DE LAS COMPETENCIAS CLAVES EVALUADOS', x.ev);
    h += ceRows('COMPETENCIAS ESPECÍFICAS NO SUPERADAS', 'CRITERIOS DE EVALUACIÓN CORRESPONDIENTES', 'DESCRIPTORES OPERATIVOS DE LAS COMPETENCIAS CLAVES NO SUPERADOS.', x.ns);
    h += kv('DIFICULTADES RELEVANTES (BRECHA SOCIAL O DIGITAL)', inp('brecha', x.brecha, 'Si no hay, déjalo en blanco'));
    h += kv('DIFICULTADES RELEVANTES EN LAS ADAPTACIONES DEL ALUMNADO CON NEAE', inp('neae', x.neae, 'Si no hay, déjalo en blanco'));
    h += `<tr><td colspan="2" class="k">FECHA</td><td data-ri="fecha" style="font-size:8pt">${fCorta(x.fecha)}</td></tr>`;
    h += `<tr><td colspan="2" class="k" style="height:44px">FIRMA</td><td></td></tr></tbody></table>`;
    h += '<div class="ri-obsh">OBSERVACIONES</div>';
    if (file) h += lines(x.obs).map(l => `<p class="ri-l">&gt; ${esc(l)}</p>`).join('');
    else h += `<textarea data-chg="riSt" data-k="obs" data-s="${esc(sid)}" rows="${Math.max(3, lines(x.obs).length + 1)}" placeholder="Una observación por línea (cada línea sale con «>» delante)…">${esc(x.obs)}</textarea>
<div class="ri-fr noprint"><span class="muted" style="font-size:12px">Añadir frase para el alumno/a:</span>${FRASES.map((f, i) => f[2] === 'a' ? `<button class="b sec sm" data-act="riFrase" data-s="${esc(sid)}" data-i="${i}" title="${esc(f[1])}">${esc(f[0])}</button>` : '').join('')}</div>
<div class="ri-fr noprint"><span class="muted" style="font-size:12px">Orientaciones para la familia:</span>${FRASES.map((f, i) => f[2] === 'f' ? `<button class="b sec sm" data-act="riFrase" data-s="${esc(sid)}" data-i="${i}" title="${esc(f[1])}">${esc(f[0])}</button>` : '').join('')}</div>`;
    h += `<div class="ri-plh">PLAN DE RECUPERACIÓN</div><div data-ri="cierre">${lines(x.cierre).map(l => `<p class="ri-l" style="margin-top:10px">${esc(l)}</p>`).join('')}</div>`;
    h += `<p class="ri-lug" data-ri="lugar">${esc(lugarTxt(x))}</p>${firma ? `<div class="ri-firma"><img src="${firma}" alt="Firma"></div>` : ''}<p class="ri-l" style="margin-top:6px">Fdo.: ${esc(x.docente)}.</p>`;
    if (x.dir) h += `<div class="ri-pie">${esc(x.dir)}</div>`;
    return h + '</section>';
  }

  function view(ctx) {
    const d = D(ctx.st, ctx.g), p = ctx.period, u = ctx.st.ui, sus = ctx.rows.filter(r => r.fail), doc = docente();
    const sel = u.riSid && u.riSid !== 'sus' && ctx.rows.some(r => r.sid === u.riSid) ? u.riSid : 'sus';
    const list = lista(ctx);
    let h = `<style>${RI_CSS}</style><div class="noprint"><h2>Informe de suspenso y plan de recuperación</h2><p class="hint">Con el formato del modelo del centro: competencias y criterios evaluados y no superados, descriptores operativos, observaciones y plan de recuperación. Los <b>descriptores operativos</b> salen del currículo (los de cada criterio; en la fila de no superadas, solo los de los criterios suspendidos) y se pueden cambiar en la pestaña <b>Criterios</b>; la <b>dirección del centro</b> del pie, en <b>Perfil</b>.</p></div>`;
    h += ctx.bar(`<label class="f">Alumno/a<select data-chg="riSid"><option value="sus">Alumnado suspenso (${sus.length})</option>${ctx.rows.map(r => `<option value="${esc(r.sid)}" ${r.sid === sel ? 'selected' : ''}>${esc(r.name)}${r.fail ? ' · suspenso' : ''}</option>`).join('')}</select></label>
   <div style="flex:1"></div><button class="b" data-act="riPdf">${lista(ctx).length > 1 ? `Descargar PDF (uno por alumno/a: ${lista(ctx).length})` : 'Descargar PDF'}</button><button class="b sec" data-act="riOdt">Descargar editable (.odt)</button>`);
    h += `<div class="card noprint"><div class="row" style="flex-wrap:wrap">
   <label class="f" style="flex:1;min-width:220px">Materia<input type="text" data-chg="riG" data-k="materia" value="${esc(d.materia || '')}" placeholder="${esc(ctx.g.subject || '')}"></label>
   <label class="f" style="min-width:160px">Curso / grupo<input type="text" data-chg="riG" data-k="grupo" value="${esc(d.grupo || '')}" placeholder="${esc(ctx.g.name || '')}"></label>
   <label class="f" style="min-width:200px">Tutor/a<input type="text" data-chg="riG" data-k="tutor" value="${esc(d.tutor || '')}"></label>
   <label class="f" style="min-width:160px">Localidad (para la firma)<input type="text" data-chg="riG" data-k="localidad" value="${esc(d.localidad || '')}" placeholder="${esc(locDef(doc.direccion))}"></label>
   <label class="f">Fecha del informe<input type="date" data-chg="riFecha" value="${esc(d.fecha[p] || hoyISO())}"></label></div>
   <label class="f" style="margin-top:8px">Plan de recuperación de la ${p}.ª evaluación (común a todo el grupo; un párrafo por línea)<textarea data-chg="riCierre" rows="5">${esc(d.cierre[p] != null ? d.cierre[p] : cierreDef(p))}</textarea></label>
   <div class="row" style="margin-top:6px"><button class="b sec sm" data-act="riCierreReset">Volver al texto modelo</button></div></div>`;
    const faltan = [...new Set(list.flatMap(r => r.crits.filter(c => !ctx.st.riDesc[ceOf(c.code)] && !dopDe(ctx.cur, [c.code])).map(c => ceOf(c.code))))];
    if (list.length && faltan.length) h += `<p class="hint noprint" style="color:#8A5A00">Faltan los descriptores operativos de ${faltan.map(c => esc(ceLab(c))).join(', ')}: escríbelos en la pestaña Criterios.</p>`;
    if (list.length && !doc.direccion) h += `<p class="hint noprint" style="color:#8A5A00">Escribe la dirección del centro en Perfil para que salga al pie, como en el modelo.</p>`;
    if (!list.length) return h + `<div class="card empty">${sel === 'sus' ? `Nadie ha suspendido la ${p}.ª evaluación.` : 'Sin alumnado.'}</div>`;
    return h + list.map(r => bloque(ctx, r, false, GOB)).join('');
  }

  /* Imagen de la Consejería como data: URL (para el .pdf y el .odt, que deben llevarla dentro). */
  let GOB_CACHE = null;
  async function gobData() {
    if (GOB_CACHE !== null) return GOB_CACHE;
    try {
      const res = await fetch(GOB); if (!res.ok) throw new Error('sin imagen');
      const b = new Blob([await res.arrayBuffer()], { type: 'image/jpeg' });   // el tipo no depende del servidor
      GOB_CACHE = await new Promise((ok, ko) => { const fr = new FileReader(); fr.onload = () => ok(String(fr.result)); fr.onerror = ko; fr.readAsDataURL(b); });
      if (!/^data:image\/jpeg;base64,\/9j\//.test(GOB_CACHE)) GOB_CACHE = '';   // JPEG de verdad (empieza por FF D8)
    } catch (e) { GOB_CACHE = ''; }
    return GOB_CACHE;
  }

  /* ---------- PDF (se escribe aquí mismo, sin librerías) ----------
     Misma maquetación que el .odt. Usa Helvetica, que tiene exactamente las medidas de Arial. */
  const nums = s => s.split(',').map(Number);
  const WR = nums('278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584');
  const WB = nums('278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584');
  const WX = { 'º': [365, 365], 'ª': [370, 370], '«': [556, 556], '»': [556, 556], '¿': [611, 611], '¡': [333, 333], '–': [556, 556], '—': [1000, 1000], '‘': [222, 278], '’': [222, 278], '“': [333, 500], '”': [333, 500], '•': [350, 350], '…': [1000, 1000], '€': [556, 556], '·': [278, 278], '°': [400, 400], 'ç': [500, 556] };
  const W1252 = { '€': 128, '‚': 130, 'ƒ': 131, '„': 132, '…': 133, '†': 134, '‡': 135, 'ˆ': 136, '‰': 137, 'Š': 138, '‹': 139, 'Œ': 140, 'Ž': 142, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151, '˜': 152, '™': 153, 'š': 154, '›': 155, 'œ': 156, 'ž': 158, 'Ÿ': 159 };
  function chW(ch, b) {
    const t = b ? WB : WR, c = ch.charCodeAt(0);
    if (c >= 32 && c < 127) return t[c - 32];
    if (WX[ch]) return WX[ch][b ? 1 : 0];
    const d = ch.normalize('NFD').charCodeAt(0);             // á, é, ñ… miden lo mismo que su letra base
    return d >= 32 && d < 127 ? t[d - 32] : 556;
  }
  const txtW = (s, size, b) => { let w = 0; for (const ch of String(s)) w += chW(ch, b); return w * size / 1000; };
  function pdfStr(s) {                                       // texto en WinAnsi, con ( ) \ escapados
    let o = '';
    for (const ch of String(s == null ? '' : s)) {
      const c = ch === '\t' ? 32 : ch.charCodeAt(0);
      if (c >= 32 && c < 127) o += '()\\'.includes(ch) ? '\\' + ch : String.fromCharCode(c);
      else if (c >= 160 && c <= 255) o += String.fromCharCode(c);
      else if (W1252[ch]) o += String.fromCharCode(W1252[ch]);
      else { const d = ch.normalize('NFD').charCodeAt(0); o += d >= 32 && d < 127 ? String.fromCharCode(d) : '?'; }
    }
    return o;
  }
  function wrap(s, size, b, maxW) {
    const out = [];
    for (const par of String(s == null ? '' : s).split(/\r?\n/)) {
      let line = '';
      for (let w of par.split(/ +/)) {
        if (line && txtW(line + ' ' + w, size, b) <= maxW) { line += ' ' + w; continue; }
        if (line) out.push(line);
        while (w.length > 1 && txtW(w, size, b) > maxW) { let k = w.length - 1; while (k > 1 && txtW(w.slice(0, k), size, b) > maxW) k--; out.push(w.slice(0, k)); w = w.slice(k); }
        line = w;
      }
      out.push(line);
    }
    return out;
  }
  // Imagen → JPEG RGB (fondo blanco) a una resolución razonable para el tamaño en el que se imprime.
  async function jpgPDF(src, maxW, maxH) {
    if (!/^data:image\/(png|jpeg|webp);base64,/.test(src || '')) return null;
    const im = new Image(); im.src = src; try { await im.decode(); } catch (e) { return null; }
    const nw = im.naturalWidth, nh = im.naturalHeight; if (!nw || !nh) return null;
    const r = Math.min(maxW / nw, maxH / nh), k = Math.min(1, 4 * r);   // hasta 4 píxeles por punto
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(nw * k)); cv.height = Math.max(1, Math.round(nh * k));
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height);
    const bin = atob(cv.toDataURL('image/jpeg', 0.9).split(',')[1]), data = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) data[i] = bin.charCodeAt(i);
    return { data, pw: cv.width, ph: cv.height, w: nw * r, h: nh * r };
  }

  async function pdf(ctx, only) {                       // only: lista de alumnos/as (por defecto, la del desplegable)
    const list = only || lista(ctx), dir = String(docente().direccion || '').split(/\r?\n/).filter(l => l.trim());
    const CM = 72 / 2.54, PW = 595.28, PH = 841.89, ML = 1.27 * CM, CW = PW - 2 * ML, TOP = 3.57 * CM;
    const BOT = PH - 1.4 * CM - (dir.length ? dir.length * 8.4 + 8 : 0);
    const logo = await jpgPDF(img('logo'), 2.6 * CM, 2.05 * CM), gob = await jpgPDF(await gobData(), GOB_W * CM, GOB_H * CM), firma = await jpgPDF(img('firma'), 5 * CM, 1.4 * CM);
    const ims = [logo, gob, firma].filter(Boolean); ims.forEach((im, i) => { im.name = 'Im' + (i + 1); });
    const f = n => String(Math.round(n * 100) / 100), LH = s => s * 1.15;
    const pages = []; let ops = null, y = 0;
    const T = (x, yTop, s, size, b) => ops.push(`BT /${b ? 'F2' : 'F1'} ${f(size)} Tf ${f(x)} ${f(PH - yTop - size * 0.93)} Td (${pdfStr(s)}) Tj ET`);
    const U = (x, yTop, w, size) => { const yb = PH - yTop - size * 1.04; ops.push(`${f(size * 0.06)} w ${f(x)} ${f(yb)} m ${f(x + w)} ${f(yb)} l S`); };
    const I = (im, x, yTop) => ops.push(`q ${f(im.w)} 0 0 ${f(im.h)} ${f(x)} ${f(PH - yTop - im.h)} cm /${im.name} Do Q`);
    const R = (x, yTop, w, h) => ops.push(`0.5 w ${f(x)} ${f(PH - yTop - h)} ${f(w)} ${f(h)} re S`);
    function page() {                                        // cabecera (logos) y pie (dirección) como en el modelo
      ops = []; pages.push(ops); y = TOP;
      if (logo) I(logo, ML + 1.524 * CM, 1.27 * CM + 0.229 * CM);
      if (gob) I(gob, ML + 6.523 * CM, 1.27 * CM + 0.316 * CM);
      dir.forEach((l, i) => T(ML, PH - 1.4 * CM - (dir.length - i) * 8.4, l, 7, false));
    }
    const blank = size => { y += LH(size); };
    function para(s, size, b, o) {
      o = o || {};
      wrap(s, size, b, CW).forEach(l => {
        if (y + LH(size) > BOT) page();
        const w = txtW(l, size, b), x = o.center ? ML + (CW - w) / 2 : ML;
        if (l) { T(x, y, l, size, b); if (o.ul) U(x, y, w, size); }
        y += LH(size);
      });
    }
    const COLS = [4 * CM, 4.2 * CM, 10.2 * CM], PADH = 0.191 * CM, PADV = 2.5;
    function row(cells, minH) {                              // cells: [{ span, items: [{ t, size, b, center }], im }]
      let x = ML, ci = 0;
      const L = cells.map(c => {
        const span = c.span || 1, w = COLS.slice(ci, ci + span).reduce((a, v) => a + v, 0); ci += span;
        const lns = []; (c.items || []).forEach(it => wrap(it.t, it.size, it.b, w - 2 * PADH).forEach(l => lns.push(Object.assign({}, it, { l }))));
        const hh = lns.reduce((a, l) => a + LH(l.size), 0) + (c.im ? c.im.h : 0), r = { x, w, lns, hh, im: c.im }; x += w; return r;
      });
      const h = Math.max(minH || 0, ...L.map(c => c.hh + 2 * PADV));
      if (y + h > BOT) page();
      L.forEach(c => {
        R(c.x, y, c.w, h); let yy = y + (h - c.hh) / 2;
        if (c.im) { I(c.im, c.x + PADH, yy); yy += c.im.h; }
        c.lns.forEach(l => { if (l.l) T(l.center ? c.x + (c.w - txtW(l.l, l.size, l.b)) / 2 : c.x + PADH, yy, l.l, l.size, l.b); yy += LH(l.size); });
      });
      y += h;
    }
    const it = (t, size, b, center) => ({ t: t == null ? '' : String(t), size, b: !!b, center: !!center });
    const kv = (k, v, minH) => row([{ span: 2, items: [it(k, 9, true)] }, { items: v }], minH || 0.72 * CM);
    const ceRows = (h1, h2, h3, grp) => {
      row([{ items: [it(h1, 9, true)] }, { items: [it(h2, 9, true)] }, { items: [it(h3, 9, true)] }], 0.72 * CM);
      if (!grp.length) { row([{ items: [it('—', 8, 0, 1)] }, { items: [it('—', 8, 0, 1)] }, { items: [] }]); return; }
      grp.forEach(e => row([{ items: [it(ceLab(e.ce), 8, 0, 1)] }, { items: [it(e.cs.map(c => crLab(c.code)).join(' ; '), 8, 0, 1)] }, { items: [it(e.desc, 8)] }]));
    };
    list.forEach(r => {
      const x = datos(ctx, r); page();
      blank(12);
      ['CURSO ACADÉMICO ' + x.anio, 'INFORME ALUMNADO SUSPENSO POR MATERIA', `Y PLAN DE RECUPERACIÓN DE LA ${x.p}ª EVALUACIÓN`].forEach(t => para(t, 12, true, { center: 1, ul: 1 }));
      blank(12);
      kv('MATERIA', [it(x.materia, 9, true)]); kv('DOCENTE', [it(x.docente, 9)]); kv('CURSO/GRUPO', [it(x.grupo, 9, true)]); kv('TUTOR/A', [it(x.tutor, 9)]);
      kv('NOMBRE Y APELLIDOS ALUMNO/A', [it(x.alumno, 9, true)]);
      kv(`CALIFICACIÓN DE LA ${x.p}ª EVALUACIÓN`, [it(x.final || '—', 9)]);
      ceRows('COMPETENCIAS ESPECÍFICAS EVALUADAS', 'CRITERIOS DE EVALUACIÓN EVALUADOS', 'DESCRIPTORES OPERATIVOS DE LAS COMPETENCIAS CLAVES EVALUADOS', x.ev);
      ceRows('COMPETENCIAS ESPECÍFICAS NO SUPERADAS', 'CRITERIOS DE EVALUACIÓN CORRESPONDIENTES', 'DESCRIPTORES OPERATIVOS DE LAS COMPETENCIAS CLAVES NO SUPERADOS.', x.ns);
      kv('DIFICULTADES RELEVANTES (BRECHA SOCIAL O DIGITAL)', [it(x.brecha, 9)]);
      kv('DIFICULTADES RELEVANTES EN LAS ADAPTACIONES DEL ALUMNADO CON NEAE', [it(x.neae, 9)]);
      kv('FECHA', [it(fCorta(x.fecha), 8)]);
      row([{ span: 2, items: [it('FIRMA', 9, true)] }, { items: [] }], 1.6 * CM);
      blank(12); blank(12);
      para('OBSERVACIONES', 9, true, { ul: 1 });
      const obs = lines(x.obs); if (obs.length) obs.forEach(l => para('> ' + l, 12)); else blank(12);
      blank(12); para('PLAN DE RECUPERACIÓN', 12, true, { center: 1, ul: 1 });
      lines(x.cierre).forEach(l => { blank(12); para(l, 12); });
      blank(12); para(lugarTxt(x), 12);
      if (firma) { if (y + 6 + firma.h + LH(12) > BOT) page(); y += 6; I(firma, ML, y); y += firma.h + 4; } else blank(12);
      para('Fdo.: ' + x.docente + '.', 12);
    });
    if (!list.length) { page(); para('Sin alumnado.', 12); }

    // Archivo PDF: 1 catálogo, 2 páginas, 3-4 fuentes, imágenes y, por cada página, la página y su contenido.
    const bytes = s => { const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i) & 255; return u; };
    const parts = [], offs = []; let len = 0;
    const push = p => { const u = typeof p === 'string' ? bytes(p) : p; parts.push(u); len += u.length; };
    const obj = (n, body) => { offs[n] = len; push(n + ' 0 obj\n'); [].concat(body).forEach(push); push('\nendobj\n'); };
    const P0 = 5 + ims.length;
    push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => (P0 + 2 * i) + ' 0 R').join(' ')}] /Count ${pages.length} >>`);
    obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    ims.forEach((im, i) => obj(5 + i, [`<< /Type /XObject /Subtype /Image /Width ${im.pw} /Height ${im.ph} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.data.length} >>\nstream\n`, im.data, '\nendstream']));
    const res = `<< /Font << /F1 3 0 R /F2 4 0 R >> /XObject << ${ims.map((im, i) => `/${im.name} ${5 + i} 0 R`).join(' ')} >> >>`;
    pages.forEach((p, i) => {
      const n = P0 + 2 * i, c = '0 g 0 G\n' + p.join('\n');
      obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(PW)} ${f(PH)}] /Resources ${res} /Contents ${n + 1} 0 R >>`);
      obj(n + 1, [`<< /Length ${c.length} >>\nstream\n`, c, '\nendstream']);
    });
    const info = P0 + 2 * pages.length, N = info + 1;
    obj(info, `<< /Title (${pdfStr('Informe alumnado suspenso y plan de recuperación')}) /Producer (APP Notas) >>`);
    const xref = len;
    push(`xref\n0 ${N}\n0000000000 65535 f \n` + offs.slice(1, N).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
    push(`trailer\n<< /Size ${N} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
    return new Blob(parts, { type: 'application/pdf' });
  }

  /* ---------- PDF sencillo para otros documentos (análisis de resultados, hoja de registro) ----------
     Texto y tablas con celdas de color. o: { landscape, head (texto pequeño arriba de cada página) }.
     K.pageHook: función que se llama al empezar cada página nueva (p. ej. para repetir la cabecera de una tabla). */
  function mkPdf(o) {
    o = o || {};
    const CM = 72 / 2.54, land = !!o.landscape, PW = land ? 841.89 : 595.28, PH = land ? 595.28 : 841.89, ML = 1.5 * CM, TOP = 1.6 * CM, BOT = PH - 1.6 * CM;
    const f = n => String(Math.round(n * 100) / 100), LH = s => s * 1.2;
    const rgb = hex => { const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || ''); return m ? [1, 2, 3].map(i => f(parseInt(m[i], 16) / 255)).join(' ') : null; };
    const pages = []; let ops = null;
    const K = { CM, PW, PH, ML, CW: PW - 2 * ML, y: 0, txtW, wrap, pageHook: null };
    K.text = (x, yTop, t, size, b) => ops.push(`BT /${b ? 'F2' : 'F1'} ${f(size)} Tf ${f(x)} ${f(PH - yTop - size * 0.93)} Td (${pdfStr(t)}) Tj ET`);
    K.rect = (x, yTop, w, h, fill) => { const c = fill && rgb(fill); ops.push(c ? `${c} rg ${f(x)} ${f(PH - yTop - h)} ${f(w)} ${f(h)} re f 0 g` : `0.5 w ${f(x)} ${f(PH - yTop - h)} ${f(w)} ${f(h)} re S`); };
    K.page = () => { ops = []; pages.push(ops); K.y = TOP; if (o.head) K.text(ML, TOP - 0.75 * CM, o.head, 7.5, false); if (K.pageHook) K.pageHook(); };
    K.need = h => { if (K.y + h > BOT) K.page(); };
    K.blank = size => { K.y += LH(size || 10); };
    K.para = (t, size, b, op) => {
      op = op || {}; const ind = op.indent || 0;
      wrap(t, size, b, K.CW - ind).forEach(l => { K.need(LH(size)); const w = txtW(l, size, b), x = op.center ? ML + (K.CW - w) / 2 : ML + ind; if (l) K.text(x, K.y, l, size, b); K.y += LH(size); });
    };
    // cells: [{ t, size, b, center, fill, w }]: w en puntos; las celdas sin w se reparten el ancho que sobra.
    K.row = (cells, minH, pad) => {
      pad = pad == null ? 3 : pad;
      const fixed = cells.reduce((a, c) => a + (c.w || 0), 0), nFree = cells.filter(c => !c.w).length, free = nFree ? Math.max(20, (K.CW - fixed) / nFree) : 0;
      let x = ML;
      const L = cells.map(c => { const w = c.w || free, size = c.size || 9, lns = wrap(c.t == null ? '' : String(c.t), size, c.b, w - 2 * pad), r = { x, w, lns, size, c, hh: lns.length * LH(size) }; x += w; return r; });
      const h = Math.max(minH || 0, ...L.map(r => r.hh + 2 * pad));
      K.need(h);
      L.forEach(r => {
        if (r.c.fill) K.rect(r.x, K.y, r.w, h, r.c.fill);
        K.rect(r.x, K.y, r.w, h);
        let yy = K.y + (h - r.hh) / 2;
        r.lns.forEach(l => { if (l) K.text(r.c.center ? r.x + (r.w - txtW(l, r.size, r.c.b)) / 2 : r.x + pad, yy, l, r.size, r.c.b); yy += LH(r.size); });
      });
      K.y += h; return h;
    };
    K.finish = title => {
      pages.forEach((p, i) => { if (pages.length > 1) { const t = `Página ${i + 1} de ${pages.length}`; p.push(`BT /F1 7.5 Tf ${f(PW - ML - txtW(t, 7.5, false))} ${f(0.9 * CM)} Td (${pdfStr(t)}) Tj ET`); } });
      const bytes = t => { const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i) & 255; return u; };
      const parts = [], offs = []; let len = 0;
      const push = p => { const u = typeof p === 'string' ? bytes(p) : p; parts.push(u); len += u.length; };
      const obj = (n, body) => { offs[n] = len; push(n + ' 0 obj\n'); [].concat(body).forEach(push); push('\nendobj\n'); };
      const P0 = 5;
      push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
      obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
      obj(2, `<< /Type /Pages /Kids [${pages.map((_, i) => (P0 + 2 * i) + ' 0 R').join(' ')}] /Count ${pages.length} >>`);
      obj(3, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      obj(4, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      const res = '<< /Font << /F1 3 0 R /F2 4 0 R >> >>';
      pages.forEach((p, i) => {
        const n = P0 + 2 * i, c = '0 g 0 G\n' + p.join('\n');
        obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${f(PW)} ${f(PH)}] /Resources ${res} /Contents ${n + 1} 0 R >>`);
        obj(n + 1, [`<< /Length ${c.length} >>\nstream\n`, c, '\nendstream']);
      });
      const info = P0 + 2 * pages.length, N = info + 1;
      obj(info, `<< /Title (${pdfStr(title || 'APP Notas')}) /Producer (APP Notas) >>`);
      const xref = len;
      push(`xref\n0 ${N}\n0000000000 65535 f \n` + offs.slice(1, N).map(x => String(x).padStart(10, '0') + ' 00000 n \n').join(''));
      push(`trailer\n<< /Size ${N} /Root 1 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
      return new Blob(parts, { type: 'application/pdf' });
    };
    K.page();
    return K;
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
    return { path, mime, data, w: +(im.naturalWidth * r).toFixed(3), h: +(im.naturalHeight * r).toFixed(3) };
  }
  const frameChar = (im, nm) => `<draw:frame draw:style-name="frc" draw:name="${nm}" text:anchor-type="as-char" svg:width="${im.w}cm" svg:height="${im.h}cm" draw:z-index="0"><draw:image xlink:href="${im.path}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/></draw:frame>`;
  const frameAt = (im, nm, x, y) => `<draw:frame draw:style-name="Mfr1" draw:name="${nm}" text:anchor-type="char" svg:x="${x}cm" svg:y="${y}cm" svg:width="${im.w}cm" svg:height="${im.h}cm" draw:z-index="1"><draw:image xlink:href="${im.path}" xlink:type="simple" xlink:show="embed" xlink:actuate="onLoad"/></draw:frame>`;

  async function odt(ctx) {
    const list = lista(ctx);
    const logo = await imgODT(img('logo'), 'logo', 2.6, 2.05), firma = await imgODT(img('firma'), 'firma', 5, 1.4);
    const gob0 = await imgODT(await gobData(), 'gobcan', GOB_W, GOB_H);
    const P = (st, t) => `<text:p text:style-name="${st}">${t}</text:p>`;
    const paras = (st, s) => String(s || '').split(/\r?\n/).map(l => P(st, xe(l))).join('') || P(st, '');
    const cell = (inner, opt) => `<table:table-cell table:style-name="Cell" office:value-type="string"${opt && opt.span ? ` table:number-columns-spanned="${opt.span}"` : ''}>${inner}</table:table-cell>${opt && opt.span ? '<table:covered-table-cell/>'.repeat(opt.span - 1) : ''}`;
    const kv = (k, v, cls) => `<table:table-row table:style-name="Row">${cell(P('K', xe(k)), { span: 2 })}${cell(v)}</table:table-row>`;
    const ceRows = (h1, h2, h3, grp) => `<table:table-row table:style-name="Row">${cell(P('K', xe(h1)))}${cell(P('K', xe(h2)))}${cell(P('K', xe(h3)))}</table:table-row>` +
      (grp.length ? grp.map(e => `<table:table-row>${cell(P('C', xe(ceLab(e.ce))))}${cell(P('C', e.cs.map(c => xe(crLab(c.code))).join(' ; ')))}${cell(P('S', xe(e.desc)))}</table:table-row>`).join('')
        : `<table:table-row>${cell(P('C', '—'))}${cell(P('C', '—'))}${cell(P('S', ''))}</table:table-row>`);
    let body = '';
    list.forEach((r, i) => {
      const x = datos(ctx, r);
      body += P(i > 0 ? 'SepB' : 'Sep', '') + P('Tit', 'CURSO ACADÉMICO ' + xe(x.anio)) + P('Tit', 'INFORME ALUMNADO SUSPENSO POR MATERIA') + P('Tit', `Y PLAN DE RECUPERACIÓN DE LA ${x.p}ª EVALUACIÓN`) + P('Sep', '');
      body += `<table:table table:name="Tabla${i + 1}" table:style-name="Tab"><table:table-column table:style-name="ColA"/><table:table-column table:style-name="ColB"/><table:table-column table:style-name="ColC"/>`;
      body += kv('MATERIA', P('KV', xe(x.materia))) + kv('DOCENTE', P('V', xe(x.docente))) + kv('CURSO/GRUPO', P('KV', xe(x.grupo))) + kv('TUTOR/A', P('V', xe(x.tutor)))
        + kv('NOMBRE Y APELLIDOS ALUMNO/A', P('KV', xe(x.alumno))) + kv(`CALIFICACIÓN DE LA ${x.p}ª EVALUACIÓN`, P('V', xe(x.final || '—')));
      body += ceRows('COMPETENCIAS ESPECÍFICAS EVALUADAS', 'CRITERIOS DE EVALUACIÓN EVALUADOS', 'DESCRIPTORES OPERATIVOS DE LAS COMPETENCIAS CLAVES EVALUADOS', x.ev);
      body += ceRows('COMPETENCIAS ESPECÍFICAS NO SUPERADAS', 'CRITERIOS DE EVALUACIÓN CORRESPONDIENTES', 'DESCRIPTORES OPERATIVOS DE LAS COMPETENCIAS CLAVES NO SUPERADOS.', x.ns);
      body += kv('DIFICULTADES RELEVANTES (BRECHA SOCIAL O DIGITAL)', paras('V', x.brecha)) + kv('DIFICULTADES RELEVANTES EN LAS ADAPTACIONES DEL ALUMNADO CON NEAE', paras('V', x.neae));
      body += kv('FECHA', P('S', fCorta(x.fecha)));
      body += `<table:table-row table:style-name="RowF">${cell(P('K', 'FIRMA'), { span: 2 })}${cell(P('V', ''))}</table:table-row></table:table>`;
      body += P('Sep', '') + P('Sep', '') + P('ObsH', 'OBSERVACIONES') + (lines(x.obs).map(l => P('L', '&gt; ' + xe(l))).join('') || P('L', ''));
      body += P('Sep', '') + P('PlH', 'PLAN DE RECUPERACIÓN') + lines(x.cierre).map(l => P('Sep', '') + P('L', xe(l))).join('');
      body += P('Sep', '') + P('L', xe(lugarTxt(x))) + (firma ? P('L', frameChar(firma, 'firma' + i)) : P('Sep', '')) + P('L', 'Fdo.: ' + xe(x.docente) + '.');
    });
    if (!list.length) body = P('L', 'Sin alumnado.');
    const dir = docente().direccion || '';
    const NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" office:version="1.3"';
    const FONTS = '<office:font-face-decls><style:font-face style:name="Arial" svg:font-family="Arial" style:font-family-generic="swiss" style:font-pitch="variable"/></office:font-face-decls>';
    const ps = (n, pp, tp) => `<style:style style:name="${n}" style:family="paragraph"><style:paragraph-properties ${pp || ''}/><style:text-properties style:font-name="Arial" ${tp || ''}/></style:style>`;
    const UL = 'style:text-underline-style="solid" style:text-underline-width="auto" style:text-underline-color="font-color"';
    const content = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content ${NS}>${FONTS}<office:automatic-styles>
<style:style style:name="Tab" style:family="table"><style:table-properties style:width="18.4cm" table:align="left" fo:margin-left="0cm"/></style:style>
<style:style style:name="ColA" style:family="table-column"><style:table-column-properties style:column-width="4cm"/></style:style>
<style:style style:name="ColB" style:family="table-column"><style:table-column-properties style:column-width="4.2cm"/></style:style>
<style:style style:name="ColC" style:family="table-column"><style:table-column-properties style:column-width="10.2cm"/></style:style>
<style:style style:name="Row" style:family="table-row"><style:table-row-properties style:min-row-height="0.72cm"/></style:style>
<style:style style:name="RowF" style:family="table-row"><style:table-row-properties style:min-row-height="1.6cm"/></style:style>
<style:style style:name="Cell" style:family="table-cell"><style:table-cell-properties style:vertical-align="middle" fo:padding-left="0.191cm" fo:padding-right="0.191cm" fo:padding-top="0.03cm" fo:padding-bottom="0.03cm" fo:border="0.5pt solid #000000"/></style:style>
${ps('Tit', 'fo:text-align="center"', `fo:font-size="12pt" fo:font-weight="bold" ${UL}`)}
${ps('SepB', 'fo:break-before="page"', 'fo:font-size="12pt"')}
${ps('Sep', '', 'fo:font-size="12pt"')}
${ps('K', '', 'fo:font-size="9pt" fo:font-weight="bold"')}
${ps('KV', '', 'fo:font-size="9pt" fo:font-weight="bold"')}
${ps('V', '', 'fo:font-size="9pt"')}
${ps('C', 'fo:text-align="center"', 'fo:font-size="8pt"')}
${ps('S', '', 'fo:font-size="8pt"')}
${ps('ObsH', '', `fo:font-size="9pt" fo:font-weight="bold" ${UL}`)}
${ps('PlH', 'fo:text-align="center"', `fo:font-size="12pt" fo:font-weight="bold" ${UL}`)}
${ps('LB', '', 'fo:font-size="12pt" fo:font-weight="bold"')}
${ps('L', '', 'fo:font-size="12pt"')}
<style:style style:name="frc" style:family="graphic"><style:graphic-properties style:wrap="none" style:vertical-pos="top" style:vertical-rel="baseline" fo:border="none"/></style:style>
</office:automatic-styles><office:body><office:text>${body}</office:text></office:body></office:document-content>`;
    // Cabecera (logo del centro a la izquierda y Consejería en el centro, como el modelo) y pie con la dirección del centro.
    const cab = (logo ? frameAt(logo, 'LogoCentro', 1.524, 0.229) : '') + (gob0 ? frameAt(gob0, 'Consejeria', 6.523, 0.316) : '');
    const pie = dir ? String(dir).split(/\r?\n/).map(l => `<text:p text:style-name="Pie">${xe(l)}</text:p>`).join('') : '<text:p text:style-name="Pie"/>';
    const styles = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles ${NS}>${FONTS}<office:styles><style:default-style style:family="paragraph"><style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0cm"/><style:text-properties style:font-name="Arial" fo:font-size="12pt" fo:language="es" fo:country="ES"/></style:default-style></office:styles>
<office:automatic-styles>
<style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21.001cm" fo:page-height="29.7cm" style:print-orientation="portrait" fo:margin-top="1.27cm" fo:margin-bottom="1.4cm" fo:margin-left="1.27cm" fo:margin-right="1.27cm"/>
<style:header-style><style:header-footer-properties fo:min-height="2.3cm" fo:margin-bottom="1.3cm"/></style:header-style>
<style:footer-style><style:header-footer-properties fo:min-height="0.8cm" fo:margin-top="0.3cm"/></style:footer-style></style:page-layout>
<style:style style:name="Mfr1" style:family="graphic"><style:graphic-properties style:wrap="run-through" style:run-through="foreground" style:vertical-pos="from-top" style:vertical-rel="paragraph" style:horizontal-pos="from-left" style:horizontal-rel="paragraph" fo:border="none"/></style:style>
<style:style style:name="Cab" style:family="paragraph"><style:text-properties style:font-name="Arial" fo:font-size="10pt"/></style:style>
<style:style style:name="Pie" style:family="paragraph"><style:text-properties style:font-name="Arial" fo:font-size="7pt"/></style:style>
</office:automatic-styles>
<office:master-styles><style:master-page style:name="Standard" style:page-layout-name="pm1"><style:header><text:p text:style-name="Cab">${cab}</text:p></style:header><style:footer>${pie}</style:footer></style:master-page></office:master-styles></office:document-styles>`;
    const pics = [logo, firma, gob0].filter(Boolean);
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
        if (f === 'localidad') put('[data-ri="lugar"]', esc(lugarTxt({ localidad: d.localidad || locDef(docente().direccion), fecha: d.fecha[p] || hoyISO() })));
        else put(`[data-ri="${f}"]`, esc(d[f] || (f === 'materia' ? g.subject : f === 'grupo' ? g.name : '') || ''));
        return 1;
      }
      case 'riFecha': if (/^\d{4}-\d{2}-\d{2}$/.test(v)) d.fecha[p] = v; else delete d.fecha[p]; return 2;
      case 'riCierre': d.cierre[p] = v; put('[data-ri="cierre"]', lines(v).map(l => `<p class="ri-l" style="margin-top:10px">${esc(l)}</p>`).join('')); return 1;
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
      case 'riCierreReset': delete d.cierre[p]; api.save(); api.render(); return;
      case 'riPdf': {                                    // un PDF por alumno/a, con su nombre en el archivo
        const L = lista(ctx); if (!L.length) { await api.tell('No hay alumnado para el informe.'); return; }
        const lim = x => String(x || '').replace(/[^\wÀ-ÿ]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '') || 'alumno';
        for (let i = 0; i < L.length; i++) {
          if (i) await new Promise(r => setTimeout(r, 700));   // pausa: el navegador no corta descargas seguidas
          if ((await api.download(`informe_suspenso_${lim(L[i].name)}_${nm}_${p}evaluacion.pdf`, await pdf(ctx, [L[i]]), 'application/pdf')) === false) return;
        }
        if (L.length > 1) await api.tell(`Descargados ${L.length} PDF, uno por alumno/a, en la carpeta Descargas. Si el navegador pregunta si permites descargar varios archivos, acepta.`);
        return;
      }
      case 'riOdt': {
        if (!lista(ctx).length) { await api.tell('No hay alumnado para el informe.'); return; }
        await api.download(`informes_suspenso_${nm}_${p}evaluacion.odt`, await odt(ctx), 'application/vnd.oasis.opendocument.text'); return;
      }
    }
  }
  function descEditor(st, g, cur) {
    D(st, g);
    const ces = [...new Set(g.criteria.map(c => ceOf(c.code)))].sort((a, b) => (Number(a) - Number(b)) || String(a).localeCompare(String(b)));
    if (!ces.length) return '';
    return `<h3 style="margin-top:18px">Descriptores operativos de cada competencia específica</h3><p class="hint">Se usan en el informe de suspenso y plan de recuperación (pestaña Informes). Ya vienen del currículo, criterio a criterio (en gris). Escribe aquí solo si quieres cambiar los de una competencia: lo que escribas sustituye a los del currículo.</p>
<div class="scroll" style="max-height:none"><table style="width:100%"><thead><tr><th>Competencia</th><th class="l">Criterios</th><th class="l">Descriptores operativos</th></tr></thead><tbody>${ces.map(ce => `<tr><td><b>CE ${esc(ce)}</b></td><td class="l">${g.criteria.filter(c => ceOf(c.code) === ce).map(c => esc(c.code)).join(' · ')}</td><td class="l"><input type="text" style="width:100%;min-width:260px" data-chg="riDesc" data-ce="${esc(ce)}" value="${esc(st.riDesc[ce] || '')}" placeholder="${esc(dopDe(cur, g.criteria.filter(c => ceOf(c.code) === ce).map(c => c.code)) || 'CCL1, STEM1, CD2…')}" title="Vacío = los del currículo"></td></tr>`).join('')}</tbody></table></div>`;
  }
  function tipoSel(v) {
    return `<div class="card noprint" style="padding:10px 16px"><label class="f" style="flex-direction:row;align-items:center;gap:8px">Tipo de informe<select data-chg="repTipo"><option value="fam" ${v !== 'rec' && v !== 'ana' ? 'selected' : ''}>Seguimiento Familias</option><option value="rec" ${v === 'rec' ? 'selected' : ''}>Suspenso y plan de recuperación</option><option value="ana" ${v === 'ana' ? 'selected' : ''}>Análisis de resultados (departamento)</option></select></label></div>`;
  }

  window.RECUP = { view, pdf, odt, onChange, onAct, descEditor, tipoSel, mkPdf };
})();
