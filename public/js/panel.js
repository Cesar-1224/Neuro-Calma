/*
 * NeuroCalma — panel de aprendizaje (panel.html). Solo para cuentas en admins/{uid}.
 * Muestra lo que el asistente no entendió, cómo califican cada respuesta y el vocabulario aprendido.
 */
import { MotorInteligente, normalizar, MIN_VOCAB_GLOBAL, PRIOR_SIN_VALORAR, PESO_PRIOR, NOMBRE_TIPO } from './motor.js';
import { AREAS } from './comentarios.js';

const $ = id => document.getElementById(id);
const VISTAS = ['vistaCargando', 'vistaAcceso', 'vistaNoAdmin', 'vistaPanel'];
const mostrar = id => VISTAS.forEach(v => { $(v).hidden = v !== id; });
const el = (tag, props = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), props); e.append(...hijos); return e; };
const fecha = iso => new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' });

let NC = null;
let motor = null;
let datos = { sug: [], apr: {}, voc: {}, com: [] };

const listo = new Promise(r => {
  if (window.NeuroCalma) r(window.NeuroCalma);
  else window.addEventListener('neurocalma-listo', () => r(window.NeuroCalma), { once: true });
});

async function iniciar() {
  NC = await listo;
  const r = await fetch('base_conocimiento.json', { cache: 'no-cache' });
  motor = new MotorInteligente(await r.json());
  NC.onEstado(async e => {
    $('salir').hidden = e.tipo !== 'dentro';
    if (e.tipo !== 'dentro') { $('yo').textContent = ''; mostrar(e.tipo === 'verificar' ? 'vistaNoAdmin' : 'vistaAcceso'); return; }
    $('yo').textContent = e.usuario.email || e.usuario.nombre;
    mostrar('vistaCargando');
    if (!(await NC.admin.esAdmin())) { $('uid').textContent = e.usuario.uid; mostrar('vistaNoAdmin'); return; }
    await cargar();
    mostrar('vistaPanel');
  });
}

async function cargar() {
  const [sug, apr, voc, com] = await Promise.all([NC.admin.sugerencias(500), NC.admin.aprendizaje(), NC.admin.vocabulario(),
    NC.admin.comentarios ? NC.admin.comentarios(1000).catch(() => []) : []]);
  datos = { sug, apr, voc, com };
  // Indicadores
  let votos = 0;
  for (const d of Object.values(apr)) for (const [k, v] of Object.entries(d)) if (/^t(s?)\d+$/.test(k)) votos += Number(v) || 0;
  $('kSug').textContent = sug.length;
  $('kVal').textContent = votos;
  $('kTemas').textContent = Object.keys(apr).length;
  $('kVoc').textContent = Object.values(voc).reduce((n, t) => n + Object.values(t || {}).filter(c => c >= MIN_VOCAB_GLOBAL).length, 0);
  // Temas en el filtro
  const sel = $('temaResp');
  sel.replaceChildren(el('option', { value: '', textContent: 'Todos los temas' }),
    ...motor.kb.map(i => el('option', { value: i.id, textContent: i.titulo })));
  pintarSugerencias();
  pintarRespuestas();
  pintarVocabulario();
  pintarComentarios();
}

