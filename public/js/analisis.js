/*
 * NeuroCalma — análisis de patrones (minería de datos) y recomendaciones, todo en el dispositivo.
 *
 * Trabaja sobre los registros de situaciones de la persona (usuarios/{uid}/registros) y su perfil sensorial.
 * No usa servicios externos: los cálculos son conteos, promedios y comparaciones que se pueden explicar.
 *
 * - analizarRegistros(): detonantes frecuentes, por lugar, por horario, por día, estrategias vs. resultado,
 *   combinaciones detonante × lugar y tendencia por semana.
 * - resumirRegistros(): resumen en texto de lo anterior (lo usa el dashboard y el chat).
 * - recomendar(): estrategias de la base de conocimiento ordenadas para esa persona, con la razón.
 * - generarPlan(): arma un plan antes / durante / después para una situación concreta.
 */

export const VERSION_ANALISIS = 1;

// ── catálogos ────────────────────────────────────────────
export const SENTIDOS = [
  ['auditivo', 'Oído', 'ruido, voces, sonidos repetitivos'],
  ['visual', 'Vista', 'luz fuerte, parpadeos, desorden visual'],
  ['tactil', 'Tacto', 'texturas, etiquetas, ropa'],
  ['olfativo', 'Olfato', 'perfumes, comida, limpieza'],
  ['gustativo', 'Gusto', 'sabores y texturas al comer'],
  ['vestibular', 'Movimiento y equilibrio', 'mareo, girar, transporte'],
  ['propioceptivo', 'Posición del cuerpo', 'necesidad de presión o de moverse'],
  ['interoceptivo', 'Señales internas', 'hambre, sed, cansancio, ganas de ir al baño'],
];
export const NIVELES_SENTIDO = ['Nada', 'Poco', 'Algo', 'Bastante', 'Mucho'];

export const DETONANTES = [
  ['ruido', 'Ruido', 'auditivo', ['ruido', 'ruidos', 'ruidoso', 'sonido', 'sonidos', 'gritos', 'volumen', 'musica fuerte', 'claxon', 'escandalo']],
  ['luz', 'Luz o brillo', 'visual', ['luz', 'luces', 'brillo', 'foco', 'focos', 'lampara', 'pantalla brillante', 'sol']],
  ['multitud', 'Mucha gente', null, ['gente', 'multitud', 'lleno', 'llena', 'muchas personas', 'apretado', 'fila', 'filas']],
  ['olor', 'Olores', 'olfativo', ['olor', 'olores', 'perfume', 'apesta', 'huele', 'cloro']],
  ['textura', 'Texturas o ropa', 'tactil', ['textura', 'texturas', 'etiqueta', 'ropa', 'tela', 'calcetines', 'pica']],
  ['contacto', 'Contacto físico', 'tactil', ['me tocan', 'tocar', 'abrazo', 'abrazos', 'empujan', 'roce']],
  ['temperatura', 'Calor o frío', 'interoceptivo', ['calor', 'frio', 'temperatura', 'sudar', 'bochorno']],
  ['cambio', 'Cambio de planes', null, ['cambio', 'cambiaron', 'cancelaron', 'imprevisto', 'de ultimo momento', 'sorpresa', 'rutina']],
  ['social', 'Interacción social', null, ['hablar con', 'platicar', 'conversacion', 'socializar', 'exponer', 'presentar', 'reunion', 'juntas']],
  ['exigencia', 'Exigencia o presión', null, ['examen', 'tarea', 'entrega', 'presion', 'jefe', 'pendientes', 'tiempo limite']],
  ['espera', 'Esperar', null, ['esperar', 'espera', 'tardaron', 'retraso']],
  ['pantallas', 'Pantallas', 'visual', ['pantalla', 'celular', 'redes', 'computadora']],
  ['cansancio', 'Hambre, sueño o cansancio', 'interoceptivo', ['hambre', 'sueno', 'cansancio', 'cansado', 'cansada', 'desvelado', 'desvelada', 'no dormi']],
  ['otro', 'Otro', null, []],
];
export const LUGARES_REGISTRO = [
  ['casa', 'Casa'], ['escuela', 'Escuela'], ['trabajo', 'Trabajo'], ['transporte', 'Transporte'],
  ['publico', 'Tienda o plaza'], ['evento', 'Evento o fiesta'], ['exterior', 'Calle o exterior'], ['otro', 'Otro'],
];
export const FRANJAS = [['madrugada', 'Madrugada (0–6 h)', 0, 6], ['manana', 'Mañana (6–12 h)', 6, 12], ['tarde', 'Tarde (12–19 h)', 12, 19], ['noche', 'Noche (19–24 h)', 19, 24]];
export const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
export const TIPOS_ESTRATEGIA = ['respiracion', 'movimiento', 'presion', 'sensorial', 'presente', 'pensamiento', 'expresion', 'social', 'planeacion', 'descanso', 'autocompasion', 'profesional', 'info'];
export const NOMBRE_ESTRATEGIA = {
  respiracion: 'Respiración', movimiento: 'Movimiento', presion: 'Presión profunda', sensorial: 'Ajuste sensorial', presente: 'Anclaje al presente',
  pensamiento: 'Cambiar el pensamiento', expresion: 'Expresar lo que siento', social: 'Pedir apoyo', planeacion: 'Planear y anticipar',
  descanso: 'Descanso', autocompasion: 'Autocompasión', profesional: 'Ayuda profesional', info: 'Entender lo que pasa',
};
// Qué temas de la base de conocimiento atienden cada detonante y cada lugar
export const TEMAS_DETONANTE = {
  ruido: ['ruido_oficina', 'sobrecarga_sensorial'], luz: ['luz_fluorescente', 'sobrecarga_sensorial'], multitud: ['multitudes_eventos', 'sobrecarga_sensorial'],
  olor: ['olores'], textura: ['texturas_sensibles'], contacto: ['contacto_fisico'], temperatura: ['temperatura'], cambio: ['cambios_rutina'],
  social: ['ansiedad_social', 'ansiedad_rendimiento'], exigencia: ['estres', 'funciones_ejecutivas'], espera: ['ansiedad_general', 'tecnicas_respiracion'],
  pantallas: ['pantallas_digital'], cansancio: ['descanso_sensorial', 'burnout', 'interocepcion'], otro: ['sobrecarga_sensorial'],
};
export const TEMAS_LUGAR = { casa: ['conflictos_familia', 'descanso_sensorial'], escuela: ['escuela'], trabajo: ['trabajo_acomodaciones'], transporte: ['transporte_publico'],
  publico: ['multitudes_eventos'], evento: ['multitudes_eventos', 'celebraciones'], exterior: ['sobrecarga_sensorial'], otro: [] };
