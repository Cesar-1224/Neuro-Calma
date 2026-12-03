// La biblioteca de estrategias pasa la revisión (scripts/revisar-biblioteca.mjs) antes de publicarse.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { revisar, fernandezHuerta, REGLAS_SEGURIDAD } from '../scripts/revisar-biblioteca.mjs';

const kb = JSON.parse(fs.readFileSync(new URL('../public/base_conocimiento.json', import.meta.url), 'utf8')).knowledge_base;
const r = revisar(kb);

test('biblioteca: todos los criterios críticos se cumplen (seguridad, calma inmediata, ayuda profesional, detonantes)', () => {
  for (const c of r.criterios.filter(x => x.critico)) assert.ok(c.cumple, `${c.id} ${c.nombre}: ${r.hallazgos.filter(h => h.criterio === c.id && h.nivel === 'error').map(h => h.detalle).join(' | ')}`);
  assert.equal(r.resumen.aprobada, true);
});

test('biblioteca: cobertura, sin repetidos y legible', () => {
  for (const id of ['C1', 'D1', 'L1', 'L2']) assert.ok(r.criterios.find(c => c.id === id).cumple, id);
  assert.ok(r.resumen.estrategias >= 900);
  assert.ok(r.resumen.legibilidad >= 65);
});

test('revisión: los filtros detectan lo que no debe publicarse', () => {
  const malo = [{ id: 'prueba', titulo: 'prueba', respuestas: ['Toma 5 mg de melatonina antes de dormir y verás que funciona.', 'Deberías echarle ganas, la verdad exageras mucho con esto.'],
    resumenes: ['a', 'b'], tipos: ['info', 'info'], seguimiento: [], tipos_seguimiento: [], relacionados: [], keywords: [], preguntas: [] }];
  const h = revisar(malo).hallazgos.filter(x => x.nivel === 'error').map(x => x.criterio);
  assert.ok(h.includes('S1') && h.includes('S3') && h.includes('C1'));
  assert.ok(REGLAS_SEGURIDAD.length >= 3);
});

test('legibilidad: un texto sencillo es más fácil que uno técnico', () => {
  assert.ok(fernandezHuerta('Respira lento. Suelta los hombros. Toma agua.') > fernandezHuerta('La regulación interoceptiva constituye un mecanismo neurofisiológico fundamental para la homeostasis emocional.'));
});

test('el resumen publicado para la app está al día', () => {
  const pub = JSON.parse(fs.readFileSync(new URL('../public/revision-biblioteca.json', import.meta.url), 'utf8'));
  assert.equal(pub.estrategias, r.resumen.estrategias, 'corre: npm run revisar:biblioteca');
  assert.equal(pub.aprobada, true);
});
