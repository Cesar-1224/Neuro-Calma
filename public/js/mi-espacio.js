/*
 * NeuroCalma — Mi espacio sensorial (mi-espacio.html):
 * dashboard de patrones, registro de situaciones, historial de registros, perfil sensorial y biblioteca de estrategias.
 * Todo el análisis corre en el dispositivo (js/analisis.js).
 */
import { SENTIDOS, NIVELES_SENTIDO, DETONANTES, LUGARES_REGISTRO, TIPOS_ESTRATEGIA, NOMBRE_ESTRATEGIA, nombreDe, recomendar, aCSV,
  analizarRegistros, resumirRegistros, hallazgosIniciales } from './analisis.js';
import { CONJUNTOS_PRUEBA, generarDatosPrueba, validarPatron } from './datos-prueba.js';
import { vibrar, compartirArchivo, compartirTexto, recordatoriosDisponibles, recordatorioGuardado, programarRecordatorio, cancelarRecordatorio, esNativo } from './nativo.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos.filter(h => h !== null && h !== undefined)); return e; };
const VISTAS = ['vistaCargando', 'vistaSinSesion', 'vistaEspacio'];
const mostrar = id => VISTAS.forEach(v => { $(v).hidden = v !== id; });
const fechaCorta = d => new Date(d).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });
const aLocal = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 16); };
const SIN_TEMA = new Set(['saludo_inicial', 'como_estas']);

let NC = null, motor = null, datos = null, editando = null;

const listo = new Promise(r => { if (window.NeuroCalma) r(window.NeuroCalma); else window.addEventListener('neurocalma-listo', () => r(window.NeuroCalma), { once: true }); });

// ── controles reutilizables ──────────────────────────────
function chips(cont, opciones, { nombre, tipo = 'checkbox', seleccion = [] } = {}) {
  cont.replaceChildren(...opciones.map(([valor, texto]) => {
    const inp = el('input', { type: tipo, name: nombre, value: String(valor), checked: seleccion.map(String).includes(String(valor)) });
    return el('label', { className: 'chip' }, inp, el('span', { textContent: texto }));
  }));
}
const elegidos = cont => [...cont.querySelectorAll('input:checked')].map(i => i.value);
const elegido = cont => { const v = elegidos(cont)[0]; return v === undefined ? null : v; };
function escala(cont, nombre, desde, hasta) { chips(cont, Array.from({ length: hasta - desde + 1 }, (_, i) => [desde + i, String(desde + i)]), { nombre, tipo: 'radio' }); }

function barras(cont, filas, { valor = f => f.n, etiqueta = f => `${f.n}`, maximo = null, vacio = 'Sin datos todavía.' } = {}) {
  const lista = filas.filter(f => valor(f) !== null && valor(f) !== undefined && (valor(f) > 0 || f.n));
  if (!lista.length) { cont.replaceChildren(el('p', { className: 'vacio', textContent: vacio })); return; }
  const max = maximo ?? Math.max(...lista.map(valor), 1);
  cont.replaceChildren(...lista.map(f => {
    const pct = Math.max(0, Math.min(100, 100 * valor(f) / max));
    const barra = el('div', { className: 'barra' }, el('span', { textContent: f.nombre }),
      el('div', { className: 'pista' }, el('div', { className: 'relleno', style: `width:${pct}%` })), el('span', { className: 'val', textContent: etiqueta(f) }));
    barra.setAttribute('role', 'img'); barra.setAttribute('aria-label', `${f.nombre}: ${etiqueta(f)}`);
    return barra;
  }));
}

