// Vista inicial del análisis de patrones (horario × lugar × estímulo) con datos de prueba identificados.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizarRegistros, cruzar, hallazgosIniciales } from '../public/js/analisis.js';
import { CONJUNTOS_PRUEBA, generarDatosPrueba, validarPatron } from '../public/js/datos-prueba.js';

const CORTE = new Date('2026-11-24T12:00:00');

test('datos de prueba: identificados, repetibles y dentro del periodo', () => {
  for (const c of CONJUNTOS_PRUEBA) {
    const a = generarDatosPrueba(c.id, { ahora: CORTE }), b = generarDatosPrueba(c.id, { ahora: CORTE });
    assert.deepEqual(a, b, 'misma semilla, mismos datos');
    assert.equal(new Set(a.map(r => r.id)).size, a.length);
    assert.ok(a.every(r => r.prueba === c.id && r.id.startsWith(c.id + '-') && /prueba/i.test(r.notas)));
    assert.ok(a.every(r => r.fecha <= CORTE && CORTE - r.fecha <= 57 * 864e5));
    assert.ok(a.every(r => r.intensidad >= 1 && r.intensidad <= 10 && (r.intensidad_despues === null || r.intensidad_despues <= r.intensidad)));
  }
  assert.throws(() => generarDatosPrueba('PRUEBA-Z'));
});

test('el análisis encuentra el patrón metido en cada conjunto (horario, lugar, estímulo y estrategia)', () => {
  for (const c of CONJUNTOS_PRUEBA) {
    const v = validarPatron(c.id, analizarRegistros(generarDatosPrueba(c.id, { ahora: CORTE }), { ahora: CORTE }));
    for (const x of v) assert.ok(x.ok, `${c.id} · ${x.criterio}: esperado ${x.esperado}, obtenido ${x.obtenido}`);
  }
});

test('cruces: las tablas suman lo mismo que los registros y solo muestran lo que tiene datos', () => {
  const reg = [
    { fecha: '2026-11-20T15:00:00', lugar: 'escuela', detonantes: ['ruido', 'multitud'], intensidad: 8 },
    { fecha: '2026-11-21T15:30:00', lugar: 'escuela', detonantes: ['ruido'], intensidad: 6 },
    { fecha: '2026-11-22T08:00:00', lugar: 'transporte', detonantes: [], intensidad: 5 },
  ];
  const c = cruzar(reg);
  assert.deepEqual(c.horario_lugar.filas.map(f => f.id), ['manana', 'tarde']);
  assert.deepEqual(c.horario_lugar.columnas.map(f => f.id), ['escuela', 'transporte']);
  assert.deepEqual(c.horario_lugar.celdas, [[{ n: 0, intensidad: null }, { n: 1, intensidad: 5 }], [{ n: 2, intensidad: 7 }, { n: 0, intensidad: null }]]);
  const suma = t => t.celdas.flat().reduce((a, x) => a + x.n, 0);
  assert.equal(suma(c.horario_lugar), 3);
  assert.equal(suma(c.horario_estimulo), 4, 'un registro con dos estímulos cuenta en los dos; sin estímulo va a «otro»');
  assert.equal(c.situaciones[0].n, 2);
  assert.match(c.situaciones[0].nombre, /escuela/);
});

test('hallazgos: frases de horario, lugar, estímulo y situación; nada con menos de 3 registros', () => {
  const a = analizarRegistros(generarDatosPrueba('PRUEBA-B', { ahora: CORTE }), { ahora: CORTE });
  const h = hallazgosIniciales(a);
  for (const tipo of ['horario', 'lugar', 'estimulo', 'situacion']) assert.ok(h.some(x => x.tipo === tipo), tipo);
  assert.match(h.find(x => x.tipo === 'lugar').texto, /trabajo/);
  assert.deepEqual(hallazgosIniciales(analizarRegistros([{ fecha: CORTE, lugar: 'casa', intensidad: 5 }])), []);
});
