/*
 * NeuroCalma — memoria del asistente por persona (lógica pura, sin Firebase).
 *
 * usuarios/{uid}/memoria/resumen = {
 *   version: 5,
 *   temas: { item_id: { veces, ultima, idx, conv, vistos: [idx], svistos: [idx] } },   // máx. 60 temas
 *   ultimo: { item_id, conv, msg, r, s, fecha },          // lo último con contenido (para «me sirvió» en otra conversación)
 *   perfil: { apodo?, estilo?: 'corto'|'detallado' },
 *   utiles:    { item_id: { r: [idx], s: [idx] } },        // lo que le sirvió
 *   no_utiles: { item_id: { r: [idx], s: [idx] } },        // lo que no le sirvió
 *   estrategias: { tipo: puntaje },                        // −5 a 5 por tipo (respiración, movimiento, presión…)
 *   aprendidas: { palabra: item_id },                      // vocabulario que aprendió de esta persona (máx. 100)
 * }
 *
 * aplicar() recibe la memoria actual y la respuesta del motor y devuelve la memoria nueva y
 * los cambios a guardar (para un set con merge). Todo con números simples (fechas en milisegundos).
 */

export const VERSION_MEMORIA = 5;
export const MAX_TEMAS = 60;
export const MAX_APRENDIDAS = 100;
const TEMAS_SIN_MEMORIA = new Set(['saludo_inicial', 'como_estas']);
const TIPOS = new Set(['respiracion', 'movimiento', 'presion', 'sensorial', 'presente', 'pensamiento', 'expresion',
  'social', 'planeacion', 'descanso', 'autocompasion', 'profesional', 'info']);

const aMs = v => (v && typeof v.toMillis === 'function' ? v.toMillis() : typeof v === 'number' ? v : (Date.parse(v) || 0));
const lista = v => (Array.isArray(v) ? v.filter(Number.isInteger).slice(-20) : []);
const listas = v => {
  const o = {};
  for (const [id, x] of Object.entries(v || {})) o[id] = { r: lista(x && x.r), s: lista(x && x.s) };
  return o;
};

export function memoriaVacia() {
  return { version: VERSION_MEMORIA, temas: {}, ultimo: null, perfil: {}, utiles: {}, no_utiles: {}, estrategias: {}, aprendidas: {} };
}

/**
 * Convierte el documento guardado en la memoria de trabajo. Si viene de una versión anterior del contenido
 * (las respuestas cambiaron de lugar), se conservan los temas, el apodo y el estilo, pero se olvidan los índices.
 * Devuelve { mem, migrar } — migrar = cambios a guardar para dejar el documento al día (o null).
 */
export function desdeDocumento(datos) {
  const d = datos || {};
  const mem = memoriaVacia();
  const vieja = Number(d.version || 1) < VERSION_MEMORIA;
  for (const [id, t] of Object.entries(d.temas || {})) {
    mem.temas[id] = { veces: Number(t.veces) || 0, ultima: aMs(t.ultima), conv: t.conv || null,
      idx: vieja ? null : (Number.isInteger(t.idx) ? t.idx : null),
      vistos: vieja ? [] : lista(t.vistos).slice(-4), svistos: vieja ? [] : lista(t.svistos).slice(-4) };
  }
  mem.perfil = {};
  if (d.perfil && typeof d.perfil.apodo === 'string') mem.perfil.apodo = d.perfil.apodo.slice(0, 20);
  if (d.perfil && ['corto', 'detallado'].includes(d.perfil.estilo)) mem.perfil.estilo = d.perfil.estilo;
  if (!vieja) {
    mem.ultimo = d.ultimo ? { ...d.ultimo, fecha: aMs(d.ultimo.fecha) } : null;
    mem.utiles = listas(d.utiles);
    mem.no_utiles = listas(d.no_utiles);
    for (const [t, v] of Object.entries(d.estrategias || {})) if (TIPOS.has(t) && Number.isFinite(Number(v))) mem.estrategias[t] = Number(v);
    for (const [p, t] of Object.entries(d.aprendidas || {})) if (typeof t === 'string') mem.aprendidas[p] = t;
  } else if (d.ultimo && d.ultimo.item_id) {
    mem.ultimo = { item_id: d.ultimo.item_id, conv: d.ultimo.conv || null, fecha: aMs(d.ultimo.fecha), msg: null, r: null, s: null };
  }
  const migrar = vieja && Object.keys(d).length
    ? { version: VERSION_MEMORIA, temas: mem.temas, ultimo: mem.ultimo, utiles: {}, no_utiles: {}, estrategias: {}, aprendidas: {} }
    : null;
  return { mem, migrar };
}

const agregar = (arr, x, max = 20) => (arr.includes(x) ? arr : [...arr, x].slice(-max));
const quitar = (arr, x) => arr.filter(i => i !== x);
const limitar = v => Math.max(-5, Math.min(5, Math.round(v * 100) / 100));

/**
 * Aplica a la memoria lo que dejó una respuesta del motor.
 * r: salida de motor.responder(); ctx: { conv, msg (id del mensaje del asistente), ahora }.
 * Devuelve { mem, cambios, valoracion, vocabulario } donde:
 *   cambios       objeto para guardar con set(..., { merge: true }) (o { olvidar: true } para borrar todo)
 *   valoracion    { conv, msg, puntos } si hay que sumar al aprendizaje de todas las personas (o null)
 *   vocabulario   [{ palabra, tema }] palabras nuevas para el vocabulario compartido
 */