// Estrategias que suelen ayudar más según el sentido más sensible
const TIPOS_SENTIDO = { auditivo: ['sensorial', 'descanso'], visual: ['sensorial', 'descanso'], tactil: ['sensorial', 'presion'], olfativo: ['sensorial', 'respiracion'],
  gustativo: ['sensorial', 'planeacion'], vestibular: ['presente', 'movimiento'], propioceptivo: ['presion', 'movimiento'], interoceptivo: ['descanso', 'presente'] };

// Cómo se dice el lugar dentro de una frase («en la escuela»)
export const LUGAR_FRASE = { casa: 'casa', escuela: 'la escuela', trabajo: 'el trabajo', transporte: 'el transporte', publico: 'tiendas o plazas',
  evento: 'eventos o fiestas', exterior: 'la calle', otro: 'otros lugares' };
const ADJ_SENTIDO = { auditivo: 'auditiva', visual: 'visual', tactil: 'táctil', olfativo: 'a los olores', gustativo: 'a los sabores', vestibular: 'al movimiento',
  propioceptivo: 'de tu cuerpo', interoceptivo: 'a tus señales internas' };
const NOMBRE = new Map([...DETONANTES.map(([id, n]) => [id, n]), ...LUGARES_REGISTRO, ...FRANJAS.map(([id, n]) => [id, n])]);
export const nombreDe = id => NOMBRE.get(id) || NOMBRE_ESTRATEGIA[id] || id;
const minus = s => s.charAt(0).toLowerCase() + s.slice(1);
const enLugar = id => `en ${LUGAR_FRASE[id] || minus(nombreDe(id))}`;

