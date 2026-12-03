// Pruebas de las funciones para celular que no necesitan el celular: CSV y validación de hora del recordatorio.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aCSV } from '../public/js/analisis.js';
import { leerHora, esNativo, recordatoriosDisponibles } from '../public/js/nativo.js';

const base = { fecha: new Date('2026-10-30T14:05:00'), lugar: 'escuela', detonantes: ['ruido', 'multitud'], intensidad: 8, intensidad_despues: 4, estrategia: 'respiracion', origen: 'manual' };

test('CSV: encabezados en español y una fila por registro', () => {
  const csv = aCSV([base, { ...base, lugar: 'casa', detonantes: [], intensidad_despues: null, estrategia: null, origen: 'chat' }]);
  const filas = csv.trim().split('\r\n');
  assert.equal(filas.length, 3);
  assert.match(filas[0], /^Fecha,Lugar,Actividad,Detonantes,Intensidad/);
  assert.equal(filas[1], '2026-10-30 14:05,Escuela,,Ruido / Mucha gente,8,4,Respiración,,,,,manual');
  assert.match(filas[2], /,Casa,.*,8,,,.*,chat$/);
});

test('CSV: escapa comas, comillas y saltos de línea', () => {
  const csv = aCSV([{ ...base, notas: 'dijo "ya", luego\nse fue', actividad: 'clase; examen' }]);
  assert.match(csv, /"clase; examen"/);
  assert.match(csv, /"dijo ""ya"", luego\nse fue"/);
});

test('CSV: neutraliza fórmulas (inyección en Excel)', () => {
  const csv = aCSV([{ ...base, notas: '=HYPERLINK("http://x")', estrategia_texto: '+1', actividad: '@SUMA' }]);
  assert.ok(!/,=HYPERLINK/.test(csv));
  assert.match(csv, /"'=HYPERLINK\(""http:\/\/x""\)"/);
  assert.match(csv, /,'\+1,/);
  assert.match(csv, /,'@SUMA,/);
});

test('CSV: sin registros solo trae encabezados; acepta Timestamp de Firestore', () => {
  assert.equal(aCSV([]).trim().split('\r\n').length, 1);
  const csv = aCSV([{ ...base, fecha: { toDate: () => new Date('2026-01-02T03:04:00') } }]);
  assert.match(csv, /2026-01-02 03:04/);
});

test('hora del recordatorio', () => {
  assert.deepEqual(leerHora('20:30'), { hora: 20, minuto: 30 });
  assert.deepEqual(leerHora(' 7:05 '), { hora: 7, minuto: 5 });
  assert.deepEqual(leerHora('00:00'), { hora: 0, minuto: 0 });
  for (const malo of ['24:00', '12:60', '8', '8:5', 'ocho', '', null, '-1:00']) assert.equal(leerHora(malo), null, String(malo));
});

test('fuera del celular no se declara nativo ni hay recordatorios', () => {
  assert.equal(esNativo(), false);
  assert.equal(recordatoriosDisponibles(), false);
});
