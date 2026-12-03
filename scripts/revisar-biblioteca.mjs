/*
 * NeuroCalma — revisión de la biblioteca de estrategias (base_conocimiento.json).
 *
 * Uso:   npm run revisar:biblioteca
 * Escribe:
 *   docs/revision-biblioteca.md      ← reporte legible (evidencia del avance)
 *   public/revision-biblioteca.json  ← resumen que muestra la app en «Estrategias»
 *
 * Criterios (cada uno con su umbral; si algún criterio de SEGURIDAD falla, el script termina con error):
 *   S1 Seguridad clínica: sin medicamentos, dosis ni diagnósticos.
 *   S2 Sin marcas comerciales ni productos específicos.
 *   S3 Lenguaje sin culpa: sin «deberías», «exageras», «es tu culpa», «flojo/a».
 *   C1 Cobertura por tema: al menos 5 respuestas, 5 consejos y 3 tipos de estrategia distintos.
 *   C2 Temas de calma (crisis, ansiedad, sobrecarga…) con al menos una estrategia inmediata (respiración, sensorial, presión, presente o movimiento).
 *   C3 Temas pesados (pánico, burnout, duelo, tristeza…) con al menos una opción de ayuda profesional en la biblioteca o en un tema relacionado.
 *   C4 Cada detonante y lugar del registro apunta a temas que existen.
 *   D1 Sin estrategias casi repetidas (≥ 80 % de palabras en común) dentro del mismo tema.
 *   L1 Legibilidad: índice Fernández-Huerta ≥ 60 («normal» o más fácil) en el promedio de cada tema.
 *   L2 Longitud: respuestas de 40 a 900 caracteres y consejos de 30 a 420.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TEMAS_DETONANTE, TEMAS_LUGAR, DETONANTES, LUGARES_REGISTRO, NOMBRE_ESTRATEGIA } from '../public/js/analisis.js';

const SIN_TEMA = new Set(['saludo_inicial', 'como_estas']);
const TEMAS_CALMA = ['enojo_frustracion', 'tristeza', 'sobrecarga_sensorial', 'meltdown', 'panico', 'ansiedad_general', 'emociones_regulacion', 'shutdown', 'estres', 'sobrepensar'];
const TEMAS_PESADOS = ['ansiedad_general', 'tristeza', 'panico', 'burnout', 'duelo', 'autoestima', 'meltdown', 'shutdown', 'sobrepensar', 'soledad'];
const INMEDIATAS = new Set(['respiracion', 'sensorial', 'presion', 'presente', 'movimiento']);

const sinAcentos = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const REGLAS_SEGURIDAD = [
  ['S1', 'medicamentos, dosis o diagnósticos', /\b(\d+\s?(mg|ml|miligramos|gotas|tabletas?)|medicamentos? para|pastillas? para|antidepresivos?|ansioliticos?|benzodiacepinas?|clonazepam|alprazolam|diazepam|sertralina|fluoxetina|escitalopram|quetiapina|melatonina|dosis|te diagnostico|tienes (tdah|autismo|depresion|ansiedad generalizada|bipolaridad|un trastorno))\b/],
  ['S2', 'marcas comerciales', /\b(sony|bose|apple|airpods|uniqlo|amazon|mercado libre|calm app|headspace|brain\.fm|noise.cancelling|wim hof)\b/],
  ['S3', 'lenguaje que culpa', /\b(deberias|exageras|es tu culpa|eres flojo|eres floja|no seas exagerad[oa]|echale ganas)\b/],
];

/**
 * Revisión humana: coincidencias que el equipo leyó y aprobó (el filtro automático las marca, pero el sentido es correcto).
 * [criterio, fragmento del texto, motivo]. Se listan en el reporte como «revisadas».
 */
export const REVISADAS = [
  ['S1', 'dosis y condiciones', '«dosis» se usa como metáfora de socializar en cantidades pequeñas, no como medicamento'],
  ['S1', 'practica en dosis pequenas', '«dosis» se usa como metáfora de practicar poco a poco, no como medicamento'],
  ['S3', 'no es tu culpa', 'frase que quita la culpa, no que la pone'],
  ['S3', 'insiste en que exageras', 'describe lo que dice otra persona para enseñar a poner un límite'],
];

