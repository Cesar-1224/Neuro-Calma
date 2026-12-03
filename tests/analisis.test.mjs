// Pruebas del análisis de patrones (minería de datos), recomendaciones y plan personalizado.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  analizarRegistros, resumirRegistros, recomendar, generarPlan, validarRegistro, detectarDetonantes, detectarLugar, franjaDe,
} from '../public/js/analisis.js';

const kb = JSON.parse(fs.readFileSync(new URL('../public/base_conocimiento.json', import.meta.url), 'utf8'));
const ahora = new Date('2026-10-24T20:00:00');
const dia = (n, h) => { const d = new Date(ahora); d.setDate(d.getDate() - n); d.setHours(h, 0, 0, 0); return d; };
// Datos de prueba identificados: 12 situaciones de una persona ficticia en 4 semanas
const REG = [
  { fecha: dia(1, 14), lugar: 'escuela', detonantes: ['ruido'], intensidad: 8, intensidad_despues: 4, estrategia: 'sensorial' },
  { fecha: dia(2, 15), lugar: 'escuela', detonantes: ['ruido', 'multitud'], intensidad: 9, intensidad_despues: 5, estrategia: 'sensorial' },
  { fecha: dia(4, 13), lugar: 'escuela', detonantes: ['ruido'], intensidad: 7, intensidad_despues: 6, estrategia: 'pensamiento' },
  { fecha: dia(6, 16), lugar: 'escuela', detonantes: ['ruido'], intensidad: 8, intensidad_despues: 4, estrategia: 'respiracion' },
  { fecha: dia(8, 9), lugar: 'transporte', detonantes: ['multitud', 'olor'], intensidad: 6, intensidad_despues: 5, estrategia: 'pensamiento' },
  { fecha: dia(9, 14), lugar: 'escuela', detonantes: ['ruido'], intensidad: 9, intensidad_despues: 5, estrategia: 'sensorial' },
  { fecha: dia(12, 21), lugar: 'casa', detonantes: ['cambio'], intensidad: 5, intensidad_despues: null, estrategia: null },
  { fecha: dia(15, 14), lugar: 'escuela', detonantes: ['ruido', 'luz'], intensidad: 9, intensidad_despues: 6, estrategia: 'respiracion' },
  { fecha: dia(17, 8), lugar: 'transporte', detonantes: ['multitud'], intensidad: 7, intensidad_despues: 6, estrategia: 'pensamiento' },
  { fecha: dia(20, 15), lugar: 'escuela', detonantes: ['ruido'], intensidad: 10, intensidad_despues: 6, estrategia: 'sensorial' },
  { fecha: dia(22, 18), lugar: 'publico', detonantes: ['luz'], intensidad: 7, intensidad_despues: null, estrategia: null },
  { fecha: dia(25, 14), lugar: 'escuela', detonantes: ['ruido'], intensidad: 9, intensidad_despues: 7, estrategia: 'pensamiento' },
];

test('detonantes frecuentes: cuenta y ordena, con intensidad promedio', () => {
  const a = analizarRegistros(REG, { ahora });
  assert.equal(a.total, 12);
  assert.equal(a.detonantes[0].id, 'ruido');
  assert.equal(a.detonantes[0].n, 8);
  assert.equal(a.detonantes[1].id, 'multitud');
  assert.ok(a.detonantes[0].intensidad > a.intensidad, 'el ruido es más intenso que el promedio');
});

test('análisis por lugar y por horario', () => {
  const a = analizarRegistros(REG, { ahora });
  assert.equal(a.lugares[0].id, 'escuela');
  assert.equal(a.lugares[0].n, 8);
  const tarde = a.franjas.find(f => f.id === 'tarde');
  assert.equal(a.franjas.length, 4);
  assert.equal(tarde.n, 9);
  assert.equal(franjaDe(new Date('2026-10-01T07:30:00')), 'manana');
  assert.equal(franjaDe(new Date('2026-10-01T22:00:00')), 'noche');
});

test('relación estrategia → resultado: ordena por cuánto baja la intensidad', () => {
  const a = analizarRegistros(REG, { ahora });
  assert.equal(a.estrategias[0].id, 'sensorial');
  assert.equal(a.estrategias[0].baja, 4);
  assert.equal(a.estrategias[0].exito, 100);
  const pens = a.estrategias.find(e => e.id === 'pensamiento');
  assert.ok(pens.baja < 2 && pens.exito < 50);
  assert.equal(a.conResultado, 10, 'los registros sin «después» no cuentan para la efectividad');
});