// ── utilidades ───────────────────────────────────────────
const normal = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
const promedio = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const r1 = x => (x === null || x === undefined ? null : Math.round(x * 10) / 10);
const aFecha = v => (v instanceof Date ? v : v && typeof v.toDate === 'function' ? v.toDate() : new Date(v));
export const franjaDe = fecha => { const h = aFecha(fecha).getHours(); return FRANJAS.find(([, , a, b]) => h >= a && h < b)[0]; };
const lunesDe = fecha => { const d = new Date(aFecha(fecha)); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; };
const isoDia = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Detecta detonantes en texto libre («me abrumé por el ruido y la gente») — lo usa el chat para registrar. */
export function detectarDetonantes(texto) {
  const q = ` ${normal(texto)} `;
  return DETONANTES.filter(([id, , , kws]) => id !== 'otro' && kws.some(k => q.includes(` ${k} `))).map(([id]) => id);
}
const LUGAR_TEXTO = [
  ['escuela', /\b(escuela|clase|clases|salon|universidad|prepa|facultad|examen)\b/], ['trabajo', /\b(trabajo|oficina|jefe|jefa|chamba|junta)\b/],
  ['transporte', /\b(metro|camion|autobus|combi|transporte|metrobus|trafico|uber|taxi|calafia)\b/], ['evento', /\b(fiesta|evento|concierto|boda|festival|estadio|antro)\b/],
  ['publico', /\b(super|supermercado|plaza|centro comercial|tianguis|mercado|tienda)\b/], ['casa', /\b(casa|cuarto|recamara)\b/], ['exterior', /\b(calle|afuera|parque)\b/],
];
export function detectarLugar(texto) { const q = normal(texto); const l = LUGAR_TEXTO.find(([, re]) => re.test(q)); return l ? l[0] : null; }

/** Deja un registro en una forma uniforme (los que vienen de Firestore traen Timestamps). */
export function limpiarRegistro(r) {
  const fecha = aFecha(r.fecha || r.creado_en || Date.now());
  const antes = Number.isFinite(Number(r.intensidad)) ? Number(r.intensidad) : null;
  const despues = r.intensidad_despues === null || r.intensidad_despues === undefined || r.intensidad_despues === '' ? null : Number(r.intensidad_despues);
  return { ...r, fecha, intensidad: antes, intensidad_despues: Number.isFinite(despues) ? despues : null,
    detonantes: Array.isArray(r.detonantes) ? r.detonantes : [], lugar: r.lugar || 'otro', estrategia: r.estrategia || null };
}

function agrupar(registros, claves) {
  const g = new Map();
  for (const r of registros) for (const k of claves(r)) {
    const x = g.get(k) || { id: k, n: 0, intensidades: [], bajas: [] };
    x.n++;
    if (r.intensidad !== null) x.intensidades.push(r.intensidad);
    if (r.intensidad !== null && r.intensidad_despues !== null) x.bajas.push(r.intensidad - r.intensidad_despues);
    g.set(k, x);
  }
  return [...g.values()].map(x => ({ id: x.id, nombre: nombreDe(x.id), n: x.n, intensidad: r1(promedio(x.intensidades)), baja: r1(promedio(x.bajas)), conResultado: x.bajas.length }))
    .sort((a, b) => b.n - a.n || (b.intensidad || 0) - (a.intensidad || 0));
}

/**
 * Minería de los registros. `ahora` y `semanas` definen la ventana de la tendencia.
 * Devuelve todo lo que dibuja el dashboard.
 */
