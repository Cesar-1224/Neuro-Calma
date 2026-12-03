/*
 * NeuroCalma v5.6 — «Respuesta mejorada».
 *
 * Dos maneras de responder:
 *   normal   → solo el motor local (memoria cargada: base de conocimiento, aprendizaje y lo que sabe de la persona).
 *              Funciona sin internet y no manda nada fuera del celular/navegador.
 *   mejorada → el motor local responde primero (borrador) y la API lo mejora con IA (OpenAI, con respaldo).
 *              Si la API falla o tarda, se queda la respuesta del motor local.
 *
 * Este archivo no usa Firebase ni red: arma el contexto que se manda y une la respuesta de la IA
 * con la del motor (así se puede probar en Node).
 */

export const MODOS = ['normal', 'mejorada'];
export const MODO_PREDETERMINADO = 'normal';

/** Respuestas que el motor local maneja con datos o estados propios: no pasan por la IA. */
export const SIN_MEJORAR = new Set(['crisis', 'peligro', 'riesgo_check', 'riesgo_no', 'registrar', 'registrar_no', 'mis_patrones',
  'escala', 'quien_soy', 'plan', 'cierre', 'repetido', 'estilo']);
/** Cuando el motor local no entendió: la IA responde directamente (no hay tema que conservar). */
export const NO_ENTENDIO = new Set(['sin_topico', 'aclarar', 'fuera']);

const SENTIDOS = { auditivo: 'sonidos', visual: 'luz', tactil: 'texturas', olfativo: 'olores', gustativo: 'sabores',
  vestibular: 'movimiento', propioceptivo: 'presión', interoceptivo: 'señales del cuerpo' };