export function aplicar(memActual, r, ctx = {}) {
  const ahora = ctx.ahora || Date.now();
  const mem = { ...memoriaVacia(), ...structuredClone(memActual || {}) };
  for (const k of ['temas', 'perfil', 'utiles', 'no_utiles', 'estrategias', 'aprendidas']) mem[k] = mem[k] || {};
  const cambios = {};
  const m = (r && r.memoria) || {};

  if (m.olvidar) return { mem: memoriaVacia(), cambios: { olvidar: true }, valoracion: null, vocabulario: [] };

  // Temas hablados (para retomarlos) y lo último con contenido (para «me sirvió» desde otra conversación).
  const conContenido = Number.isInteger(r.respuesta_idx) || Number.isInteger(r.seguimiento_idx);
  if (r.item_id && !TEMAS_SIN_MEMORIA.has(r.item_id) && r.intencion !== 'recordar'
      && (Object.keys(mem.temas).length < MAX_TEMAS || mem.temas[r.item_id])) {
    const previo = mem.temas[r.item_id] || { veces: 0, idx: null, vistos: [], svistos: [] };
    const tema = { ...previo, ultima: ahora, conv: ctx.conv || previo.conv || null };
    if (r.intencion === 'topico' && previo.conv !== ctx.conv) tema.veces = (previo.veces || 0) + 1;
    if (Number.isInteger(r.respuesta_idx)) { tema.idx = r.respuesta_idx; tema.vistos = agregar(quitar(previo.vistos || [], r.respuesta_idx), r.respuesta_idx, 4); }
    if (Number.isInteger(r.seguimiento_idx)) tema.svistos = agregar(quitar(previo.svistos || [], r.seguimiento_idx), r.seguimiento_idx, 4);
    mem.temas[r.item_id] = tema;
    cambios.temas = { [r.item_id]: tema };
    if (conContenido) {
      mem.ultimo = { item_id: r.item_id, conv: ctx.conv || null, msg: ctx.msg || null, r: r.respuesta_idx ?? null, s: r.seguimiento_idx ?? null, fecha: ahora };
      cambios.ultimo = mem.ultimo;
    }
  }

  // Preferencias
  if (m.perfil) {
    const p = {};
    if (typeof m.perfil.apodo === 'string' && m.perfil.apodo.length >= 1 && m.perfil.apodo.length <= 20) p.apodo = m.perfil.apodo;
    if (['corto', 'detallado'].includes(m.perfil.estilo)) p.estilo = m.perfil.estilo;
    if (Object.keys(p).length) { Object.assign(mem.perfil, p); cambios.perfil = p; }
  }

  // Lo que le sirvió y lo que no
  let valoracion = null;
  const fb = m.feedback;
  if (fb && fb.item && (Number.isInteger(fb.r) || Number.isInteger(fb.s))) {
    if (fb.peso !== 'debil') {
      const [suma, resta] = fb.valor > 0 ? ['utiles', 'no_utiles'] : ['no_utiles', 'utiles'];
      const okSuma = Object.keys(mem[suma]).length < MAX_TEMAS || mem[suma][fb.item];
      if (okSuma) {
        const s = mem[suma][fb.item] || { r: [], s: [] };
        if (Number.isInteger(fb.r)) s.r = agregar(s.r, fb.r);
        if (Number.isInteger(fb.s)) s.s = agregar(s.s, fb.s);
        mem[suma][fb.item] = s;
        cambios[suma] = { [fb.item]: s };
        if (mem[resta][fb.item]) {
          const q = mem[resta][fb.item];
          if (Number.isInteger(fb.r)) q.r = quitar(q.r, fb.r);
          if (Number.isInteger(fb.s)) q.s = quitar(q.s, fb.s);
          cambios[resta] = { [fb.item]: q };
        }
      }
    }
    // Perfil de estrategias: aprende qué tipo de ayuda le funciona, en todos los temas.
    if (fb.tipo && TIPOS.has(fb.tipo) && fb.tipo !== 'info') {
      const delta = (fb.valor > 0 ? 1 : -1) * (fb.peso === 'debil' ? 0.34 : 1);
      mem.estrategias[fb.tipo] = limitar((mem.estrategias[fb.tipo] || 0) + delta);
      cambios.estrategias = { [fb.tipo]: mem.estrategias[fb.tipo] };
    }
    // Aprendizaje para todas las personas: fuerte 9 / 3, débil 8 / 5 (en la escala de 1 a 10).
    if (fb.mensaje_id) {
      const puntos = fb.valor > 0 ? (fb.peso === 'debil' ? 8 : 9) : (fb.peso === 'debil' ? 5 : 3);
      valoracion = { conv: fb.conv || ctx.conv || null, msg: fb.mensaje_id, puntos, debil: fb.peso === 'debil' };
    }
  }

  // Vocabulario aprendido
  const vocabulario = [];
  for (const { palabra, tema } of (m.aprende || [])) {
    if (!/^[a-z]{3,20}$/.test(palabra || '') || !tema) continue;
    if (mem.aprendidas[palabra] === tema) continue;
    if (!mem.aprendidas[palabra] && Object.keys(mem.aprendidas).length >= MAX_APRENDIDAS) continue;
    mem.aprendidas[palabra] = tema;
    cambios.aprendidas = { ...(cambios.aprendidas || {}), [palabra]: tema };
    vocabulario.push({ palabra, tema });
  }

  if (Object.keys(cambios).length) cambios.version = VERSION_MEMORIA;
  return { mem, cambios, valoracion, vocabulario };
}

/** Quita de la memoria los temas que solo venían de una conversación borrada. Devuelve los cambios (rutas → null). */
export function olvidarConversacion(mem, convId) {
  const borrar = [];
  for (const [id, t] of Object.entries(mem.temas)) if (t.conv === convId) { borrar.push('temas.' + id); delete mem.temas[id]; }
  if (mem.ultimo && mem.ultimo.conv === convId) { borrar.push('ultimo'); mem.ultimo = null; }
  return borrar;
}