export function analizarRegistros(registrosCrudos, { ahora = new Date(), semanas = 8 } = {}) {
  const registros = (registrosCrudos || []).map(limpiarRegistro).filter(r => !isNaN(r.fecha));
  const total = registros.length;
  const conResultado = registros.filter(r => r.intensidad !== null && r.intensidad_despues !== null);
  const detonantes = agrupar(registros, r => (r.detonantes.length ? r.detonantes : ['otro']));
  const lugares = agrupar(registros, r => [r.lugar]);
  const franjas = agrupar(registros, r => [franjaDe(r.fecha)]);
  const ordenF = FRANJAS.map(([id]) => id);
  const porFranja = ordenF.map(id => franjas.find(f => f.id === id) || { id, nombre: nombreDe(id), n: 0, intensidad: null, baja: null, conResultado: 0 });
  const dias = DIAS.map((d, i) => { const rs = registros.filter(r => r.fecha.getDay() === i); return { id: d, nombre: d, n: rs.length, intensidad: r1(promedio(rs.map(r => r.intensidad).filter(x => x !== null))) }; });
  // estrategia → resultado: cuánto bajó la intensidad en promedio y en qué porcentaje de las veces bajó al menos 2 puntos
  const estrategias = agrupar(conResultado.filter(r => r.estrategia), r => [r.estrategia]).map(e => {
    const rs = conResultado.filter(r => r.estrategia === e.id);
    const exito = rs.filter(r => r.intensidad - r.intensidad_despues >= 2).length;
    return { ...e, nombre: NOMBRE_ESTRATEGIA[e.id] || e.id, exito: Math.round(100 * exito / rs.length) };
  }).sort((a, b) => (b.baja ?? -99) - (a.baja ?? -99) || b.n - a.n);
  // combinaciones detonante × lugar (las «situaciones típicas»)
  const combinaciones = agrupar(registros, r => (r.detonantes.length ? r.detonantes : ['otro']).map(d => `${d}@${r.lugar}`))
    .filter(c => c.n >= 2).slice(0, 5)
    .map(c => { const [d, l] = c.id.split('@'); return { ...c, detonante: d, lugar: l, nombre: `${nombreDe(d)} ${enLugar(l)}` }; });
  // tendencia semanal
  const inicio = lunesDe(ahora); inicio.setDate(inicio.getDate() - 7 * (semanas - 1));
  const tendencia = Array.from({ length: semanas }, (_, i) => {
    const d = new Date(inicio); d.setDate(d.getDate() + 7 * i);
    const fin = new Date(d); fin.setDate(fin.getDate() + 7);
    const rs = registros.filter(r => r.fecha >= d && r.fecha < fin);
    return { semana: isoDia(d), n: rs.length, intensidad: r1(promedio(rs.map(r => r.intensidad).filter(x => x !== null))) };
  });
  const conDatos = tendencia.filter(t => t.intensidad !== null);
  let cambio = null;
  if (conDatos.length >= 4) {
    const mitad = Math.floor(conDatos.length / 2);
    cambio = r1(promedio(conDatos.slice(mitad).map(t => t.intensidad)) - promedio(conDatos.slice(0, mitad).map(t => t.intensidad)));
  }
  return {
    version: VERSION_ANALISIS, total, conResultado: conResultado.length,
    intensidad: r1(promedio(registros.map(r => r.intensidad).filter(x => x !== null))),
    baja: r1(promedio(conResultado.map(r => r.intensidad - r.intensidad_despues))),
    detonantes, lugares, franjas: porFranja, dias, estrategias, combinaciones, tendencia, cambio,
    cruces: cruzar(registros),
    ultimo: total ? registros.reduce((a, b) => (a.fecha > b.fecha ? a : b)).fecha : null,
  };
}

// ── vista inicial: horario × lugar × estímulo (v5.6) ─────
const ESTIMULOS = r => (r.detonantes.length ? r.detonantes : ['otro']);
/** Tabla de doble entrada: filas × columnas con { n, intensidad } en cada celda (solo columnas con datos). */
function tabla(registros, filasDe, colsDe, ordenFilas, ordenCols) {
  const celdas = new Map();
  for (const r of registros) for (const f of filasDe(r)) for (const c of colsDe(r)) {
    const k = f + '|' + c; const x = celdas.get(k) || { n: 0, ints: [] };
    x.n++; if (r.intensidad !== null) x.ints.push(r.intensidad); celdas.set(k, x);
  }
  const cols = ordenCols.filter(c => ordenFilas.some(f => celdas.has(f + '|' + c)));
  const filas = ordenFilas.filter(f => cols.some(c => celdas.has(f + '|' + c)));
  const max = Math.max(0, ...[...celdas.values()].map(x => x.n));
  return {
    filas: filas.map(id => ({ id, nombre: nombreDe(id) })), columnas: cols.map(id => ({ id, nombre: nombreDe(id) })), max,
    celdas: filas.map(f => cols.map(c => { const x = celdas.get(f + '|' + c); return x ? { n: x.n, intensidad: r1(promedio(x.ints)) } : { n: 0, intensidad: null }; })),
  };
}
/** Cruces del registro: cuándo (franja), dónde (lugar) y qué (estímulo o detonante). */
export function cruzar(registrosCrudos) {
  const registros = (registrosCrudos || []).map(r => (r.fecha instanceof Date ? r : limpiarRegistro(r))).filter(r => !isNaN(r.fecha));
  const F = FRANJAS.map(([id]) => id), L = LUGARES_REGISTRO.map(([id]) => id), D = DETONANTES.map(([id]) => id);
  const franja = r => [franjaDe(r.fecha)], lugar = r => [r.lugar];
  // situaciones típicas completas: franja + lugar + estímulo
  const trios = new Map();
  for (const r of registros) for (const d of ESTIMULOS(r)) {
    const k = `${franjaDe(r.fecha)}|${r.lugar}|${d}`; const x = trios.get(k) || { n: 0, ints: [] };
    x.n++; if (r.intensidad !== null) x.ints.push(r.intensidad); trios.set(k, x);
  }
  const situaciones = [...trios.entries()].filter(([, x]) => x.n >= 2)
    .map(([k, x]) => { const [franja, lugar, estimulo] = k.split('|'); return { franja, lugar, estimulo, n: x.n, intensidad: r1(promedio(x.ints)),
      nombre: `${nombreDe(estimulo)} ${enLugar(lugar)}, en la ${minus(nombreDe(franja)).replace(/ \(.*\)/, '')}` }; })
    .sort((a, b) => b.n - a.n || (b.intensidad || 0) - (a.intensidad || 0)).slice(0, 5);
  return {
    horario_lugar: tabla(registros, franja, lugar, F, L),
    horario_estimulo: tabla(registros, franja, ESTIMULOS, F, D),
    lugar_estimulo: tabla(registros, lugar, ESTIMULOS, L, D),
    situaciones,
  };
}