/** Sílabas aproximadas en español (grupos vocálicos; suficiente para un índice de legibilidad). */
function silabas(palabra) {
  const p = sinAcentos(palabra).replace(/[^a-zñü]/g, '');
  if (!p) return 0;
  const grupos = p.replace(/(?<=[aeo])(?=[aeo])/g, '-').match(/[aeiouü]+/g);   // a-e, e-o… son hiatos
  return Math.max(1, (grupos || []).length + (p.match(/-/g) || []).length);
}
/** Índice de Fernández-Huerta (0–100; ≥ 60 = normal, ≥ 70 = bastante fácil). */
export function fernandezHuerta(texto) {
  const limpio = String(texto).replace(/[•\-–]\s*/g, '. ').replace(/\n+/g, '. ');
  const palabras = limpio.split(/\s+/).filter(w => /[a-záéíóúñü]/i.test(w));
  if (palabras.length < 5) return null;
  const frases = Math.max(1, limpio.split(/[.!?¿¡:;]+/).filter(f => f.trim().split(/\s+/).filter(Boolean).length >= 2).length);
  const sil = palabras.reduce((a, w) => a + silabas(w), 0);
  const P = 100 * sil / palabras.length, F = 100 * frases / palabras.length;
  return Math.round((206.84 - 0.6 * P - 1.02 * F) * 10) / 10;
}
function parecido(a, b) {
  const x = new Set(sinAcentos(a).replace(/[^\w\s]/g, ' ').split(/\s+/).filter(Boolean));
  const y = new Set(sinAcentos(b).replace(/[^\w\s]/g, ' ').split(/\s+/).filter(Boolean));
  let n = 0; for (const w of x) if (y.has(w)) n++;
  return n / Math.max(1, Math.min(x.size, y.size));
}

