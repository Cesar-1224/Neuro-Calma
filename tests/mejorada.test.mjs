// Pruebas del modo «respuesta mejorada» del lado de la app (sin Firebase ni red).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MotorInteligente } from '../public/js/motor.js';
import { memoriaVacia } from '../public/js/memoria.js';
import { normalizarModo, debeMejorar, borradorDe, contextoMejorada, estrategiasPara, unirMejorada } from '../public/js/mejorada.js';

const kb = JSON.parse(fs.readFileSync(new URL('../public/base_conocimiento.json', import.meta.url), 'utf8'));
const motor = new MotorInteligente(kb);
const azar = () => 0.3;
const responder = (q, ctx = {}) => { const a = motor.analizar(q, { azar, ...ctx }); return { a, r: motor.responder(q, a, null, { azar, ...ctx }) }; };

test('modo: solo «normal» o «mejorada»; lo desconocido es normal', () => {
  assert.equal(normalizarModo('mejorada'), 'mejorada');
  assert.equal(normalizarModo('normal'), 'normal');
  assert.equal(normalizarModo(null), 'normal');
  assert.equal(normalizarModo('turbo'), 'normal');
});

test('se mejora una respuesta de tema; crisis, registros, patrones y escalas se quedan locales', () => {
  const { r } = responder('me molesta mucho el ruido en la oficina');
  assert.equal(r.intencion, 'topico');
  assert.ok(debeMejorar(r));
  assert.equal(debeMejorar({ ...r, es_crisis: true }), false);
  for (const intencion of ['registrar', 'mis_patrones', 'escala', 'riesgo_check', 'plan']) assert.equal(debeMejorar({ ...r, intencion }), false, intencion);
  assert.equal(debeMejorar({ ...r, pendiente: '__plan', cierre: null }), false, 'pregunta pendiente sin cierre separado');
  const { r: crisis } = responder('ya no quiero vivir');
  assert.equal(debeMejorar(crisis), false);
});

test('el motor separa la pregunta final (cierre) y el borrador la quita', () => {
  const { r } = responder('tengo mucha ansiedad, no puedo mas');
  assert.ok(r.cierre, 'la respuesta de tema trae su cierre');
  assert.ok(r.respuesta.endsWith(r.cierre));
  const b = borradorDe(r);
  assert.ok(!b.includes(r.cierre));
  assert.ok(b.length > 40);
});

test('contexto: borrador, tema, estrategias no vistas, perfil y memoria, sin datos personales', () => {
  const mem = memoriaVacia();
  mem.utiles = { ruido_oficina: { r: [1], s: [] } };
  mem.estrategias = { sensorial: 3 };
  mem.temas = { ansiedad_general: { veces: 1, ultima: Date.now(), vistos: [0], svistos: [] } };
  const perfil = { sentidos: { auditivo: 4, visual: 1 }, calman: ['sensorial', 'presion'], evitar: ['social'], notas: 'privado: mi correo ana@x.com' };
  const { a, r } = responder('el ruido de la oficina me tiene harta, mi cel es 664 123 4567', { memoria: mem });
  const c = contextoMejorada(motor, r, a, { memoria: mem, perfil });
  assert.equal(c.tema, motor.item('ruido_oficina').titulo);
  assert.ok(c.borrador.length > 40);
  assert.ok(!JSON.stringify(c).includes('664 123 4567'), 'sin teléfonos');
  assert.ok(!JSON.stringify(c).includes('privado'), 'sin notas del perfil');
  assert.deepEqual(c.perfil.sensible_a, ['sonidos']);
  assert.deepEqual(c.perfil.le_calman, ['sensorial', 'presion']);
  assert.ok(c.memoria.le_sirvio.length === 1 || r.respuesta_idx === 1);
  assert.ok(c.memoria.temas_previos.includes(motor.item('ansiedad_general').titulo));
  assert.equal(c.estrategias.length, 3);
  const item = motor.item('ruido_oficina');
  assert.ok(!c.estrategias.some(e => e.texto === item.respuestas[r.respuesta_idx].slice(0, 500)), 'no repite la respuesta que ya se dio');
});

test('estrategias: primero lo que le calma; nunca lo que no le sirvió ni lo que quiere evitar', () => {
  const item = motor.item('ruido_oficina');
  const r = { respuesta_idx: 0, seguimiento_idx: null };
  const mem = { ...memoriaVacia(), no_utiles: { ruido_oficina: { r: [1, 2], s: [0] } } };
  const lista = estrategiasPara(item, r, { memoria: mem, perfil: { calman: ['respiracion'], evitar: [] }, maximo: 20 });
  const textos = new Set(lista.map(e => e.texto));
  assert.ok(!textos.has(item.respuestas[0].slice(0, 500)) && !textos.has(item.respuestas[1].slice(0, 500)) && !textos.has(item.seguimiento[0].slice(0, 500)));
});

test('unir: la IA mejora el texto y se conserva la pregunta del motor; si falla, se queda la local', () => {
  const { r } = responder('tengo mucha ansiedad, no puedo mas');
  const local = r.respuesta;
  assert.equal(unirMejorada({ ...r }, null), false);
  assert.equal(unirMejorada({ ...r }, { respuesta: 'corto' }), false);
  const copia = { ...r };
  assert.ok(unirMejorada(copia, { tipo: 'ia', respuesta: 'Se nota que la ansiedad está muy fuerte ahorita. Vamos a bajarla primero con el cuerpo: exhala más largo de lo que inhalas.', proveedor: 'openai' }));
  assert.notEqual(copia.respuesta, local);
  assert.ok(copia.respuesta.endsWith(r.cierre), 'la pregunta de la escala se conserva al final');
  assert.equal(copia.origen, 'mejorada');
  assert.equal(copia.item_id, r.item_id, 'se conserva el tema para la memoria');
  assert.equal(copia.pide_escala, r.pide_escala);
});

test('unir: cuando el motor no entendió, la IA responde sin tema; si la API detecta crisis, manda la crisis', () => {
  const sin = { intencion: 'sin_topico', item_id: null, respuesta: '¿Me cuentas más?', es_crisis: false };
  assert.ok(unirMejorada(sin, { tipo: 'ia', respuesta: 'Suena a que hoy fue un día raro y cansado. ¿Qué fue lo que más te movió?' }));
  assert.equal(sin.intencion, 'ia');
  const r = { intencion: 'topico', item_id: 'estres', respuesta_idx: 1, respuesta: 'x', es_crisis: false };
  assert.ok(unirMejorada(r, { tipo: 'crisis', respuesta: 'Lo que sientes importa. Línea de la Vida 800 911 2000 (24 h) o el 911.' }));
  assert.equal(r.es_crisis, true);
  assert.equal(r.item_id, null);
});