/** Hallazgos de la vista inicial en frases cortas (para el dashboard y el reporte). */
export function hallazgosIniciales(a) {
  if (!a || a.total < 3) return [];
  const h = [];
  const f = [...a.franjas].filter(x => x.n).sort((x, y) => y.n - x.n)[0];
  if (f) h.push({ tipo: 'horario', texto: `Horario con más situaciones: ${minus(f.nombre)} — ${f.n} de ${a.total} (${Math.round(100 * f.n / a.total)} %), intensidad ${f.intensidad ?? '—'}.` });
  const l = a.lugares[0];
  if (l) h.push({ tipo: 'lugar', texto: `Lugar con más situaciones: ${minus(l.nombre)} — ${l.n} de ${a.total} (${Math.round(100 * l.n / a.total)} %), intensidad ${l.intensidad ?? '—'}.` });
  const d = a.detonantes.filter(x => x.id !== 'otro')[0];
  if (d) h.push({ tipo: 'estimulo', texto: `Estímulo más frecuente: ${minus(d.nombre)} — en ${d.n} de ${a.total} registros, intensidad ${d.intensidad ?? '—'}.` });
  const s = a.cruces && a.cruces.situaciones[0];
  if (s) h.push({ tipo: 'situacion', texto: `Situación que más se repite: ${minus(s.nombre)} (${s.n} veces, intensidad ${s.intensidad ?? '—'}).` });
  const intensas = [...a.franjas, ...a.lugares].filter(x => x.n >= 2 && x.intensidad !== null).sort((x, y) => y.intensidad - x.intensidad)[0];
  if (intensas && a.intensidad !== null && intensas.intensidad - a.intensidad >= 0.8)
    h.push({ tipo: 'intensidad', texto: `Lo más intenso pasa en: ${minus(intensas.nombre)} (${intensas.intensidad} contra ${a.intensidad} en general).` });
  return h;
}

/** Resumen en texto de los patrones (el «resumen de registros» de los requerimientos). */
export function resumirRegistros(a, { breve = false } = {}) {
  if (!a || !a.total) return 'Todavía no hay registros. Cuando anotes algunas situaciones, aquí aparecerán tus patrones.';
  if (a.total < 3) return `Llevas ${a.total} registro${a.total === 1 ? '' : 's'}. Con unos cuantos más ya se pueden ver patrones confiables.`;
  const p = [];
  const d = a.detonantes.filter(x => x.id !== 'otro');
  if (d.length) p.push(`El detonante más frecuente es ${minus(d[0].nombre)} (${d[0].n} de ${a.total} registros${d[0].intensidad ? `, intensidad promedio ${d[0].intensidad}` : ''})` +
    (d[1] ? `, seguido de ${minus(d[1].nombre)} (${d[1].n})` : '') + '.');
  const l = a.lugares[0];
  if (l && l.n >= 2) p.push(`Donde más pasa es ${enLugar(l.id)} (${l.n} veces).`);
  const f = [...a.franjas].filter(x => x.n).sort((x, y) => y.n - x.n)[0];
  if (f && f.n >= 2) p.push(`El horario con más registros es la ${minus(f.nombre).replace(/ \(.*\)/, '')}.`);
  const fuerte = [...a.franjas, ...a.lugares].filter(x => x.n >= 2 && x.intensidad).sort((x, y) => y.intensidad - x.intensidad)[0];
  if (!breve && fuerte && a.intensidad && fuerte.intensidad - a.intensidad >= 1) {
    const donde = LUGAR_FRASE[fuerte.id] ? enLugar(fuerte.id) : `en la ${minus(fuerte.nombre).replace(/ \(.*\)/, '')}`;
    p.push(`Las situaciones más intensas suelen ser ${donde} (${fuerte.intensidad} contra ${a.intensidad} en general).`);
  }
  if (a.combinaciones[0]) p.push(`La situación que más se repite: ${minus(a.combinaciones[0].nombre)}.`);
  const e = a.estrategias.filter(x => x.conResultado >= 2);
  if (e.length) p.push(`Lo que más te ha bajado la intensidad es ${minus(e[0].nombre)} (en promedio ${e[0].baja} puntos, ${e[0].exito}% de las veces bajó 2 o más).`);
  else if (a.conResultado < 2) p.push('Anota también cómo quedaste después de usar una estrategia: así se puede ver qué te funciona.');
  if (!breve && a.cambio !== null) {
    if (a.cambio <= -1) p.push(`Buena señal: en las últimas semanas la intensidad promedio bajó ${Math.abs(a.cambio)} puntos.`);
    else if (a.cambio >= 1) p.push(`En las últimas semanas la intensidad promedio subió ${a.cambio} puntos; puede ser buen momento para pedir apoyo o bajar exigencias.`);
  }
  return p.join(' ');
}