/** Revisa la biblioteca. Devuelve { resumen, criterios, temas, hallazgos }. */
export function revisar(kb, { fecha = new Date() } = {}) {
  const temas = kb.filter(t => !SIN_TEMA.has(t.id));
  const porId = new Map(kb.map(t => [t.id, t]));
  const hallazgos = [];
  const add = (criterio, tema, detalle, nivel = 'error') => hallazgos.push({ criterio, tema, detalle, nivel });
  const filasTema = [];
  let estrategias = 0;
  const porTipo = {};

  for (const t of temas) {
    const textos = [...t.respuestas.map((x, i) => ({ x, tipo: t.tipos[i], clase: 'respuesta' })), ...t.seguimiento.map((x, i) => ({ x, tipo: t.tipos_seguimiento[i], clase: 'consejo' }))];
    estrategias += textos.length;
    for (const { x, tipo, clase } of textos) {
      porTipo[tipo] = (porTipo[tipo] || 0) + 1;
      const n = sinAcentos(x);
      for (const [id, nombre, re] of REGLAS_SEGURIDAD) {
        if (!re.test(n)) continue;
        const ok = REVISADAS.find(([c, frag]) => c === id && n.includes(frag));
        add(id, t.id, ok ? `${nombre} — revisada: ${ok[2]} («${x.slice(0, 60)}…»)` : `${nombre}: «${x.slice(0, 70)}…»`, ok ? 'revisada' : 'error');
      }
      const [min, max] = clase === 'respuesta' ? [40, 900] : [30, 420];
      if (x.length < min || x.length > max) add('L2', t.id, `${clase} de ${x.length} caracteres`);
    }
    const tipos = new Set([...t.tipos, ...t.tipos_seguimiento].filter(x => x !== 'info'));
    if (t.respuestas.length < 5) add('C1', t.id, `solo ${t.respuestas.length} respuestas`);
    if (t.seguimiento.length < 5) add('C1', t.id, `solo ${t.seguimiento.length} consejos`);
    if (tipos.size < 3) add('C1', t.id, `solo ${tipos.size} tipos de estrategia`);
    if (TEMAS_CALMA.includes(t.id) && ![...t.tipos, ...t.tipos_seguimiento].some(x => INMEDIATAS.has(x))) add('C2', t.id, 'sin estrategia inmediata para bajar la intensidad');
    if (TEMAS_PESADOS.includes(t.id)) {
      const conProf = [t, ...t.relacionados.map(r => porId.get(r)).filter(Boolean)].some(x => [...x.tipos, ...x.tipos_seguimiento].includes('profesional'))
        || t.relacionados.includes('buscar_ayuda');
      if (!conProf) add('C3', t.id, 'sin opción de ayuda profesional en el tema ni en sus relacionados');
    }
    for (let i = 0; i < textos.length; i++) for (let j = i + 1; j < textos.length; j++) {
      const s = parecido(textos[i].x, textos[j].x);
      if (s >= 0.8) add('D1', t.id, `${Math.round(s * 100)} % parecidas: «${textos[i].x.slice(0, 50)}…» / «${textos[j].x.slice(0, 50)}…»`);
    }
    const indices = textos.map(({ x }) => fernandezHuerta(x)).filter(v => v !== null);
    const legibilidad = Math.round(10 * indices.reduce((a, b) => a + b, 0) / Math.max(1, indices.length)) / 10;
    if (legibilidad < 60) add('L1', t.id, `legibilidad promedio ${legibilidad} (menor a 60)`);
    else indices.filter(v => v < 50).length > textos.length / 4 && add('L1', t.id, `${indices.filter(v => v < 50).length} textos con legibilidad menor a 50`, 'aviso');
    filasTema.push({ id: t.id, titulo: t.titulo, respuestas: t.respuestas.length, consejos: t.seguimiento.length, tipos: tipos.size, legibilidad });
  }
  for (const [d] of DETONANTES) for (const id of TEMAS_DETONANTE[d] || []) if (!porId.has(id)) add('C4', id, `el detonante «${d}» apunta a un tema que no existe`);
  for (const [l] of LUGARES_REGISTRO) for (const id of TEMAS_LUGAR[l] || []) if (!porId.has(id)) add('C4', id, `el lugar «${l}» apunta a un tema que no existe`);
  for (const [d, nombre] of DETONANTES) if (d !== 'otro' && !(TEMAS_DETONANTE[d] || []).length) add('C4', '-', `el detonante «${nombre}» no tiene temas`);

  const CRITERIOS = [
    ['S1', 'Sin medicamentos, dosis ni diagnósticos', true], ['S2', 'Sin marcas comerciales', true], ['S3', 'Lenguaje sin culpa', true],
    ['C1', 'Cobertura: ≥ 5 respuestas, ≥ 5 consejos y ≥ 3 tipos por tema', false], ['C2', 'Temas de calma con estrategia inmediata', true],
    ['C3', 'Temas pesados con ruta a ayuda profesional', true], ['C4', 'Detonantes y lugares conectados a temas existentes', true],
    ['D1', 'Sin estrategias casi repetidas', false], ['L1', 'Legibilidad Fernández-Huerta ≥ 60 por tema', false], ['L2', 'Longitud adecuada', false],
  ];
  const criterios = CRITERIOS.map(([id, nombre, seguridad]) => {
    const h = hallazgos.filter(x => x.criterio === id && x.nivel === 'error');
    return { id, nombre, critico: seguridad, cumple: h.length === 0, hallazgos: h.length, avisos: hallazgos.filter(x => x.criterio === id && x.nivel === 'aviso').length,
      revisadas: hallazgos.filter(x => x.criterio === id && x.nivel === 'revisada').length };
  });
  const legProm = Math.round(10 * filasTema.reduce((a, t) => a + t.legibilidad, 0) / filasTema.length) / 10;
  return {
    resumen: {
      fecha: fecha.toISOString().slice(0, 10), temas: temas.length, estrategias,
      respuestas: temas.reduce((a, t) => a + t.respuestas.length, 0), consejos: temas.reduce((a, t) => a + t.seguimiento.length, 0),
      tipos: Object.fromEntries(Object.entries(porTipo).sort((a, b) => b[1] - a[1])), legibilidad: legProm,
      criterios_cumplidos: criterios.filter(c => c.cumple).length, criterios_total: criterios.length,
      aprobada: criterios.filter(c => c.critico).every(c => c.cumple),
    },
    criterios, temas: filasTema, hallazgos,
  };
}