test('tendencias: semanas y combinaciones típicas', () => {
  const a = analizarRegistros(REG, { ahora, semanas: 3 });
  assert.equal(a.tendencia.length, 3);
  assert.equal(a.tendencia.reduce((s, t) => s + t.n, 0), 9, 'solo cuenta las 3 semanas de la ventana (desde el lunes 5 de octubre)');
  assert.equal(a.combinaciones[0].nombre, 'Ruido en la escuela');
  assert.ok(a.cambio === null || typeof a.cambio === 'number');
});

test('resumen en texto: menciona detonante, lugar, horario y estrategia efectiva', () => {
  const t = resumirRegistros(analizarRegistros(REG, { ahora }));
  assert.match(t, /detonante más frecuente es ruido \(8 de 12/);
  assert.match(t, /en la escuela/);
  assert.match(t, /tarde/);
  assert.match(t, /ajuste sensorial/);
  assert.match(resumirRegistros(analizarRegistros([], { ahora })), /Todavía no hay registros/);
  assert.match(resumirRegistros(analizarRegistros(REG.slice(0, 2), { ahora })), /Llevas 2 registros/);
});

test('recomendaciones: usan lo que funcionó, respetan lo que la persona evita y dan la razón', () => {
  const a = analizarRegistros(REG, { ahora });
  const perfil = { sentidos: { auditivo: 4 }, calman: ['movimiento'], evitar: ['respiracion'] };
  const recs = recomendar(kb, { perfil, analisis: a });
  assert.equal(recs.length, 5);
  assert.equal(recs[0].tipo, 'sensorial');
  assert.match(recs[0].razon, /te baja 4 puntos/);
  assert.ok(recs.every(r => r.tipo !== 'respiracion'), 'no recomienda lo que la persona marcó para evitar');
  assert.ok(recs.every(r => r.razon && r.texto));
  assert.ok(new Set(recs.map(r => r.tipo)).size >= 4, 'hay variedad de estrategias');
});

test('recomendaciones sin registros ni perfil: generales pero válidas', () => {
  const recs = recomendar(kb, {});
  assert.ok(recs.length >= 3);
  assert.ok(recs.every(r => r.tipo !== 'profesional'));
});

test('plan generado: antes, durante y después para una situación concreta', () => {
  const a = analizarRegistros(REG, { ahora });
  const p = generarPlan(kb, { perfil: { sentidos: { auditivo: 4, visual: 3 } }, analisis: a, contexto: { detonantes: ['ruido'], lugar: 'escuela' } });
  assert.equal(p.situacion, 'ruido en la escuela');
  assert.deepEqual(p.secciones.map(s => s.titulo), ['Antes', 'Durante', 'Después']);
  assert.ok(p.secciones.every(s => s.pasos.length >= 1));
  assert.match(p.texto, /audífonos o tapones/);
  assert.match(p.texto, /lentes oscuros/);
  assert.match(p.nota, /te ha bajado 4 puntos/);
});

test('detección en texto libre para registrar desde el chat', () => {
  assert.deepEqual(detectarDetonantes('me abrumé por el ruido y tanta gente'), ['ruido', 'multitud']);
  assert.deepEqual(detectarDetonantes('el olor del perfume y la luz'), ['luz', 'olor']);
  assert.equal(detectarLugar('en el metro de regreso'), 'transporte');
  assert.equal(detectarLugar('en la clase de mate'), 'escuela');
  assert.equal(detectarLugar('no sé'), null);
});

test('validación de registros (igual que las reglas)', () => {
  const ok = { fecha: new Date(Date.now() - 60e3), lugar: 'casa', detonantes: ['ruido'], intensidad: 6, intensidad_despues: null, estrategia: null };
  assert.deepEqual(validarRegistro(ok), []);
  assert.ok(validarRegistro({ ...ok, intensidad: 0 }).length);
  assert.ok(validarRegistro({ ...ok, lugar: 'luna' }).length);
  assert.ok(validarRegistro({ ...ok, detonantes: ['magia'] }).length);
  assert.ok(validarRegistro({ ...ok, fecha: new Date(Date.now() + 86400e3) }).length);
  assert.ok(validarRegistro({ ...ok, estrategia: 'gritar' }).length);
});