// ── recomendaciones ──────────────────────────────────────
/** Sentidos con sensibilidad «bastante» o «mucho», del más al menos sensible. */
export function sentidosSensibles(perfil) {
  const s = (perfil && perfil.sentidos) || {};
  return SENTIDOS.map(([id]) => id).filter(id => (s[id] ?? 0) >= 3).sort((a, b) => (s[b] ?? 0) - (s[a] ?? 0));
}

/**
 * Estrategias para esta persona. Cada una trae la razón por la que se recomienda.
 * contexto: { detonantes:[], lugar } de la situación (opcional; si no hay, usa los patrones).
 */
export function recomendar(kb, { perfil = null, analisis = null, contexto = {}, aprendizaje = {}, limite = 5 } = {}) {
  const items = (kb.knowledge_base || kb).filter(i => i.respuestas && i.tipos);
  const porId = new Map(items.map(i => [i.id, i]));
  const dets = contexto.detonantes && contexto.detonantes.length ? contexto.detonantes
    : ((analisis && analisis.detonantes) || []).filter(d => d.id !== 'otro').slice(0, 2).map(d => d.id);
  const lugar = contexto.lugar || (analisis && analisis.lugares[0] && analisis.lugares[0].n >= 2 ? analisis.lugares[0].id : null);
  const temas = new Map();
  dets.forEach((d, i) => (TEMAS_DETONANTE[d] || []).forEach((t, j) => temas.set(t, Math.max(temas.get(t) || 0, 3 - i - j * 0.5))));
  if (lugar) (TEMAS_LUGAR[lugar] || []).forEach(t => temas.set(t, Math.max(temas.get(t) || 0, 1.5)));
  for (const s of sentidosSensibles(perfil).slice(0, 2)) for (const d of DETONANTES.filter(x => x[2] === s)) (TEMAS_DETONANTE[d[0]] || []).slice(0, 1).forEach(t => temas.set(t, Math.max(temas.get(t) || 0, 1)));
  if (!temas.size) ['sobrecarga_sensorial', 'tecnicas_respiracion', 'descanso_sensorial'].forEach((t, i) => temas.set(t, 1 - i * 0.2));
  const calman = new Set((perfil && perfil.calman) || []);
  const evitar = new Set((perfil && perfil.evitar) || []);
  const efectivas = new Map(((analisis && analisis.estrategias) || []).filter(e => e.conResultado >= 1).map(e => [e.id, e]));
  const preferSentido = new Set(sentidosSensibles(perfil).slice(0, 2).flatMap(s => TIPOS_SENTIDO[s] || []));
  const opciones = [];
  for (const [temaId, peso] of temas) {
    const item = porId.get(temaId); if (!item) continue;
    const a = aprendizaje[temaId] || {};
    item.respuestas.forEach((texto, i) => {
      const tipo = item.tipos[i];
      if (tipo === 'profesional' || tipo === 'info' || evitar.has(tipo)) return;
      const razones = [];
      let p = peso;
      const ef = efectivas.get(tipo);
      if (ef && ef.baja !== null) { p += Math.max(-2, Math.min(3, ef.baja / 1.5)); if (ef.baja >= 1.5) razones.push(`en tus registros ${minus(NOMBRE_ESTRATEGIA[tipo])} te baja ${ef.baja} puntos en promedio`); }
      if (calman.has(tipo)) { p += 1.5; razones.push('es de las que dijiste que te calman'); }
      if (preferSentido.has(tipo)) { p += 0.6; if (!razones.length) razones.push(`suele ayudar con tu sensibilidad ${ADJ_SENTIDO[sentidosSensibles(perfil)[0]]}`); }
      // que la respuesta hable del mismo lugar (no recomendar «acuerda con tu familia» para la escuela)
      if (lugar) { const l = detectarLugar(texto.split('\n').slice(0, 4).join(' ')); if (l && l !== lugar) p -= 1.5; else if (l === lugar) p += 0.8; }
      const n = Number(a['t' + i] || 0), s = Number(a['s' + i] || 0);
      if (n) p += ((s + 7 * 5) / (n + 5) - 7) / 2;
      if (!razones.length) razones.push(dets.length ? `atiende ${minus(nombreDe(dets[0]))}` : 'es una estrategia general de regulación');
      opciones.push({ tema: temaId, titulo: item.titulo, respuesta_idx: i, tipo, nombreTipo: NOMBRE_ESTRATEGIA[tipo] || tipo, resumen: item.resumenes ? item.resumenes[i] : '', texto, puntaje: p, razon: razones.join(' y ') });
    });
  }
  opciones.sort((x, y) => y.puntaje - x.puntaje);
  // variedad: no dos del mismo tipo seguidos al principio
  const elegidas = [], tipos = new Set();
  for (const o of opciones) { if (elegidas.length >= limite) break; if (!tipos.has(o.tipo)) { elegidas.push(o); tipos.add(o.tipo); } }
  for (const o of opciones) { if (elegidas.length >= limite) break; if (!elegidas.includes(o)) elegidas.push(o); }
  return elegidas;
}