// ── sin respuesta ────────────────────────────────────────
let seleccion = new Set();
function grupos() {
  const g = new Map();
  for (const s of datos.sug) {
    const k = normalizar(s.texto);
    const x = g.get(k) || { texto: s.texto, ids: [], ultima: s.creado_en };
    x.ids.push(s.id);
    if (s.creado_en > x.ultima) x.ultima = s.creado_en;
    g.set(k, x);
  }
  return [...g.values()].sort((a, b) => b.ids.length - a.ids.length || (b.ultima > a.ultima ? 1 : -1));
}
function pintarSugerencias() {
  const cuerpo = $('listaSug');
  const lista = grupos();
  seleccion = new Set([...seleccion].filter(id => datos.sug.some(s => s.id === id)));
  if (!lista.length) { cuerpo.replaceChildren(el('tr', {}, el('td', { colSpan: 5, className: 'vacio', textContent: '¡Nada pendiente! 🎉' }))); return; }
  cuerpo.replaceChildren(...lista.map(g => {
    const caja = el('input', { type: 'checkbox', checked: g.ids.every(id => seleccion.has(id)) });
    caja.setAttribute('aria-label', 'Seleccionar: ' + g.texto);
    caja.onchange = () => { g.ids.forEach(id => (caja.checked ? seleccion.add(id) : seleccion.delete(id))); $('borrarSug').disabled = !seleccion.size; };
    const an = motor.analizar(g.texto);
    const hoy = an.item ? an.item.titulo + (an.tipo === 'aclarar' ? ' (preguntaría)' : '') : (an.tipo === 'sin_topico' ? 'todavía no entiende' : an.tipo);
    return el('tr', {}, el('td', {}, caja), el('td', { textContent: g.texto }), el('td', { className: 'num', textContent: g.ids.length }),
      el('td', {}, el('span', { className: 'etq', textContent: hoy })), el('td', { className: 'opc', textContent: fecha(g.ultima) }));
  }));
  $('borrarSug').disabled = !seleccion.size;
}
$('todasSug').onchange = e => { seleccion = e.target.checked ? new Set(datos.sug.map(s => s.id)) : new Set(); pintarSugerencias(); };
$('copiarSug').onclick = async () => {
  const txt = grupos().map(g => `${g.ids.length}× ${g.texto}`).join('\n');
  try { await navigator.clipboard.writeText(txt); $('copiarSug').textContent = '¡Copiado!'; setTimeout(() => { $('copiarSug').textContent = 'Copiar todas'; }, 1500); }
  catch (e) { prompt('Copia el texto:', txt); }
};
$('borrarSug').onclick = async () => {
  if (!seleccion.size || !confirm(`¿Borrar ${seleccion.size} pregunta(s)? No se puede deshacer.`)) return;
  $('borrarSug').disabled = true;
  try { await NC.admin.borrarSugerencias([...seleccion]); datos.sug = datos.sug.filter(s => !seleccion.has(s.id)); seleccion.clear(); $('todasSug').checked = false; $('kSug').textContent = datos.sug.length; pintarSugerencias(); }
  catch (e) { alert('No se pudo borrar: ' + NC.errorAmigable(e)); $('borrarSug').disabled = false; }
};

// ── respuestas ───────────────────────────────────────────
function filasRespuestas() {
  const filas = [];
  for (const item of motor.kb) {
    const a = datos.apr[item.id] || {};
    item.respuestas.forEach((t, i) => filas.push({ item, texto: t, tipo: item.tipos[i] || '', s: Number(a['s' + i] || 0), n: Number(a['t' + i] || 0), clave: 'R' + i }));
    item.seguimiento.forEach((t, i) => filas.push({ item, texto: t, tipo: item.tipos_seguimiento[i] || '', s: Number(a['ss' + i] || 0), n: Number(a['ts' + i] || 0), clave: 'S' + i }));
  }
  return filas;
}
function pintarRespuestas() {
  const orden = $('ordenResp').value;
  const tema = $('temaResp').value;
  const min = $('minVotos').checked ? 2 : 1;
  const bayes = f => (f.s + PRIOR_SIN_VALORAR * PESO_PRIOR) / (f.n + PESO_PRIOR);
  let filas = filasRespuestas().filter(f => f.n >= min && (!tema || f.item.id === tema));
  filas.sort(orden === 'mejor' ? (a, b) => bayes(b) - bayes(a) : orden === 'votos' ? (a, b) => b.n - a.n : (a, b) => bayes(a) - bayes(b));
  const cuerpo = $('listaResp');
  if (!filas.length) { cuerpo.replaceChildren(el('tr', {}, el('td', { colSpan: 5, className: 'vacio', textContent: 'Todavía no hay valoraciones suficientes. Conforme la gente use los botones «Me sirvió / No me sirvió», aparecerán aquí.' }))); return; }
  cuerpo.replaceChildren(...filas.slice(0, 200).map(f => {
    const prom = f.s / f.n;
    return el('tr', {}, el('td', {}, el('span', { className: 'etq', textContent: f.item.titulo + ' · ' + f.clave })),
      el('td', {}, el('div', { className: 'texto', textContent: f.texto })),
      el('td', { className: 'opc' }, el('span', { className: 'etq', textContent: NOMBRE_TIPO[f.tipo] || f.tipo })),
      el('td', { className: 'num ' + (prom >= 7.5 ? 'bien' : prom < 5.5 ? 'mal' : ''), textContent: prom.toFixed(1) }),
      el('td', { className: 'num', textContent: f.n }));
  }));
}
['ordenResp', 'temaResp', 'minVotos'].forEach(id => { $(id).onchange = pintarRespuestas; });

