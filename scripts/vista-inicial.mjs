/*
 * NeuroCalma — vista inicial del análisis de patrones con los datos de prueba identificados.
 * Uso:  npm run patrones:prueba      → escribe docs/analisis-patrones-inicial.md
 * Fecha de corte fija para que el reporte sea reproducible.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analizarRegistros, resumirRegistros, hallazgosIniciales, nombreDe, franjaDe } from '../public/js/analisis.js';
import { CONJUNTOS_PRUEBA, generarDatosPrueba, validarPatron } from '../public/js/datos-prueba.js';

const CORTE = new Date('2026-11-24T12:00:00');
const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const L = ['# Análisis de patrones — vista inicial con datos de prueba', '',
  `Corte: ${CORTE.toISOString().slice(0, 10)} · 8 semanas · Generado con \`npm run patrones:prueba\` (scripts/vista-inicial.mjs)`, '',
  'Los datos son de **personas ficticias** y están identificados: cada registro lleva `prueba: "PRUEBA-X"` y un id `PRUEBA-X-001…`.',
  'Se generan con semilla fija (`public/js/datos-prueba.js`), nunca se guardan en Firestore y en la app solo aparecen al elegir el conjunto en «Mis patrones», con un aviso amarillo.',
  'Cada conjunto lleva un patrón metido a propósito; la tabla de validación muestra si el análisis lo encuentra.', ''];
const tablaMd = (t, ft, ct) => {
  if (!t.filas.length) return ['(sin datos)'];
  const out = [`| ${ft} / ${ct} | ${t.columnas.map(c => c.nombre).join(' | ')} |`, `|---|${t.columnas.map(() => '---').join('|')}|`];
  t.filas.forEach((f, i) => out.push(`| ${f.nombre.replace(/ \(.*\)/, '')} | ${t.celdas[i].map(c => (c.n ? `${c.n} · ${c.intensidad}` : '·')).join(' | ')} |`));
  return out;
};
let total = 0, ok = 0;
const resumenFilas = [];
for (const c of CONJUNTOS_PRUEBA) {
  const reg = generarDatosPrueba(c.id, { ahora: CORTE });
  const a = analizarRegistros(reg, { ahora: CORTE });
  const v = validarPatron(c.id, a);
  total += v.length; ok += v.filter(x => x.ok).length;
  resumenFilas.push(`| ${c.id} | ${a.total} | ${c.id}-001 … ${c.id}-${String(a.total).padStart(3, "0")} | ${v.filter(x => x.ok).length}/${v.length} |`);
  L.push(`## ${c.nombre}`, '', c.descripcion, '', `Registros: ${a.total} · intensidad promedio ${a.intensidad} · baja promedio con estrategia ${a.baja} puntos`, '');
  L.push('**Hallazgos de la vista inicial**', '', ...hallazgosIniciales(a).map(h => `- ${h.texto}`), '');
  L.push('**Resumen que ve la persona**', '', `> ${resumirRegistros(a)}`, '');
  L.push('**Horario × lugar** (veces · intensidad promedio)', '', ...tablaMd(a.cruces.horario_lugar, 'Horario', 'Lugar'), '');
  L.push('**Horario × estímulo**', '', ...tablaMd(a.cruces.horario_estimulo, 'Horario', 'Estímulo'), '');
  L.push('**Lugar × estímulo**', '', ...tablaMd(a.cruces.lugar_estimulo, 'Lugar', 'Estímulo'), '');
  L.push('**Validación del patrón esperado**', '', '| Criterio | Esperado | Obtenido | Resultado |', '|---|---|---|---|',
    ...v.map(x => `| ${x.criterio} | ${nombreDe(x.esperado)} | ${x.obtenido ? nombreDe(x.obtenido) : '—'} | ${x.ok ? '✔' : '✘'} |`), '');
}
L.splice(8, 0, '## Resultado', '', `El análisis encontró **${ok} de ${total}** patrones esperados.`, '', '| Conjunto | Registros | Ids | Patrones encontrados |', '|---|---|---|---|', ...resumenFilas, '');
fs.writeFileSync(path.join(raiz, 'docs/analisis-patrones-inicial.md'), L.join('\n') + '\n');
console.log(`Vista inicial: ${ok}/${total} patrones esperados encontrados → docs/analisis-patrones-inicial.md`);
if (ok < total) process.exit(1);
