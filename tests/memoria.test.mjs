// Pruebas de la memoria por persona (js/memoria.js).   Ejecutar:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aplicar, desdeDocumento, memoriaVacia, olvidarConversacion, VERSION_MEMORIA, MAX_APRENDIDAS } from '../public/js/memoria.js';

const respuesta = (extra = {}) => ({ item_id: 'ruido_oficina', respuesta_idx: 2, seguimiento_idx: null, intencion: 'topico', memoria: {}, ...extra });

test('una memoria de la versión anterior se migra sin perder temas, apodo ni estilo', () => {
  const viejo = { temas: { ruido_oficina: { veces: 3, idx: 4, ultima: 1000, conv: 'c1' } }, perfil: { apodo: 'Cesar', estilo: 'corto' },
                  utiles: { ruido_oficina: { r: [1], s: [] } }, ultimo: { item_id: 'ruido_oficina', conv: 'c1', fecha: 1000 } };
  const { mem, migrar } = desdeDocumento(viejo);
  assert.equal(mem.temas.ruido_oficina.veces, 3);
  assert.equal(mem.temas.ruido_oficina.idx, null, 'los índices viejos ya no apuntan a la misma respuesta');
  assert.deepEqual(mem.perfil, { apodo: 'Cesar', estilo: 'corto' });
  assert.deepEqual(mem.utiles, {});
  assert.equal(mem.ultimo.item_id, 'ruido_oficina');
  assert.equal(migrar.version, VERSION_MEMORIA);
  assert.deepEqual(migrar.utiles, {});
});

test('una memoria v5 se lee tal cual y no necesita migrar', () => {
  const doc = { version: 5, temas: { olores: { veces: 1, idx: 2, vistos: [2], svistos: [], ultima: 5, conv: 'c' } }, estrategias: { respiracion: 2 },
                aprendidas: { chipil: 'tristeza' }, utiles: { olores: { r: [2], s: [1] } } };
  const { mem, migrar } = desdeDocumento(doc);
  assert.equal(migrar, null);
  assert.equal(mem.temas.olores.idx, 2);
  assert.equal(mem.estrategias.respiracion, 2);
  assert.equal(mem.aprendidas.chipil, 'tristeza');
  assert.deepEqual(mem.utiles.olores, { r: [2], s: [1] });
});

test('hablar de un tema lo recuerda: veces, últimas variantes vistas y lo último con contenido', () => {
  let { mem, cambios } = aplicar(memoriaVacia(), respuesta(), { conv: 'c1', msg: 'm1', ahora: 10 });
  assert.equal(mem.temas.ruido_oficina.veces, 1);
  assert.deepEqual(mem.temas.ruido_oficina.vistos, [2]);
  assert.deepEqual(mem.ultimo, { item_id: 'ruido_oficina', conv: 'c1', msg: 'm1', r: 2, s: null, fecha: 10 });
  assert.equal(cambios.version, VERSION_MEMORIA);
  ({ mem } = aplicar(mem, respuesta({ respuesta_idx: 3 }), { conv: 'c1', msg: 'm2' }));
  assert.equal(mem.temas.ruido_oficina.veces, 1, 'misma conversación no suma otra vez');
  ({ mem } = aplicar(mem, respuesta({ respuesta_idx: 4 }), { conv: 'c2', msg: 'm3' }));
  assert.equal(mem.temas.ruido_oficina.veces, 2);
  ({ mem } = aplicar(mem, respuesta({ respuesta_idx: 5 }), { conv: 'c2' }));
  ({ mem } = aplicar(mem, respuesta({ respuesta_idx: 6 }), { conv: 'c2' }));
  assert.deepEqual(mem.temas.ruido_oficina.vistos, [3, 4, 5, 6], 'guarda solo las últimas 4');
});

test('«me sirvió» (fuerte): útiles, perfil de estrategias y valoración 9 para todos', () => {
  const fb = { item: 'ruido_oficina', r: 2, s: null, valor: 1, peso: 'fuerte', mensaje_id: 'm1', conv: null, tipo: 'sensorial' };
  const { mem, cambios, valoracion } = aplicar(memoriaVacia(), { item_id: null, memoria: { feedback: fb } }, { conv: 'c1' });
  assert.deepEqual(mem.utiles.ruido_oficina, { r: [2], s: [] });
  assert.equal(mem.estrategias.sensorial, 1);
  assert.deepEqual(valoracion, { conv: 'c1', msg: 'm1', puntos: 9, debil: false });
  assert.deepEqual(cambios.utiles, { ruido_oficina: { r: [2], s: [] } });
});