const primeraFrase = t => { const s = String(t).split('\n')[0]; const m = s.match(/^(.{20,180}?[.:!?])(\s|$)/); return (m ? m[1] : s.slice(0, 180)).replace(/:$/, '.'); };
const items = t => String(t).split('\n').map(l => l.trim()).filter(l => /^([•\-–]|\d+[.)])\s/.test(l)).map(l => l.replace(/^([•\-–]|\d+[.)])\s+/, ''));

/**
 * Genera un plan personalizado (antes / durante / después) combinando las estrategias recomendadas,
 * el perfil y los patrones. Es generación por composición: cada pieza sale de la base revisada.
 */
export function generarPlan(kb, { perfil = null, analisis = null, contexto = {}, aprendizaje = {} } = {}) {
  const recs = recomendar(kb, { perfil, analisis, contexto, aprendizaje, limite: 8 });
  const dets = contexto.detonantes && contexto.detonantes.length ? contexto.detonantes : ((analisis && analisis.detonantes) || []).filter(d => d.id !== 'otro').slice(0, 1).map(d => d.id);
  const lugar = contexto.lugar || null;
  const situacion = [dets.length ? dets.map(d => minus(nombreDe(d))).join(' y ') : null, lugar ? enLugar(lugar) : null].filter(Boolean).join(' ') || 'una situación que te rebasa';
  const antes = recs.find(r => r.tipo === 'planeacion') || recs.find(r => r.tipo === 'sensorial');
  const durante = recs.find(r => ['respiracion', 'presion', 'presente', 'sensorial', 'movimiento'].includes(r.tipo) && r !== antes) || recs[0];
  const despues = recs.find(r => ['descanso', 'autocompasion', 'expresion'].includes(r.tipo) && r !== durante) || recs.find(r => r !== antes && r !== durante);
  const paso = r => { if (!r) return null; const li = items(r.texto); return li.length ? li.slice(0, 3) : [primeraFrase(r.texto)]; };
  const kit = [];
  const ss = sentidosSensibles(perfil);
  if (ss.includes('auditivo') || dets.includes('ruido')) kit.push('audífonos o tapones');
  if (ss.includes('visual') || dets.includes('luz')) kit.push('lentes oscuros o gorra');
  if (ss.includes('olfativo') || dets.includes('olor')) kit.push('un aroma que te guste');
  if (ss.includes('tactil') || ss.includes('propioceptivo')) kit.push('un objeto para las manos');
  if (dets.includes('cansancio') || ss.includes('interoceptivo')) kit.push('agua y algo de comer');
  const ef = analisis && analisis.estrategias.find(e => e.conResultado >= 2 && e.baja >= 1.5);
  const secciones = [
    { titulo: 'Antes', pasos: [...(paso(antes) || ['Piensa en qué parte será la más pesada y decide desde antes cómo vas a tomar una pausa.']), kit.length ? `Lleva tu kit: ${kit.join(', ')}.` : null].filter(Boolean), estrategia: antes },
    { titulo: 'Durante', pasos: [...(paso(durante) || []), 'Si la intensidad pasa de 7, sal unos minutos aunque sea al baño o a un pasillo.'], estrategia: durante },
    { titulo: 'Después', pasos: paso(despues) || ['Date un rato con poca información: silencio, luz baja y sin pantallas.'], estrategia: despues },
  ];
  const nota = ef ? `Se incluye ${minus(ef.nombre)} porque en tus registros te ha bajado ${ef.baja} puntos en promedio.` : 'Cuando lo pruebes, regístralo con la intensidad de antes y después para que el plan se ajuste a ti.';
  const texto = `Plan para ${situacion}:\n\n` + secciones.map(s => `${s.titulo}:\n` + s.pasos.map(x => `• ${x}`).join('\n')).join('\n\n') + `\n\n${nota}`;
  return { situacion, secciones, nota, texto, recomendaciones: recs };
}