// ── vocabulario ──────────────────────────────────────────
function pintarVocabulario() {
  const filas = [];
  for (const [palabra, temas] of Object.entries(datos.voc)) for (const [tema, n] of Object.entries(temas || {})) filas.push({ palabra, tema, n: Number(n) || 0 });
  filas.sort((a, b) => b.n - a.n || a.palabra.localeCompare(b.palabra));
  const cuerpo = $('listaVoc');
  if (!filas.length) { cuerpo.replaceChildren(el('tr', {}, el('td', { colSpan: 5, className: 'vacio', textContent: 'Todavía no hay palabras aprendidas.' }))); return; }
  cuerpo.replaceChildren(...filas.map(f => {
    const item = motor.item(f.tema);
    const quitar = el('button', { className: 'btn', type: 'button', textContent: 'Quitar' });
    quitar.onclick = async () => {
      if (!confirm(`¿Quitar «${f.palabra}» del vocabulario compartido?`)) return;
      quitar.disabled = true;
      try { await NC.admin.quitarPalabra(f.palabra); delete datos.voc[f.palabra]; pintarVocabulario(); }
      catch (e) { alert('No se pudo quitar: ' + NC.errorAmigable(e)); quitar.disabled = false; }
    };
    return el('tr', {}, el('td', { textContent: f.palabra }), el('td', { textContent: item ? item.titulo : f.tema }), el('td', { className: 'num', textContent: f.n }),
      el('td', {}, el('span', { className: f.n >= MIN_VOCAB_GLOBAL ? 'bien' : 'etq', textContent: f.n >= MIN_VOCAB_GLOBAL ? 'activa' : `faltan ${MIN_VOCAB_GLOBAL - f.n}` })),
      el('td', {}, quitar));
  }));
}

// ── probar el motor (no guarda nada) ─────────────────────
let prueba = [];
$('formProbar').onsubmit = ev => {
  ev.preventDefault();
  const texto = $('txtProbar').value.trim();
  if (!texto) return;
  const ctx = { historial: prueba.slice(-60), memoria: null, nombre: '', azar: Math.random, vocabulario: {} };
  const an = motor.analizar(texto, ctx);
  const tema = (an.item && an.item.id) || an.temaId;
  const r = motor.responder(texto, an, tema ? datos.apr[tema] || null : null, ctx);
  const n = prueba.length;
  prueba.push({ id: 'p' + n, rol: 'usuario', contenido: texto },
    { id: 'p' + (n + 1), rol: 'asistente', contenido: r.respuesta, item_id: r.item_id, respuesta_idx: r.respuesta_idx, seguimiento_idx: r.seguimiento_idx,
      pendiente: r.pendiente, ofrece_completa: r.ofrece_completa, intencion: r.intencion, pide_escala: r.pide_escala, escala: r.escala });
  const razon = el('ul', { className: 'razon' }, ...motor.explicar(an, r).map(t => el('li', { textContent: t })));
  $('charlaProbar').append(el('div', { className: 'burbuja yo', textContent: texto }), el('div', { className: 'burbuja', textContent: r.respuesta }, razon));
  $('txtProbar').value = '';
  razon.scrollIntoView({ block: 'nearest' });
};
$('reiniciarProbar').onclick = () => { prueba = []; $('charlaProbar').replaceChildren(); };

// ── pestañas y acceso ────────────────────────────────────
document.querySelectorAll('nav.tabs button').forEach(b => {
  b.onclick = () => {
    document.querySelectorAll('nav.tabs button').forEach(x => { x.setAttribute('aria-selected', String(x === b)); $(x.dataset.tab).hidden = x !== b; });
  };
});
$('btnGoogle').onclick = async () => { $('errAcceso').textContent = ''; try { await NC.entrarConGoogle(); } catch (e) { if (!NC.esCancelacion(e)) $('errAcceso').textContent = NC.errorAmigable(e); } };
$('formAcceso').onsubmit = async ev => {
  ev.preventDefault(); $('errAcceso').textContent = '';
  try { await NC.entrar($('email').value, $('password').value); } catch (e) { $('errAcceso').textContent = NC.errorAmigable(e); }
};
$('salir').onclick = () => NC.salir();