test('cambiar de opinión mueve la respuesta de «útil» a «no útil»', () => {
  const fb = valor => ({ item: 'ruido_oficina', r: 2, s: null, valor, peso: 'fuerte', mensaje_id: 'm1', tipo: 'sensorial' });
  let { mem } = aplicar(memoriaVacia(), { memoria: { feedback: fb(1) } });
  ({ mem } = aplicar(mem, { memoria: { feedback: fb(-1) } }));
  assert.deepEqual(mem.utiles.ruido_oficina.r, []);
  assert.deepEqual(mem.no_utiles.ruido_oficina.r, [2]);
  assert.equal(mem.estrategias.sensorial, 0);
});

test('señales suaves («gracias», escala que no baja) solo ajustan un poco', () => {
  const fb = { item: 'ruido_oficina', r: 2, s: null, valor: 1, peso: 'debil', mensaje_id: 'm1', tipo: 'respiracion' };
  const { mem, valoracion } = aplicar(memoriaVacia(), { memoria: { feedback: fb } });
  assert.deepEqual(mem.utiles, {}, 'no se marca como útil');
  assert.equal(mem.estrategias.respiracion, 0.34);
  assert.equal(valoracion.puntos, 8);
  assert.equal(valoracion.debil, true);
  const neg = aplicar(memoriaVacia(), { memoria: { feedback: { ...fb, valor: -1 } } });
  assert.equal(neg.valoracion.puntos, 5);
});

test('el perfil de estrategias tiene tope de −5 a 5', () => {
  let mem = memoriaVacia();
  for (let i = 0; i < 10; i++) ({ mem } = aplicar(mem, { memoria: { feedback: { item: 'x', r: i, valor: 1, tipo: 'movimiento' } } }));
  assert.equal(mem.estrategias.movimiento, 5);
});

test('vocabulario aprendido: se guarda una vez y se manda al vocabulario compartido', () => {
  let { mem, vocabulario, cambios } = aplicar(memoriaVacia(), { memoria: { aprende: [{ palabra: 'chipil', tema: 'tristeza' }, { palabra: 'X!', tema: 'y' }] } });
  assert.deepEqual(mem.aprendidas, { chipil: 'tristeza' });
  assert.deepEqual(vocabulario, [{ palabra: 'chipil', tema: 'tristeza' }]);
  assert.deepEqual(cambios.aprendidas, { chipil: 'tristeza' });
  ({ vocabulario } = aplicar(mem, { memoria: { aprende: [{ palabra: 'chipil', tema: 'tristeza' }] } }));
  assert.deepEqual(vocabulario, [], 'la misma persona no suma dos veces');
});

test('el vocabulario personal tiene un máximo', () => {
  const mem = memoriaVacia();
  for (let i = 0; i < MAX_APRENDIDAS; i++) mem.aprendidas['p' + 'a'.repeat(3) + String.fromCharCode(97 + (i % 26)) + String.fromCharCode(97 + Math.floor(i / 26))] = 'tristeza';
  const { vocabulario } = aplicar(mem, { memoria: { aprende: [{ palabra: 'nuevapalabra', tema: 'tristeza' }] } });
  assert.deepEqual(vocabulario, []);
});

test('«olvida todo» borra la memoria', () => {
  const r = aplicar({ ...memoriaVacia(), perfil: { apodo: 'Ana' } }, { memoria: { olvidar: true } });
  assert.deepEqual(r.cambios, { olvidar: true });
  assert.deepEqual(r.mem.perfil, {});
});

test('borrar una conversación olvida los temas que venían solo de ella', () => {
  const mem = memoriaVacia();
  mem.temas = { a: { conv: 'c1' }, b: { conv: 'c2' } };
  mem.ultimo = { item_id: 'a', conv: 'c1' };
  const rutas = olvidarConversacion(mem, 'c1');
  assert.deepEqual(rutas.sort(), ['temas.a', 'ultimo']);
  assert.deepEqual(Object.keys(mem.temas), ['b']);
  assert.equal(mem.ultimo, null);
});

test('saludos y charla no se guardan como temas', () => {
  const { mem } = aplicar(memoriaVacia(), { item_id: 'saludo_inicial', respuesta_idx: 0, intencion: 'topico', memoria: {} });
  assert.deepEqual(mem.temas, {});
});