/** Valida un registro antes de guardarlo (mismas reglas que firestore.rules). Devuelve la lista de errores. */
export function validarRegistro(r) {
  const e = [];
  const lugares = LUGARES_REGISTRO.map(([id]) => id), dets = DETONANTES.map(([id]) => id);
  if (!lugares.includes(r.lugar)) e.push('Elige un lugar.');
  if (!Number.isInteger(r.intensidad) || r.intensidad < 1 || r.intensidad > 10) e.push('La intensidad va del 1 al 10.');
  if (r.intensidad_despues !== null && r.intensidad_despues !== undefined && (!Number.isInteger(r.intensidad_despues) || r.intensidad_despues < 0 || r.intensidad_despues > 10)) e.push('La intensidad de después va del 0 al 10.');
  if (!Array.isArray(r.detonantes) || r.detonantes.length > 8 || r.detonantes.some(d => !dets.includes(d))) e.push('Detonantes no válidos.');
  if (r.estrategia && !TIPOS_ESTRATEGIA.includes(r.estrategia)) e.push('Estrategia no válida.');
  for (const [k, max] of [['actividad', 80], ['estrategia_texto', 200], ['notas', 500]]) if (r[k] && String(r[k]).length > max) e.push(`«${k}» es muy largo (máximo ${max}).`);
  for (const k of ['ruido', 'iluminacion']) if (r[k] !== null && r[k] !== undefined && (!Number.isInteger(r[k]) || r[k] < 0 || r[k] > 4)) e.push(`«${k}» va de 0 a 4.`);
  if (!(r.fecha instanceof Date) || isNaN(r.fecha)) e.push('Fecha no válida.');
  else if (r.fecha.getTime() > Date.now() + 5 * 60e3) e.push('La fecha no puede ser futura.');
  return e;
}

// ── exportar a CSV (para llevar a terapia o abrir en Excel) ──
const celdaCSV = v => {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;                 // evita que Excel lo trate como fórmula
  return /[",;\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const fechaISO = d => { const x = aFecha(d); const p = n => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())} ${p(x.getHours())}:${p(x.getMinutes())}`; };
/** Convierte los registros en texto CSV (separado por comas, con encabezados en español). */
export function aCSV(registros) {
  const cab = ['Fecha', 'Lugar', 'Actividad', 'Detonantes', 'Intensidad', 'Intensidad después', 'Estrategia', 'Qué hice', 'Ruido (0-4)', 'Iluminación (0-4)', 'Notas', 'Origen'];
  const filas = (registros || []).map(r => [
    fechaISO(r.fecha), nombreDe(r.lugar), r.actividad || '', (r.detonantes || []).map(nombreDe).join(' / '),
    r.intensidad, r.intensidad_despues ?? '', r.estrategia ? (NOMBRE_ESTRATEGIA[r.estrategia] || r.estrategia) : '', r.estrategia_texto || '',
    r.ruido ?? '', r.iluminacion ?? '', r.notas || '', r.origen === 'chat' ? 'chat' : 'manual',
  ]);
  return [cab, ...filas].map(f => f.map(celdaCSV).join(',')).join('\r\n') + '\r\n';
}