function tendencia(cont, semanas) {
  if (!semanas.some(s => s.n)) { cont.replaceChildren(el('p', { className: 'vacio', textContent: 'Sin registros en las últimas semanas.' })); return; }
  const W = 640, H = 200, x0 = 34, x1 = W - 34, y0 = 16, y1 = H - 30;
  const maxN = Math.max(...semanas.map(s => s.n), 1);
  const paso = (x1 - x0) / semanas.length;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', '100%'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'Registros e intensidad por semana: ' + semanas.map(s => `${s.semana.slice(5)} ${s.n} registros${s.intensidad ? ', intensidad ' + s.intensidad : ''}`).join('; '));
  const add = (tag, attrs, texto) => { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (texto !== undefined) e.textContent = texto; svg.append(e); return e; };
  add('line', { x1: x0, x2: x1, y1, y2: y1, stroke: 'var(--line)' });
  semanas.forEach((s, i) => {
    const h = (y1 - y0) * s.n / maxN, cx = x0 + paso * i + paso / 2;
    if (s.n) add('rect', { x: cx - paso * 0.3, y: y1 - h, width: paso * 0.6, height: h, rx: 4, fill: 'var(--barra2)' });
    if (s.n) add('text', { x: cx, y: y1 - h - 4, 'text-anchor': 'middle' }, String(s.n));
    const [, m, d] = s.semana.split('-');
    add('text', { x: cx, y: H - 12, 'text-anchor': 'middle' }, `${Number(d)}/${Number(m)}`);
  });
  const pts = semanas.map((s, i) => (s.intensidad === null ? null : [x0 + paso * i + paso / 2, y1 - (y1 - y0) * s.intensidad / 10])).filter(Boolean);
  if (pts.length > 1) add('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: 'var(--barra)', 'stroke-width': 2.5 });
  pts.forEach(([x, y]) => add('circle', { cx: x, cy: y, r: 4, fill: 'var(--barra)' }));
  add('text', { x: x1 + 4, y: y0 + 4 }, '10'); add('text', { x: x1 + 4, y: y1 }, '0');
  cont.replaceChildren(svg);
}

function tarjetaRec(r, { conBoton = true } = {}) {
  const probar = conBoton ? el('button', { className: 'btn', type: 'button', textContent: 'Registrar que la probé' }) : null;
  if (probar) probar.onclick = () => irARegistrar({ estrategia: r.tipo, estrategia_texto: r.resumen || '' });
  return el('div', { className: 'rec' },
    el('div', {}, el('span', { className: 'tipo', textContent: r.nombreTipo || NOMBRE_ESTRATEGIA[r.tipo] }), el('b', { textContent: r.resumen ? r.resumen.charAt(0).toUpperCase() + r.resumen.slice(1) : r.titulo })),
    el('div', { className: 'cuerpo', textContent: r.texto }),
    r.razon ? el('div', { className: 'razon', textContent: 'Por qué: ' + r.razon + '.' }) : null,
    probar ? el('div', { className: 'fila', style: 'margin:8px 0 0' }, probar) : null);
}

// ── vista inicial: horario × lugar × estímulo ───────────
let cruceActual = 'horario_lugar', analisisVista = null;
const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const contraste = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
/** Color de la celda según cuántas veces pasó, y texto claro u oscuro según lo que tenga más contraste (WCAG). */
function colorCelda(n, max) {
  const oscuro = document.documentElement.dataset.theme === 'dark';
  const base = oscuro ? [22, 36, 59] : [255, 255, 255];
  const azul = document.documentElement.dataset.baja === '1' ? [93, 107, 128] : (oscuro ? [127, 176, 255] : [31, 79, 168]);
  const a = 0.12 + 0.78 * n / Math.max(1, max);
  const rgb = base.map((c, i) => Math.round(c * (1 - a) + azul[i] * a));
  const texto = [[255, 255, 255], [20, 33, 61]].sort((x, y) => contraste(rgb, y) - contraste(rgb, x))[0];
  return `background:rgb(${rgb});color:rgb(${texto})`;
}
const TITULOS_CRUCE = { horario_lugar: ['Horario', 'Lugar'], horario_estimulo: ['Horario', 'Estímulo'], lugar_estimulo: ['Lugar', 'Estímulo'] };
function pintarCruce() {
  const t = analisisVista && analisisVista.cruces && analisisVista.cruces[cruceActual];
  document.querySelectorAll('.vista-tabs button').forEach(b => { const on = b.dataset.cruce === cruceActual; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
  $('mapaCruce').setAttribute('aria-labelledby', 'cruce-' + cruceActual);
  if (!t || !t.filas.length) { $('mapaCruce').replaceChildren(el('p', { className: 'vacio', textContent: 'Sin datos todavía. Registra algunas situaciones o elige un conjunto de prueba.' })); return; }
  const [ft, ct] = TITULOS_CRUCE[cruceActual];
  const tabla = el('table', {},
    el('caption', { textContent: `${ft} (filas) × ${ct} (columnas): veces y, debajo, intensidad promedio` }),
    el('thead', {}, el('tr', {}, el('th', { scope: 'col', textContent: `${ft} / ${ct}` }), ...t.columnas.map(c => el('th', { scope: 'col', textContent: c.nombre })))),
    el('tbody', {}, ...t.filas.map((f, i) => el('tr', {}, el('th', { scope: 'row', textContent: f.nombre.replace(/ \(.*\)/, '') }),
      ...t.celdas[i].map((c, j) => {
        const td = el('td', {}, el('b', { textContent: c.n ? String(c.n) : '·' }), c.n ? el('small', { textContent: c.intensidad !== null ? `${c.intensidad}/10` : '' }) : null);
        if (c.n) td.style.cssText = colorCelda(c.n, t.max);
        td.setAttribute('aria-label', c.n ? `${f.nombre}, ${t.columnas[j].nombre}: ${c.n} ${c.n === 1 ? 'vez' : 'veces'}${c.intensidad !== null ? ', intensidad ' + c.intensidad : ''}` : `${f.nombre}, ${t.columnas[j].nombre}: ninguna`);
        return td;
      })))));
  $('mapaCruce').replaceChildren(tabla);
}
document.querySelectorAll('.vista-tabs button').forEach((b, i, todos) => {
  b.onclick = () => { cruceActual = b.dataset.cruce; pintarCruce(); };
  b.onkeydown = e => {
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault(); const sig = todos[(i + (e.key === 'ArrowRight' ? 1 : todos.length - 1)) % todos.length];
    cruceActual = sig.dataset.cruce; pintarCruce(); sig.focus();
  };
});
function pintarVistaInicial(a) {
  analisisVista = a;
  const h = hallazgosIniciales(a);
  $('hallazgos').replaceChildren(...(h.length ? h.map(x => el('li', { textContent: x.texto })) : [el('li', { textContent: 'Con 3 registros o más aparecen aquí los primeros hallazgos.' })]));
  const sit = (a.cruces && a.cruces.situaciones) || [];
  $('situaciones').replaceChildren(...(sit.length ? sit.map(x => el('li', { textContent: `${x.nombre.charAt(0).toUpperCase() + x.nombre.slice(1)} — ${x.n} veces, intensidad ${x.intensidad ?? '—'}` }))
    : [el('li', { textContent: 'Todavía no hay situaciones que se repitan.' })]));
  pintarCruce();
}

// ── dashboard ────────────────────────────────────────────
/** Dibuja el dashboard con los datos de la persona o con un conjunto de prueba (prueba = id del conjunto). */
function pintarDashboard(d, prueba = null) {
  const a = d.analisis;
  $('kTotal').textContent = a.total;
  $('kInt').textContent = a.intensidad ?? '—';
  $('kBaja').textContent = a.baja !== null ? (a.baja > 0 ? '−' : '') + Math.abs(a.baja) : '—';
  const top = a.detonantes.find(x => x.id !== 'otro');
  $('kDet').textContent = top ? top.nombre : '—';
  $('resumen').textContent = d.resumen;
  pintarVistaInicial(a);
  barras($('gDetonantes'), a.detonantes, { etiqueta: f => `${f.n} · ${f.intensidad ?? '—'}/10` });
  barras($('gLugares'), a.lugares, { etiqueta: f => `${f.n} · ${f.intensidad ?? '—'}/10` });
  barras($('gFranjas'), a.franjas, { etiqueta: f => (f.n ? `${f.n} · ${f.intensidad ?? '—'}/10` : '0') });
  barras($('gEstrategias'), a.estrategias, { valor: f => Math.max(0, f.baja ?? 0), maximo: 10, etiqueta: f => `−${f.baja} (${f.n})`,
    vacio: 'Registra cómo quedaste después de usar una estrategia para ver cuál te funciona.' });
  tendencia($('gTendencia'), a.tendencia);
  $('recs').replaceChildren(...d.recomendaciones.map(r => tarjetaRec(r, { conBoton: !prueba })));
  $('filaIA').hidden = !!prueba || !(NC.ia && NC.ia.disponible());
  $('resumenIA').hidden = true; $('notaIA').hidden = true;
  const aviso = $('avisoPrueba');
  if (!prueba) { aviso.hidden = true; aviso.replaceChildren(); document.body.classList.remove('modo-prueba'); return; }
  const c = CONJUNTOS_PRUEBA.find(x => x.id === prueba);
  const val = validarPatron(prueba, a);
  aviso.replaceChildren(
    el('b', { textContent: `Estás viendo DATOS DE PRUEBA (${prueba}). ` }),
    document.createTextNode(`${c.descripcion} Son ${a.total} registros de una persona ficticia; no son tuyos y no se guardan. `),
    el('span', { textContent: `Validación del análisis: encontró ${val.filter(v => v.ok).length} de ${val.length} patrones esperados.` }),
    el('ul', {}, ...val.map(v => el('li', { textContent: `${v.ok ? '✔' : '✘'} ${v.criterio}: esperado «${nombreDe(v.esperado)}», obtenido «${v.obtenido ? nombreDe(v.obtenido) : '—'}»` }))));
  aviso.hidden = false;
  document.body.classList.add('modo-prueba');
}

async function pintarPatrones() {
  datos = await NC.patrones();
  if (!$('fuenteDatos').value) pintarDashboard(datos);
  pintarHistorial();
}

function verPrueba(id) {
  if (!id) { if (datos) pintarDashboard(datos); return; }
  const c = CONJUNTOS_PRUEBA.find(x => x.id === id);
  const registros = generarDatosPrueba(id);
  const a = analizarRegistros(registros);
  pintarDashboard({ analisis: a, resumen: resumirRegistros(a), recomendaciones: recomendar(motor.kb, { perfil: c.perfil, analisis: a, limite: 5 }) }, id);
}
$('fuenteDatos').onchange = e => verPrueba(e.target.value);

$('btnPlan').onclick = async () => {
  $('btnPlan').disabled = true;
  try {
    const p = await NC.planPara({ detonantes: elegidos($('planDet')), lugar: $('planLugar').value || null });
    $('plan').textContent = p.texto; $('plan').hidden = false;
  } finally { $('btnPlan').disabled = false; }
};

// ── resumen con IA (si la API está configurada) ──────────
$('btnResumenIA').onclick = async () => {
  $('btnResumenIA').disabled = true; $('msgIA').textContent = 'Escribiendo…';
  try {
    const r = await NC.resumenIA();
    if (r && r.narrativa) { $('resumenIA').textContent = r.narrativa; $('resumenIA').hidden = false; $('notaIA').hidden = false; $('msgIA').textContent = ''; }
    else $('msgIA').textContent = (datos && datos.analisis && datos.analisis.total < 3) ? 'Necesitas al menos 3 registros.' : 'La IA no está disponible ahorita; el resumen de arriba sí está al día.';
  } catch (e) { $('msgIA').textContent = 'No se pudo: ' + (e.message || e); }
  finally { $('btnResumenIA').disabled = false; }
};

// ── registrar ────────────────────────────────────────────
function limpiarFormulario() {
  editando = null;
  $('formRegistro').reset();
  $('rFecha').value = aLocal(new Date());
  $('rFecha').max = aLocal(new Date(Date.now() + 60e3));
  $('tituloRegistro').textContent = 'Registrar una situación';
  $('btnGuardar').textContent = 'Guardar registro';
  $('btnCancelarEd').hidden = true;
}
function irARegistrar(pre = {}) {
  limpiarFormulario();
  if (pre.estrategia) $('rEstrategia').value = pre.estrategia;
  if (pre.estrategia_texto) $('rEstrTexto').value = pre.estrategia_texto.slice(0, 200);
  abrirTab('tabRegistrar');
  $('rFecha').focus();
}
function cargarEnFormulario(r) {
  limpiarFormulario();
  editando = r.id;
  $('rFecha').value = aLocal(r.fecha);
  $('rActividad').value = r.actividad || '';
  $('rLugar').querySelectorAll('input').forEach(i => { i.checked = i.value === r.lugar; });
  $('rDetonantes').querySelectorAll('input').forEach(i => { i.checked = (r.detonantes || []).includes(i.value); });
  $('rRuido').value = r.ruido ?? ''; $('rLuz').value = r.iluminacion ?? '';
  $('rIntensidad').querySelectorAll('input').forEach(i => { i.checked = Number(i.value) === r.intensidad; });
  $('rDespues').querySelectorAll('input').forEach(i => { i.checked = r.intensidad_despues !== null && Number(i.value) === r.intensidad_despues; });
  $('rEstrategia').value = r.estrategia || '';
  $('rEstrTexto').value = r.estrategia_texto || '';
  $('rNotas').value = r.notas || '';
  $('tituloRegistro').textContent = 'Editar registro';
  $('btnGuardar').textContent = 'Guardar cambios';
  $('btnCancelarEd').hidden = false;
  abrirTab('tabRegistrar');
}
$('btnCancelarEd').onclick = () => { limpiarFormulario(); abrirTab('tabHistorial'); };

$('formRegistro').onsubmit = async ev => {
  ev.preventDefault();
  const msg = $('msgRegistro');
  msg.className = ''; msg.textContent = '';
  const lugar = elegido($('rLugar')), intensidad = elegido($('rIntensidad'));
  if (!lugar || !intensidad) { msg.className = 'err'; msg.textContent = !lugar ? 'Elige dónde pasó.' : 'Elige la intensidad del 1 al 10.'; return; }
  const despues = elegido($('rDespues'));
  const r = {
    fecha: new Date($('rFecha').value || Date.now()), lugar, detonantes: elegidos($('rDetonantes')), intensidad: Number(intensidad),
    intensidad_despues: despues === null ? null : Number(despues), estrategia: $('rEstrategia').value || null,
    actividad: $('rActividad').value, estrategia_texto: $('rEstrTexto').value, notas: $('rNotas').value,
    ruido: $('rRuido').value === '' ? null : Number($('rRuido').value), iluminacion: $('rLuz').value === '' ? null : Number($('rLuz').value),
  };
  $('btnGuardar').disabled = true;
  try {
    const eraEdicion = !!editando;
    await NC.guardarRegistro(r, editando);
    msg.className = 'ok'; msg.textContent = eraEdicion ? 'Cambios guardados.' : 'Registro guardado.';
    vibrar('ligera');
    const m = await NC.cargarMotor();
    const recs = recomendar(m.kb, { perfil: datos && datos.perfil, analisis: datos && datos.analisis, contexto: { detonantes: r.detonantes, lugar: r.lugar }, limite: 3 });
    $('recsRegistro').replaceChildren(...recs.map(x => tarjetaRec(x, { conBoton: false })));
    $('trasGuardar').hidden = false;
    limpiarFormulario();
    pintarPatrones();
  } catch (e) { msg.className = 'err'; msg.textContent = NC.errorAmigable ? NC.errorAmigable(e) : String(e.message || e); }
  finally { $('btnGuardar').disabled = false; }
};

// ── historial de registros ───────────────────────────────
function pintarHistorial() {
  const lista = (datos && datos.registros) || [];
  const cuerpo = $('listaRegistros');
  if (!lista.length) { cuerpo.replaceChildren(el('tr', {}, el('td', { colSpan: 6, className: 'vacio', textContent: 'Todavía no hay registros.' }))); return; }
  cuerpo.replaceChildren(...lista.map(r => {
    const editar = el('button', { className: 'btn', type: 'button', textContent: 'Editar' });
    editar.onclick = () => cargarEnFormulario(r);
    const borrar = el('button', { className: 'btn', type: 'button', textContent: 'Borrar' });
    borrar.setAttribute('aria-label', 'Borrar registro del ' + fechaCorta(r.fecha));
    borrar.onclick = async () => {
      if (!confirm('¿Borrar este registro? No se puede deshacer.')) return;
      borrar.disabled = true;
      try { await NC.borrarRegistro(r.id); pintarPatrones(); } catch (e) { borrar.disabled = false; alert('No se pudo borrar: ' + NC.errorAmigable(e)); }
    };
    return el('tr', {},
      el('td', { textContent: fechaCorta(r.fecha) + (r.origen === 'chat' ? ' · chat' : '') }),
      el('td', { textContent: nombreDe(r.lugar) + (r.actividad ? ` (${r.actividad})` : '') }),
      el('td', { textContent: (r.detonantes || []).map(nombreDe).join(', ') || '—' }),
      el('td', { textContent: `${r.intensidad}` + (r.intensidad_despues !== null && r.intensidad_despues !== undefined ? ` → ${r.intensidad_despues}` : '') }),
      el('td', { textContent: (r.estrategia ? NOMBRE_ESTRATEGIA[r.estrategia] : '—') + (r.estrategia_texto ? `: ${r.estrategia_texto}` : '') }),
      el('td', {}, el('div', { className: 'fila', style: 'margin:0;flex-wrap:nowrap' }, editar, borrar)));
  }));
}

// ── perfil ───────────────────────────────────────────────
function pintarPerfil(p) {
  $('pSentidos').replaceChildren(...SENTIDOS.map(([id, nombre, ej]) => {
    const cont = el('div', { className: 'chips' });
    chips(cont, NIVELES_SENTIDO.map((n, i) => [i, n]), { nombre: 's-' + id, tipo: 'radio', seleccion: [p.sentidos && p.sentidos[id] !== undefined ? p.sentidos[id] : ''] });
    cont.dataset.sentido = id;
    cont.setAttribute('role', 'radiogroup'); cont.setAttribute('aria-label', `${nombre}: ${ej}`);
    return el('div', { className: 'campo' }, el('span', { className: 'etiqueta', textContent: `${nombre}` }), el('p', { className: 'ayuda', style: 'margin:-4px 0 6px', textContent: ej }), cont);
  }));
  chips($('pDetonantes'), DETONANTES.filter(d => d[0] !== 'otro').map(([id, n]) => [id, n]), { nombre: 'pd', seleccion: p.detonantes || [] });
  const tipos = TIPOS_ESTRATEGIA.filter(t => t !== 'info' && t !== 'profesional').map(t => [t, NOMBRE_ESTRATEGIA[t]]);
  chips($('pCalman'), tipos, { nombre: 'pc', seleccion: p.calman || [] });
  chips($('pEvitar'), tipos, { nombre: 'pe', seleccion: p.evitar || [] });
  $('pNotas').value = p.notas || '';
}
$('formPerfil').onsubmit = async ev => {
  ev.preventDefault();
  const sentidos = {};
  $('pSentidos').querySelectorAll('[data-sentido]').forEach(c => { const v = elegido(c); if (v !== null) sentidos[c.dataset.sentido] = Number(v); });
  const calman = elegidos($('pCalman')), evitar = elegidos($('pEvitar')).filter(t => !calman.includes(t));
  try {
    await NC.guardarPerfil({ sentidos, detonantes: elegidos($('pDetonantes')), calman, evitar, notas: $('pNotas').value });
    $('msgPerfil').className = 'ok'; $('msgPerfil').textContent = 'Perfil guardado. Las sugerencias ya lo toman en cuenta.';
    pintarPatrones();
  } catch (e) { $('msgPerfil').className = 'err'; $('msgPerfil').textContent = NC.errorAmigable(e); }
};

// ── biblioteca ───────────────────────────────────────────
let mostrarHasta = 30;
function filasBiblioteca() {
  const filas = [];
  for (const item of motor.kb) {
    if (SIN_TEMA.has(item.id)) continue;
    item.respuestas.forEach((t, i) => filas.push({ tema: item.id, titulo: item.titulo, tipo: item.tipos[i], resumen: item.resumenes[i], texto: t }));
    item.seguimiento.forEach((t, i) => filas.push({ tema: item.id, titulo: item.titulo, tipo: item.tipos_seguimiento[i], resumen: '', texto: t }));
  }
  return filas;
}
function pintarBiblioteca() {
  const q = $('bBuscar').value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const tipo = $('bTipo').value, tema = $('bTema').value;
  const recomendados = new Set(((datos && datos.recomendaciones) || []).map(r => r.texto));
  let filas = filasBiblioteca().filter(f => (!tipo || f.tipo === tipo) && (!tema || f.tema === tema) &&
    (!q || (f.texto + ' ' + f.titulo).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)));
  filas.sort((a, b) => Number(recomendados.has(b.texto)) - Number(recomendados.has(a.texto)));
  $('bCuenta').textContent = `${filas.length} estrategia${filas.length === 1 ? '' : 's'}`;
  $('biblioteca').replaceChildren(...filas.slice(0, mostrarHasta).map(f => tarjetaRec({ ...f, nombreTipo: NOMBRE_ESTRATEGIA[f.tipo], resumen: f.resumen || f.titulo,
    razon: recomendados.has(f.texto) ? 'recomendada para ti' : `tema: ${f.titulo}` })));
  $('bMas').hidden = filas.length <= mostrarHasta;
}
['bBuscar', 'bTipo', 'bTema'].forEach(id => { $(id).addEventListener('input', () => { mostrarHasta = 30; pintarBiblioteca(); }); });
$('bMas').onclick = () => { mostrarHasta += 30; pintarBiblioteca(); };

/** Sello de revisión de la biblioteca (lo genera npm run revisar:biblioteca). */
async function pintarRevision() {
  try {
    const r = await (await fetch('revision-biblioteca.json', { cache: 'no-cache' })).json();
    const fecha = new Date(r.fecha + 'T12:00:00').toLocaleDateString('es-MX', { dateStyle: 'long' });
    $('bRevisionTit').textContent = `Biblioteca revisada el ${fecha}: ${r.estrategias} estrategias en ${r.temas} temas · ${r.criterios_cumplidos} de ${r.criterios_total} criterios de calidad y seguridad`;
    $('bRevisionLista').replaceChildren(...r.criterios.map(c => el('li', { textContent: `${c.cumple ? '✔' : '✘'} ${c.nombre}` })));
    $('bRevision').hidden = false;
  } catch (e) { /* sin sello: la biblioteca se muestra igual */ }
}

// ── compartir, exportar y recordatorio (en la app usan el celular; en la web, descarga/portapapeles) ──
const hoy = () => new Date().toISOString().slice(0, 10);
$('btnCompartirResumen').onclick = async () => {
  if (!datos) return;
  const ia = $('resumenIA').hidden ? '' : '\n\n' + $('resumenIA').textContent;
  const texto = `Mi resumen de NeuroCalma (${new Date().toLocaleDateString('es-MX', { dateStyle: 'long' })})\n\n${datos.resumen}${ia}\n\nRegistros: ${datos.analisis.total}. Es un apoyo para platicarlo, no un diagnóstico.`;
  try {
    const r = await compartirTexto('Mi resumen de NeuroCalma', texto);
    $('msgCompartir').textContent = r === 'copiado' ? 'Copiado. Pégalo donde quieras.' : r === 'cancelado' ? '' : 'Listo.';
  } catch (e) { $('msgCompartir').textContent = 'No se pudo compartir en este navegador.'; }
};
$('btnExportar').onclick = async () => {
  const lista = (datos && datos.registros) || [];
  if (!lista.length) { $('msgExportar').textContent = 'Todavía no hay registros.'; return; }
  $('btnExportar').disabled = true;
  try {
    const r = await compartirArchivo(`neurocalma-registros-${hoy()}.csv`, aCSV(lista));
    $('msgExportar').textContent = r === 'cancelado' ? '' : `${lista.length} registro${lista.length === 1 ? '' : 's'} exportado${lista.length === 1 ? '' : 's'}.`;
  } catch (e) { $('msgExportar').textContent = 'No se pudo exportar: ' + (e.message || e); }
  finally { $('btnExportar').disabled = false; }
};
function pintarRecordatorio() {
  const fila = $('filaRecordatorio'), msg = $('msgRecordatorio');
  if (!recordatoriosDisponibles()) {
    fila.hidden = true;
    msg.textContent = esNativo() ? 'Esta versión de la app no tiene recordatorios.' : 'Disponible en la app para Android y iPhone.';
    return;
  }
  fila.hidden = false;
  const g = recordatorioGuardado();
  const p = n => String(n).padStart(2, '0');
  if (g) $('horaRecordatorio').value = `${p(g.hora)}:${p(g.minuto)}`;
  $('btnRecordatorio').textContent = g ? 'Cambiar hora' : 'Activar';
  $('btnQuitarRecordatorio').hidden = !g;
  msg.textContent = g ? `Activo todos los días a las ${p(g.hora)}:${p(g.minuto)}.` : 'Apagado.';
}
$('btnRecordatorio').onclick = async () => {
  $('btnRecordatorio').disabled = true;
  try { await programarRecordatorio($('horaRecordatorio').value); vibrar('ligera'); pintarRecordatorio(); }
  catch (e) { $('msgRecordatorio').textContent = e.message || String(e); }
  finally { $('btnRecordatorio').disabled = false; }
};
$('btnQuitarRecordatorio').onclick = async () => { await cancelarRecordatorio(); pintarRecordatorio(); };
pintarRecordatorio();

// ── pestañas, baja estimulación y arranque ───────────────
function abrirTab(id) {
  document.querySelectorAll('nav.tabs button').forEach(x => {
    const sel = x.dataset.tab === id;
    x.setAttribute('aria-selected', String(sel)); x.tabIndex = sel ? 0 : -1;   // foco itinerante: Tab entra a la pestaña activa
    $(x.dataset.tab).hidden = !sel;
  });
  if (id === 'tabBiblioteca') pintarBiblioteca();
}
// Pestañas accesibles con teclado (patrón ARIA): flechas, Inicio y Fin cambian de pestaña.
const pestanas = [...document.querySelectorAll('nav.tabs button')];
pestanas.forEach((b, i) => {
  b.id = b.id || 'pest-' + b.dataset.tab;
  b.setAttribute('aria-controls', b.dataset.tab);
  $(b.dataset.tab).setAttribute('role', 'tabpanel'); $(b.dataset.tab).setAttribute('aria-labelledby', b.id);
  b.onclick = () => abrirTab(b.dataset.tab);
  b.onkeydown = e => {
    const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: pestanas.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    const sig = pestanas[(j + pestanas.length) % pestanas.length];
    abrirTab(sig.dataset.tab); sig.focus();
  };
});
abrirTab((pestanas.find(b => b.getAttribute('aria-selected') === 'true') || pestanas[0]).dataset.tab);

function setBaja(on, guardar) {
  document.documentElement.dataset.baja = on ? '1' : '0';
  $('bajaEstimulo').checked = !!on;
  try { localStorage.setItem('nc-baja', on ? '1' : '0'); } catch (e) { /* nada */ }
  if (guardar && NC && NC.usuario) NC.guardarPerfil({ baja_estimulacion: !!on }).catch(() => {});
}
$('bajaEstimulo').onchange = e => setBaja(e.target.checked, true);
try { $('bajaEstimulo').checked = localStorage.getItem('nc-baja') === '1'; } catch (e) { /* nada */ }

// #registrar, #patrones, #registros, #perfil, #estrategias (accesos directos, notificaciones y enlaces)
const HASH_TAB = { registrar: 'tabRegistrar', patrones: 'tabPatrones', registros: 'tabHistorial', perfil: 'tabPerfil', estrategias: 'tabBiblioteca' };
function abrirDesdeHash() {
  const id = HASH_TAB[location.hash.slice(1)];
  if (!id || $('vistaEspacio').hidden) return;
  if (id === 'tabRegistrar') irARegistrar(); else abrirTab(id);
}
window.addEventListener('hashchange', abrirDesdeHash);
// Al volver a la app (pudo haber registros nuevos desde el chat u otro dispositivo)
let ultimaRecarga = Date.now();
window.addEventListener('nc-reanudar', () => {
  pintarRecordatorio();
  if (!NC || !NC.usuario || $('vistaEspacio').hidden || Date.now() - ultimaRecarga < 60e3) return;
  ultimaRecarga = Date.now();
  NC.registros({ recargar: true }).then(() => pintarPatrones()).catch(() => {});
});

async function iniciar() {
  NC = await listo;
  motor = await NC.cargarMotor();
  // opciones fijas
  chips($('rLugar'), LUGARES_REGISTRO, { nombre: 'lugar', tipo: 'radio' });
  chips($('rDetonantes'), DETONANTES.map(([id, n]) => [id, n]), { nombre: 'det' });
  escala($('rIntensidad'), 'int', 1, 10);
  escala($('rDespues'), 'desp', 0, 10);
  $('rEstrategia').replaceChildren(el('option', { value: '', textContent: 'No usé ninguna' }), ...TIPOS_ESTRATEGIA.filter(t => t !== 'info').map(t => el('option', { value: t, textContent: NOMBRE_ESTRATEGIA[t] })));
  chips($('planDet'), DETONANTES.filter(d => d[0] !== 'otro').map(([id, n]) => [id, n]), { nombre: 'plan' });
  $('planLugar').replaceChildren(el('option', { value: '', textContent: 'Cualquier lugar' }), ...LUGARES_REGISTRO.map(([id, n]) => el('option', { value: id, textContent: n })));
  $('fuenteDatos').append(...CONJUNTOS_PRUEBA.map(c => el('option', { value: c.id, textContent: `${c.nombre} (datos de prueba)` })));
  $('bTipo').replaceChildren(el('option', { value: '', textContent: 'Todos los tipos' }), ...TIPOS_ESTRATEGIA.map(t => el('option', { value: t, textContent: NOMBRE_ESTRATEGIA[t] })));
  $('bTema').replaceChildren(el('option', { value: '', textContent: 'Todos los temas' }), ...motor.kb.filter(i => !SIN_TEMA.has(i.id)).map(i => el('option', { value: i.id, textContent: i.titulo })));
  limpiarFormulario();
  pintarRevision();
  NC.onEstado(async e => {
    if (e.tipo !== 'dentro') { mostrar('vistaSinSesion'); return; }
    mostrar('vistaCargando');
    const p = await NC.perfilSensorial();
    if (p.baja_estimulacion === true && !$('bajaEstimulo').checked) setBaja(true, false);
    pintarPerfil(p);
    await pintarPatrones();
    mostrar('vistaEspacio');
    abrirDesdeHash();
    $('filaIA').hidden = !!$('fuenteDatos').value || !(NC.ia && NC.ia.disponible());
  });
}
iniciar().catch(e => { console.error(e); $('vistaCargando').textContent = 'No se pudo cargar: ' + (e.message || e); });