const anonimizar = (t, max) => String(t || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[correo]')
  .replace(/\+?\d[\d\s().-]{6,}\d/g, '[número]').replace(/[ \t]+/g, ' ').trim().slice(0, max);

export function normalizarModo(m) { return MODOS.includes(m) ? m : MODO_PREDETERMINADO; }

/** ¿Esta respuesta del motor se puede mejorar con IA? */
export function debeMejorar(r) {
  if (!r || r.es_crisis) return false;
  if (SIN_MEJORAR.has(r.intencion)) return false;
  // Si el motor dejó una pregunta pendiente (medir del 1 al 10, otro tema, el plan) y no la separó como cierre,
  // no se toca: la siguiente respuesta depende de esa pregunta exacta.
  if ((r.pide_escala || r.pendiente) && !r.cierre) return false;
  return true;
}

/** Texto del motor sin la pregunta final (la app la vuelve a poner después de la IA). */
export function borradorDe(r) {
  const t = String((r && r.respuesta) || '');
  const c = r && r.cierre ? String(r.cierre).trim() : '';
  if (c && t.trimEnd().endsWith(c)) return t.trimEnd().slice(0, -c.length).trim();
  return t.trim();
}

/**
 * Estrategias de la base de conocimiento para dar amplitud a la IA: otras respuestas y consejos del mismo tema
 * que la persona no ha visto, primero los de los tipos que le funcionan o la calman.
 */
export function estrategiasPara(item, r, { memoria = null, perfil = null, maximo = 3 } = {}) {
  if (!item) return [];
  const vistos = (memoria && memoria.temas && memoria.temas[item.id]) || {};
  const rVistos = new Set([...(vistos.vistos || []), r && r.respuesta_idx].filter(Number.isInteger));
  const sVistos = new Set([...(vistos.svistos || []), r && r.seguimiento_idx].filter(Number.isInteger));
  const noSirve = (memoria && memoria.no_utiles && memoria.no_utiles[item.id]) || {};
  const nR = new Set(noSirve.r || []), nS = new Set(noSirve.s || []);
  const favoritos = new Set([...((perfil && perfil.calman) || []),
    ...Object.entries((memoria && memoria.estrategias) || {}).filter(([, v]) => v >= 2).map(([t]) => t)]);
  const evitar = new Set((perfil && perfil.evitar) || []);
  const cand = [];
  (item.respuestas || []).forEach((texto, i) => {
    if (rVistos.has(i) || nR.has(i)) return;
    cand.push({ tipo: item.tipos[i], resumen: item.resumenes[i] || '', texto });
  });
  (item.seguimiento || []).forEach((texto, i) => {
    if (sVistos.has(i) || nS.has(i)) return;
    cand.push({ tipo: item.tipos_seguimiento[i], resumen: '', texto });
  });
  const puntaje = c => (favoritos.has(c.tipo) ? 2 : 0) - (evitar.has(c.tipo) ? 3 : 0) - (c.tipo === 'profesional' ? 1 : 0)
    + (c.tipo !== (r && item.tipos[r.respuesta_idx]) ? 0.5 : 0);   // otro tipo de ayuda = más variedad
  return cand.map((c, k) => ({ c, k, p: puntaje(c) })).sort((a, b) => b.p - a.p || a.k - b.k)
    .slice(0, maximo).map(({ c }) => ({ resumen: c.resumen, texto: String(c.texto).slice(0, 500) }));
}

/** Contexto que se manda a la API (sin nombre, correo ni teléfono; sin notas del perfil). */
export function contextoMejorada(motor, r, analisis = {}, { memoria = null, perfil = null } = {}) {
  const item = r && r.item_id ? motor.item(r.item_id) : null;
  const titulo = id => { const t = motor.item(id); return t ? t.titulo : null; };
  const utiles = (item && memoria && memoria.utiles && memoria.utiles[item.id]) || {};
  const noUtiles = (item && memoria && memoria.no_utiles && memoria.no_utiles[item.id]) || {};
  const resumenes = idxs => (idxs || []).map(i => item && item.resumenes[i]).filter(Boolean).slice(-3);
  const temasPrevios = Object.entries((memoria && memoria.temas) || {})
    .filter(([id]) => !item || id !== item.id).sort((a, b) => (b[1].ultima || 0) - (a[1].ultima || 0))
    .slice(0, 5).map(([id]) => titulo(id)).filter(Boolean);
  return {
    borrador: anonimizar(borradorDe(r), 1500),
    intencion: r.intencion || '',
    tema: item ? item.titulo : '',
    tipo_estrategia: item && Number.isInteger(r.respuesta_idx) ? item.tipos[r.respuesta_idx] : '',
    intensidad: analisis.intensidad || null,
    emocion: analisis.emocion || '',
    lugar: analisis.lugar ? analisis.lugar.nombre : '',
    estrategias: estrategiasPara(item, r, { memoria, perfil }),
    perfil: {
      estilo: (memoria && memoria.perfil && memoria.perfil.estilo) || 'normal',
      sensible_a: Object.entries((perfil && perfil.sentidos) || {}).filter(([, v]) => v >= 3).map(([k]) => SENTIDOS[k] || k),
      le_calman: ((perfil && perfil.calman) || []).slice(0, 6),
    },
    memoria: { le_sirvio: resumenes(utiles.r), no_le_sirvio: resumenes(noUtiles.r), temas_previos: temasPrevios },
    con_cierre: !!(r && r.cierre),
  };
}

/** Une la respuesta de la API con la del motor. Devuelve true si se usó la de la IA. */
export function unirMejorada(r, ia) {
  if (!ia || typeof ia.respuesta !== 'string' || ia.respuesta.trim().length < 20) return false;
  const esCrisis = ia.tipo === 'crisis' || ia.tipo === 'peligro';
  if (esCrisis) {
    Object.assign(r, { respuesta: ia.respuesta.slice(0, 2000), intencion: 'crisis', es_crisis: true, item_id: null, respuesta_idx: null,
      seguimiento_idx: null, pendiente: null, pide_escala: null, ofrece_completa: false, confianza: 0.9, dentro_tema: false });
    return true;
  }
  const noEntendio = NO_ENTENDIO.has(r.intencion);
  const cierre = r.cierre ? '\n\n' + String(r.cierre).trim() : '';
  r.respuesta = (ia.respuesta.trim().slice(0, 1800) + cierre).trim();
  r.origen = 'mejorada';
  r.proveedor = ia.proveedor || null;
  r.ofrece_completa = false;   // la IA ya da la versión completa
  if (noEntendio) Object.assign(r, { intencion: 'ia', item_id: null, respuesta_idx: null, seguimiento_idx: null, pendiente: null, confianza: 0.6, dentro_tema: true });
  return true;
}