iniciar().catch(e => { console.error(e); mostrar('vistaAcceso'); $('errAcceso').textContent = 'No se pudo cargar el panel: ' + (e.message || e); });

// ── comentarios de la beta ───────────────────────────────
const NOMBRE_AREA = Object.fromEntries(AREAS);
let selCom = new Set();
$('filtroCom').append(...AREAS.map(([id, n]) => el('option', { value: id, textContent: n })));
function pintarComentarios() {
  const porArea = new Map();
  for (const c of datos.com) { const x = porArea.get(c.area) || { n: 0, f: [] }; x.n++; if (Number.isInteger(c.facilidad)) x.f.push(c.facilidad); porArea.set(c.area, x); }
  $('resumenCom').replaceChildren(...(porArea.size ? [...porArea.entries()].sort((a, b) => b[1].n - a[1].n).map(([a, x]) => el('tr', {},
    el('td', { textContent: NOMBRE_AREA[a] || a }), el('td', { className: 'num', textContent: x.n }),
    el('td', { className: 'num', textContent: x.f.length ? (x.f.reduce((s, v) => s + v, 0) / x.f.length).toFixed(1) : '—' }))) : [el('tr', {}, el('td', { colSpan: 3, className: 'vacio', textContent: 'Todavía no hay comentarios.' }))]));
  const filtro = $('filtroCom').value;
  const lista = datos.com.filter(c => !filtro || c.area === filtro);
  selCom = new Set([...selCom].filter(id => datos.com.some(c => c.id === id)));
  $('listaCom').replaceChildren(...lista.map(c => {
    const caja = el('input', { type: 'checkbox', checked: selCom.has(c.id) });
    caja.setAttribute('aria-label', 'Seleccionar comentario: ' + c.texto.slice(0, 60));
    caja.onchange = () => { caja.checked ? selCom.add(c.id) : selCom.delete(c.id); $('borrarCom').disabled = !selCom.size; };
    const p = c.prefs || {};
    return el('tr', {}, el('td', {}, caja), el('td', { textContent: c.creado_en ? fecha(c.creado_en) : '—' }), el('td', {}, el('span', { className: 'etq', textContent: NOMBRE_AREA[c.area] || c.area })),
      el('td', { className: 'num', textContent: c.facilidad ?? '—' }), el('td', { textContent: c.texto }),
      el('td', { className: 'opc', textContent: `${c.pagina} · ${c.plataforma} · ${c.ancho}px · v${c.version}` }),
      el('td', { className: 'opc', textContent: `${p.tema}, letra ${p.letra}px${p.baja ? ', baja estimulación' : ''}${p.movimiento ? ', movimiento reducido' : ''}, ${p.modo}` }));
  }));
  $('borrarCom').disabled = !selCom.size;
}
$('filtroCom').onchange = pintarComentarios;
const celdaCSV = v => { let t = String(v ?? ''); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return /[",\n;]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
$('csvCom').onclick = () => {
  const filas = [['fecha', 'area', 'facilidad', 'comentario', 'pantalla', 'plataforma', 'ancho', 'tema', 'letra', 'baja_estimulacion', 'movimiento_reducido', 'modo_respuesta', 'version'],
    ...datos.com.map(c => [c.creado_en, c.area, c.facilidad ?? '', c.texto, c.pagina, c.plataforma, c.ancho, c.prefs?.tema, c.prefs?.letra, c.prefs?.baja, c.prefs?.movimiento, c.prefs?.modo, c.version])];
  const blob = new Blob(['\ufeff' + filas.map(f => f.map(celdaCSV).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = el('a', { href: URL.createObjectURL(blob), download: `comentarios-beta-${new Date().toISOString().slice(0, 10)}.csv` });
  document.body.append(a); a.click(); a.remove();
};
$('borrarCom').onclick = async () => {
  if (!selCom.size || !confirm(`¿Borrar ${selCom.size} comentario(s)? No se puede deshacer.`)) return;
  $('borrarCom').disabled = true;
  try { await NC.admin.borrarComentarios([...selCom]); datos.com = datos.com.filter(c => !selCom.has(c.id)); selCom.clear(); pintarComentarios(); }
  catch (e) { alert('No se pudo borrar: ' + NC.errorAmigable(e)); $('borrarCom').disabled = false; }
};