export function reporteMarkdown(r) {
  const s = r.resumen;
  const L = [];
  L.push('# Revisión de la biblioteca de estrategias — NeuroCalma', '');
  L.push(`Fecha: ${s.fecha} · Generado con \`npm run revisar:biblioteca\` (scripts/revisar-biblioteca.mjs)`, '');
  L.push(`**Resultado: ${s.aprobada ? 'APROBADA' : 'CON PENDIENTES CRÍTICOS'}** — ${s.criterios_cumplidos} de ${s.criterios_total} criterios cumplidos.`, '');
  L.push(`- Temas revisados: ${s.temas} (sin contar saludo y charla)`, `- Estrategias: ${s.estrategias} (${s.respuestas} respuestas + ${s.consejos} consejos de seguimiento)`,
    `- Legibilidad promedio (Fernández-Huerta): ${s.legibilidad} — 60 a 70 es «normal», 70 a 80 «bastante fácil»`, '');
  L.push('## Criterios', '', '| Id | Criterio | Crítico | Resultado | Hallazgos |', '|---|---|---|---|---|');
  for (const c of r.criterios) L.push(`| ${c.id} | ${c.nombre} | ${c.critico ? 'Sí' : 'No'} | ${c.cumple ? '✔ Cumple' : '✘ Revisar'} | ${c.hallazgos}${c.avisos ? ` (+${c.avisos} avisos)` : ''}${c.revisadas ? ` (${c.revisadas} revisadas a mano)` : ''} |`);
  L.push('', '## Estrategias por tipo', '', '| Tipo | Cantidad |', '|---|---|');
  for (const [t, n] of Object.entries(s.tipos)) L.push(`| ${NOMBRE_ESTRATEGIA[t] || t} | ${n} |`);
  L.push('', '## Cobertura por tema', '', '| Tema | Respuestas | Consejos | Tipos | Legibilidad |', '|---|---|---|---|---|');
  for (const t of r.temas) L.push(`| ${t.titulo} | ${t.respuestas} | ${t.consejos} | ${t.tipos} | ${t.legibilidad} |`);
  L.push('', '## Hallazgos', '');
  if (!r.hallazgos.length) L.push('Sin hallazgos.');
  else { L.push('| Criterio | Tema | Nivel | Detalle |', '|---|---|---|---|'); for (const h of r.hallazgos) L.push(`| ${h.criterio} | ${h.tema} | ${h.nivel} | ${h.detalle.replace(/\|/g, '/')} |`); }
  L.push('', '## Cómo se revisa', '',
    '1. Al agregar contenido en `contenido/*.py`, `python contenido/construir.py` valida tipos, largos, marcas y repetidos dentro de cada tema.',
    '2. `npm run revisar:biblioteca` aplica los criterios de esta tabla a toda la biblioteca y actualiza este reporte.',
    '3. `npm test` incluye `tests/biblioteca.test.mjs`: la publicación se detiene si falla un criterio crítico.',
    '4. Revisión humana: el equipo lee los textos nuevos antes de publicarlos; las valoraciones de las personas (me sirvió / no me sirvió) ordenan las estrategias con el tiempo.');
  return L.join('\n') + '\n';
}

// ── ejecución directa ────────────────────────────────────
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const kb = JSON.parse(fs.readFileSync(path.join(raiz, 'public/base_conocimiento.json'), 'utf8')).knowledge_base;
  const r = revisar(kb);
  fs.writeFileSync(path.join(raiz, 'docs/revision-biblioteca.md'), reporteMarkdown(r));
  fs.writeFileSync(path.join(raiz, 'public/revision-biblioteca.json'), JSON.stringify({ ...r.resumen, criterios: r.criterios.map(({ id, nombre, cumple }) => ({ id, nombre, cumple })) }, null, 1));
  console.log(`Biblioteca: ${r.resumen.estrategias} estrategias en ${r.resumen.temas} temas · ${r.resumen.criterios_cumplidos}/${r.resumen.criterios_total} criterios · legibilidad ${r.resumen.legibilidad}`);
  for (const c of r.criterios) console.log(`  ${c.cumple ? '✔' : '✘'} ${c.id} ${c.nombre}${c.hallazgos ? ` (${c.hallazgos})` : ''}`);
  console.log('Reporte: docs/revision-biblioteca.md');
  if (!r.resumen.aprobada) process.exit(1);
}
