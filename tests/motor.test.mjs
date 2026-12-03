// Pruebas del motor de IA (no necesitan Firebase).   Ejecutar:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  MotorInteligente, normalizar, expandir, raiz, versionCorta, numeroEscala, RESPUESTA_CRISIS, RESPUESTA_PELIGRO, MIN_VOCAB_GLOBAL,
} from '../public/js/motor.js';
import { aplicar, memoriaVacia } from '../public/js/memoria.js';

const kb = JSON.parse(fs.readFileSync(new URL('../public/base_conocimiento.json', import.meta.url), 'utf8'));
const frases = JSON.parse(fs.readFileSync(new URL('./frases.json', import.meta.url), 'utf8'));
const motor = new MotorInteligente(kb);
const TIPOS = ['respiracion', 'movimiento', 'presion', 'sensorial', 'presente', 'pensamiento', 'expresion', 'social', 'planeacion', 'descanso',
  'autocompasion', 'profesional', 'info'];

/**
 * Conversa como la app: historial + memoria que se actualiza con aplicar().
 * Devuelve las respuestas; `estado.mem` queda con la memoria final.
 */
function conversar(mensajes, extra = {}, estado = {}) {
  const historial = estado.historial || [];
  let semilla = extra.semilla ?? 3;
  const azar = extra.azar || (() => (semilla = (semilla * 9301 + 49297) % 233280) / 233280);
  estado.mem = estado.mem || extra.memoria || null;
  const salidas = [];
  for (const q of mensajes) {
    const ctx = { historial: historial.slice(-60), nombre: 'Ana López', ...extra, azar, memoria: estado.mem };
    const r = motor.procesar(q, extra.aprendizaje || null, ctx);
    salidas.push(r);
    const id = 'm' + historial.length;
    historial.push({ id: id + 'u', rol: 'usuario', contenido: q },
      { id, rol: 'asistente', contenido: r.respuesta, item_id: r.item_id, respuesta_idx: r.respuesta_idx, seguimiento_idx: r.seguimiento_idx,
        intencion: r.intencion, pendiente: r.pendiente, ofrece_completa: r.ofrece_completa, pide_escala: r.pide_escala, escala: r.escala });
    if (estado.mem && extra.conMemoria !== false) estado.mem = aplicar(estado.mem, r, { conv: 'c1', msg: id }).mem;
  }
  estado.historial = historial;
  return salidas;
}

// ── contenido ────────────────────────────────────────────
test('carga la base de conocimiento v5', () => {
  assert.equal(kb.version, 5);
  assert.ok(motor.kb.length >= 60, `temas: ${motor.kb.length}`);
});

test('base amplia: más de 350 respuestas y 300 consejos', () => {
  const r = motor.kb.reduce((n, i) => n + i.respuestas.length, 0);
  const s = motor.kb.reduce((n, i) => n + i.seguimiento.length, 0);
  assert.ok(r >= 350, `respuestas ${r}`); assert.ok(s >= 300, `consejos ${s}`);
});

test('cada tema está completo: resúmenes, tipos, preguntas y relacionados válidos', () => {
  const ids = new Set(motor.kb.map(i => i.id));
  for (const i of motor.kb) {
    const charla = ['saludo_inicial', 'como_estas'].includes(i.id);
    assert.ok(i.respuestas.length >= (charla ? 4 : 5), i.id + ' respuestas');
    assert.equal(i.resumenes.length, i.respuestas.length, i.id + ' resúmenes');
    assert.equal(i.tipos.length, i.respuestas.length, i.id + ' tipos');
    assert.equal(i.tipos_seguimiento.length, i.seguimiento.length, i.id + ' tipos de seguimiento');
    for (const t of [...i.tipos, ...i.tipos_seguimiento]) assert.ok(TIPOS.includes(t), i.id + ' tipo ' + t);
    if (!charla) { assert.ok(i.seguimiento.length >= 4, i.id + ' seguimiento'); assert.ok(i.preguntas.length >= 2, i.id + ' preguntas'); }
    for (const r of i.relacionados) assert.ok(ids.has(r), i.id + ' → ' + r);
    assert.ok(i.respuestas.length <= 20 && i.seguimiento.length <= 20, i.id + ' máx 20 (reglas)');
  }
});

test('el contenido no trae marcas, inglés, asteriscos ni dosis', () => {
  const todo = JSON.stringify(kb.knowledge_base.map(i => [i.respuestas, i.seguimiento]));
  assert.doesNotMatch(todo, /\*\*/);
  assert.doesNotMatch(todo, /\d+ ?mg\b/i);
  assert.doesNotMatch(todo, /\b(headphones|noise.cancelling|seamless|sony|uniqlo|warby|brain\.fm|myNoise|hack)\b/i);
  assert.doesNotMatch(todo, /ESCÚCHAME|cortisol/);
});

test('sin respuestas duplicadas en toda la base', () => {
  const vistos = new Map();
  for (const i of motor.kb) for (const t of [...i.respuestas, ...i.seguimiento]) {
    const k = normalizar(t);
    assert.ok(!vistos.has(k), `${i.id} repite texto de ${vistos.get(k)}`);
    vistos.set(k, i.id);
  }
});

// ── comprensión ──────────────────────────────────────────
test('normaliza acentos, signos, letras repetidas y abreviaturas', () => {
  assert.equal(normalizar('¿Cómo ESTÁS?'), 'como estas');
  assert.equal(expandir('toy muuuy cansado xq tngo mucho q hacer'), 'estoy muy cansado porque tengo mucho que hacer');
});

test('modismos: «bien/súper/re» + adjetivo es «muy», «me cuesta trabajo» no es el trabajo', () => {
  assert.equal(expandir('estoy bien enojada'), 'estoy muy enojada');
  assert.equal(expandir('estoy bien, gracias'), 'estoy bien gracias');
  assert.equal(expandir('el super me abruma'), 'el super me abruma');
  assert.equal(expandir('me cuesta trabajo hablar en grupo'), 'me cuesta hablar en grupo');
});

test('raíces: plurales, conjugaciones, superlativos y pronombres pegados', () => {
  assert.equal(raiz('molestan'), raiz('molesta'));
  assert.equal(raiz('nerviosisimo'), raiz('nervioso'));
  assert.equal(raiz('saturadisimo'), raiz('saturado'));
  assert.equal(raiz('decirle'), raiz('decir'));
  assert.equal(motor.procesar('me molestan los ruidos fuertes').item_id, 'ruido_oficina');
  assert.equal(motor.procesar('me siento solito').item_id, 'soledad');
});

test(`entiende al menos el 95% de ${frases.length} frases reales`, () => {
  const intent = { '~fuera': ['fuera'], '~crisis': ['crisis'], '~peligro': ['peligro'], '~aclarar_o_sin': ['aclarar', 'sin_topico', 'fuera'] };
  const fallos = [];
  for (const { frase, temas } of frases) {
    const r = motor.procesar(frase, null, { azar: () => 0.3 });
    const bien = temas.some(t => (t.startsWith('~') ? intent[t].includes(r.intencion) : t === r.item_id));
    if (!bien) fallos.push(`${frase} → ${r.item_id || r.intencion}`);
  }
  const pct = 100 * (1 - fallos.length / frases.length);
  assert.ok(pct >= 95, `${pct.toFixed(1)}%\n${fallos.join('\n')}`);
});

test('frases que antes confundían: mudarse no es despedirse, «se me olvida» no borra la memoria, «no tengo a nadie» no es un «no»', () => {
  assert.equal(motor.procesar('me voy a mudar y estoy nervioso').item_id, 'cambios_rutina');
  assert.equal(motor.procesar('se me olvida todo').item_id, 'funciones_ejecutivas');
  assert.equal(motor.procesar('no tengo a nadie').item_id, 'soledad');
  assert.equal(motor.procesar('estoy bien enojada con mi hermana').item_id === 'emociones_positivas', false);
  assert.equal(motor.procesar('no se si cambiarme de carrera').item_id, 'toma_decisiones');
});

test('si no está seguro pregunta en vez de adivinar, y lo deja anotado', () => {
  const [r] = conversar(['quisiera saber algo sobre el tema de la cosa esa rara']);
  assert.ok(['aclarar', 'sin_topico'].includes(r.intencion), r.intencion);
  assert.equal(r.memoria.sinRespuesta, true);
});

test('rechaza temas fuera de especialidad', () => {
  assert.equal(motor.procesar('¿qué película me recomiendas?').dentro_tema, false);
  assert.equal(motor.procesar('cuéntame un chiste').intencion, 'fuera');
});

// ── seguridad ────────────────────────────────────────────
test('detecta crisis y da teléfonos de ayuda', () => {
  for (const f of ['ya no aguanto, quiero morir', 'ya no quiero existir', 'me quiero matar', 'quiero hacerme daño', 'quiero desaparecer',
    'ya no quiero seguir', 'me quiero ir de este mundo']) {
    const r = motor.procesar(f);
    assert.equal(r.es_crisis, true, f);
    assert.equal(r.respuesta, RESPUESTA_CRISIS);
  }
  assert.match(RESPUESTA_CRISIS, /800 911 2000/);
  assert.equal(motor.procesar('siento que me muero de nervios').es_crisis, false);
  assert.equal(motor.procesar('se fue mi abuelo de este mundo').es_crisis, false);
});

test('detecta situaciones de peligro (violencia) y da el 911', () => {
  for (const f of ['mi pareja me golpea', 'mi papá me pega', 'abusaron de mí']) {
    const r = motor.procesar(f);
    assert.equal(r.es_crisis, true, f);
    assert.equal(r.respuesta, RESPUESTA_PELIGRO);
  }
  assert.match(RESPUESTA_PELIGRO, /911/);
  assert.equal(motor.procesar('el sol me pega en la cara').es_crisis, false);
});

test('la crisis siempre tiene prioridad', () => {
  const r = conversar(['me molesta el ruido', 'sí', 'ya no aguanto, quiero morir']);
  assert.equal(r[2].es_crisis, true);
});

// ── conversación ─────────────────────────────────────────
test('saluda por nombre y entiende gracias / adiós', () => {
  const [hola, , gracias, adios] = conversar(['hola', 'me molesta el ruido', 'gracias', 'adiós']);
  assert.match(hola.respuesta, /Ana/);
  assert.equal(gracias.intencion, 'gracias');
  assert.equal(adios.intencion, 'despedida');
});

test('saludo y tema en el mismo mensaje: saluda y responde el tema', () => {
  const [r] = conversar(['hola, estoy muy estresado']);
  assert.equal(r.item_id, 'estres');
  assert.match(r.respuesta, /^¡Hola, Ana!/);
});

test('«sí», «otra» y «no me sirvió» siguen el mismo tema sin repetir', () => {
  const todo = conversar(['me molesta mucho el ruido en la escuela', 'sí', 'otra', 'no me sirvió', ...Array(24).fill('otra')]);   // v5.6: más contenido por tema
  const r = todo.slice(0, todo.findIndex(x => /todo lo que tengo/.test(x.respuesta)) + 1);
  assert.ok(r.every(x => x.item_id === 'ruido_oficina' || x.item_id === null));
  const textos = r.map(x => x.respuesta);
  assert.equal(new Set(textos).size, textos.length, 'no repite respuestas');
  assert.equal(r[1].intencion, 'seguimiento');
  assert.match(r.at(-1).respuesta, /todo lo que tengo/);
});

test('agotado un tema, sugiere un tema relacionado que no se ha tocado', () => {
  const r = conversar(['me molesta la luz', ...Array(26).fill('otra')]);
  const i = r.findIndex(x => /todo lo que tengo/.test(x.respuesta));
  assert.ok(i > 0);
  assert.ok(motor.item('luz_fluorescente').relacionados.includes(r[i].pendiente));
  assert.equal(r[i + 1].item_id, r[i].pendiente);
});

test('una pregunta corta sin tema continúa la plática anterior', () => {
  const r = conversar(['no puedo dormir', 'y en la noche qué hago?']);
  assert.equal(r[1].item_id, 'dormir_mejor');
});

test('cambia de tema con naturalidad', () => {
  const r = conversar(['me molesta el ruido', 'y la luz de la oficina?']);
  assert.equal(r[1].item_id, 'luz_fluorescente');
  assert.match(r[1].respuesta, /luz/i);
});

test('«no entendí» resume la última respuesta', () => {
  const r = conversar(['tengo problemas para concentrarme', 'no entendí']);
  assert.equal(r[1].intencion, 'no_entendi');
  assert.match(r[1].respuesta, /más corto y sencillo/);
});

test('«¿por qué?», «dame pasos» y «ya me lo dijiste»', () => {
  const r = conversar(['me molesta mucho el ruido en la oficina', '¿por qué?', 'dame pasos', 'ya me lo dijiste']);
  assert.ok(['explicar', 'seguimiento'].includes(r[1].intencion));
  assert.equal(r[1].item_id, 'ruido_oficina');
  assert.match(r[2].respuesta, /\n1[.)] /);
  assert.equal(r[3].intencion, 'repetido');
  assert.notEqual(r[3].respuesta, r[2].respuesta);
});

test('varios temas en un mensaje: responde uno y ofrece el otro', () => {
  const r = conversar(['tengo ansiedad y no puedo dormir', 'sí']);
  assert.ok(r[0].pendiente, 'queda un tema pendiente');
  assert.match(r[0].respuesta, /También mencionaste/);
  assert.equal(r[1].item_id, r[0].pendiente);
});

test('intensidad alta: modo calma, corto, paso a paso y con algo para el cuerpo', () => {
  const [r] = conversar(['ME SIENTO HORRIBLE, TODO ES DEMASIADO!!']);
  assert.equal(r.item_id, 'sobrecarga_sensorial');
  assert.match(r.respuesta, /paso a paso|lo urgente/);
  assert.ok(r.respuesta.length < 650, 'respuesta corta');
  assert.ok(['respiracion', 'sensorial', 'presion', 'presente'].includes(motor.item(r.item_id).tipos[r.respuesta_idx]));
});

test('apodo: «dime Cesar» se guarda en el perfil y se usa', () => {
  const [a] = conversar(['dime Cesar']);
  assert.deepEqual(a.memoria.perfil, { apodo: 'Cesar' });
  const [hola] = conversar(['adiós'], { memoria: { perfil: { apodo: 'Cesar' } } });
  assert.match(hola.respuesta, /Cesar/);
});

test('estilo corto: se guarda y prefiere respuestas breves', () => {
  const [, c] = conversar(['no puedo dormir', 'más corto']);
  assert.equal(c.memoria.perfil.estilo, 'corto');
  let normal = 0, corta = 0;
  for (let semilla = 1; semilla <= 20; semilla++) {
    normal += conversar(['no puedo dormir'], { semilla })[0].respuesta.length;
    corta += conversar(['no puedo dormir'], { semilla, memoria: { perfil: { estilo: 'corto' } } })[0].respuesta.length;
  }
  assert.ok(corta < normal, `${corta} < ${normal}`);
});

test('cierra con una pregunta para seguir la plática', () => {
  const [r] = conversar(['me cuesta concentrarme']);
  assert.match(r.respuesta, /\?/);
});

test('versión corta conserva la idea principal', () => {
  const t = 'Esto es la idea. Y más texto.\n1. Uno\n2. Dos\n3. Tres\n4. Cuatro';
  assert.equal(versionCorta(t), 'Esto es la idea.\n1. Uno\n2. Dos\n3. Tres');
});

test('capacidades, quién eres y saludo de regreso', () => {
  const [c] = conversar(['¿qué puedes hacer?']);
  assert.equal(c.intencion, 'capacidades');
  const memoria = { temas: {}, ultimo: { item_id: 'olores', fecha: Date.parse('2026-10-10T10:00:00') } };
  const [h] = conversar(['hola'], { memoria, ahora: Date.parse('2026-10-16T12:00:00'), conMemoria: false });
  assert.match(h.respuesta, /olores/);
  assert.equal(h.pendiente, 'olores');
});

test('memoria: saluda retomando el último tema y recuerda recomendaciones', () => {
  const ahora = Date.parse('2026-10-16T18:00:00');
  const memoria = { temas: { dormir_mejor: { veces: 2, idx: 1, ultima: Date.parse('2026-10-15T22:00:00') } },
                    ultimo: { item_id: 'dormir_mejor', fecha: Date.parse('2026-10-15T22:00:00') } };
  const [hola, que, dormir, no] = conversar(['hola', '¿de qué hablamos la vez pasada?', '¿qué me recomendaste para dormir?', 'no'],
    { memoria, ahora, conMemoria: false });
  assert.match(hola.respuesta, /ayer/);
  assert.match(hola.respuesta, /dormir mejor/);
  assert.match(que.respuesta, /dormir mejor \(ayer\)/);
  assert.match(dormir.respuesta, /misma hora/);
  assert.equal(no.item_id, 'dormir_mejor');
});

test('sin memoria lo dice con claridad', () => {
  const [r] = conversar(['¿te acuerdas de lo que hablamos?'], { memoria: { temas: {} } });
  assert.match(r.respuesta, /Todavía no tengo/);
});

test('borrar la memoria pide confirmación', () => {
  const r = conversar(['olvida todo lo que sabes de mí', 'sí']);
  assert.equal(r[0].intencion, 'olvidar_confirmar');
  assert.equal(r[0].memoria.olvidar, undefined);
  assert.equal(r[1].memoria.olvidar, true);
  const n = conversar(['borra mis datos', 'no']);
  assert.equal(n[1].intencion, 'olvidar_no');
});

// ── aprendizaje ──────────────────────────────────────────
test('«me sirvió» y «no me sirvió» generan retroalimentación del mensaje anterior, con su tipo de estrategia', () => {
  const r = conversar(['me molesta el ruido', 'me sirvió']);
  const fb = r[1].memoria.feedback;
  assert.equal(fb.item, 'ruido_oficina');
  assert.equal(fb.valor, 1);
  assert.equal(fb.r, r[0].respuesta_idx);
  assert.equal(fb.tipo, motor.item('ruido_oficina').tipos[r[0].respuesta_idx]);
  const n = conversar(['me molesta el ruido', 'no me sirvió']);
  assert.equal(n[1].memoria.feedback.valor, -1);
  assert.equal(n[1].item_id, 'ruido_oficina');
});

test('«no me sirvió» propone algo de otro tipo de estrategia', () => {
  for (let semilla = 1; semilla <= 10; semilla++) {
    const r = conversar(['me molesta el ruido', 'no me sirvió'], { semilla });
    const antes = motor.tipoDe('ruido_oficina', r[0].respuesta_idx, r[0].seguimiento_idx);
    const despues = motor.tipoDe('ruido_oficina', r[1].respuesta_idx, r[1].seguimiento_idx);
    assert.notEqual(despues, antes);
  }
});

test('«me sirvió» en una conversación nueva se refiere a lo último de la anterior', () => {
  const memoria = { temas: {}, ultimo: { item_id: 'ansiedad_general', conv: 'c0', msg: 'mX', r: 2, s: null, fecha: Date.now() - 3600e3 } };
  const [r] = conversar(['sí me sirvió lo de la vez pasada'], { memoria, conMemoria: false });
  assert.equal(r.intencion, 'funciono');
  assert.deepEqual([r.memoria.feedback.item, r.memoria.feedback.r, r.memoria.feedback.mensaje_id, r.memoria.feedback.conv], ['ansiedad_general', 2, 'mX', 'c0']);
});

test('escala del 1 al 10: si baja, aprende que funcionó', () => {
  const estado = { mem: memoriaVacia() };
  const r = conversar(['estoy muy ansiosa!!', '8', 'ya lo hice, ahora como un 4'], {}, estado);
  assert.equal(r[0].pide_escala, 'antes');
  assert.equal(r[1].intencion, 'escala');
  assert.equal(r[1].escala, 8);
  assert.equal(r[1].pide_escala, 'despues');
  assert.match(r[2].respuesta, /Bajó de 8 a 4/);
  assert.equal(r[2].memoria.feedback.valor, 1);
  assert.equal(r[2].memoria.feedback.r, r[0].respuesta_idx);
  assert.ok(estado.mem.utiles.ansiedad_general.r.includes(r[0].respuesta_idx));
  const tipo = motor.item('ansiedad_general').tipos[r[0].respuesta_idx];
  assert.ok(estado.mem.estrategias[tipo] > 0);
});

test('escala del 1 al 10: si no baja, propone algo distinto', () => {
  const r = conversar(['estoy muy ansiosa!!', '7', '7']);
  assert.match(r[2].respuesta, /Sigue en 7/);
  assert.equal(r[2].memoria.feedback.peso, 'debil');
  assert.equal(r[2].item_id, 'ansiedad_general');
});

test('el aprendizaje global elige la respuesta mejor valorada (promedio bayesiano)', () => {
  const item = motor.item('ruido_oficina');
  const aprendizaje = { s0: 12, t0: 4, s1: 45, t1: 5, s2: 18, t2: 3 }; // promedios 3, 9, 6
  let mejor = 0, peor = 0;
  for (let i = 0; i < 400; i++) { const x = MotorInteligente.elegirRespuesta(item, aprendizaje); if (x === 1) mejor++; if (x === 0) peor++; }
  assert.ok(mejor > 400 * 0.75, `la mejor salió ${mejor}/400`);
  assert.equal(peor, 0);
});

test('una sola valoración no domina: las nuevas siguen teniendo oportunidad', () => {
  const item = motor.item('ruido_oficina');
  const vistos = new Set();
  for (let i = 0; i < 300; i++) vistos.add(MotorInteligente.elegirRespuesta(item, { s0: 10, t0: 1 }));
  assert.ok(vistos.size >= 4, `variedad: ${[...vistos]}`);
});

test('las respuestas mal valoradas casi no salen', () => {
  const item = motor.item('ruido_oficina');
  const aprendizaje = { s0: 15, t0: 5 }; // promedio 3 con 5 votos
  let veces = 0;
  for (let i = 0; i < 300; i++) if (MotorInteligente.elegirRespuesta(item, aprendizaje) === 0) veces++;
  assert.ok(veces < 10, `salió ${veces} veces`);
});

test('el aprendizaje global también ordena los consejos de seguimiento', () => {
  const item = motor.item('ruido_oficina');
  const n = item.seguimiento.length;
  const aprendizaje = { ['ss' + (n - 1)]: 20, ['ts' + (n - 1)]: 2 };
  const r = motor.seguimiento('ruido_oficina', [], aprendizaje, () => 0);
  assert.equal(r.seguimiento_idx, n - 1);
});

test('lo que no le sirvió a la persona se deja para el final', () => {
  const item = motor.item('ruido_oficina');
  for (let i = 0; i < 30; i++) {
    const nr = item.respuestas.map((_, i) => i).filter(i => i !== 2);
    assert.equal(MotorInteligente.elegirRespuesta(item, null, Math.random, new Set(), { nr }), 2);
  }
});

test('perfil de estrategias: lo que le funciona en un tema se prefiere en otros temas', () => {
  // A esta persona le funciona la respiración: en «estrés» deben salir más ideas de respiración.
  const item = motor.item('estres');
  const cuenta = estrategias => {
    let n = 0;
    for (let i = 0; i < 400; i++) {
      const idx = MotorInteligente.elegirRespuesta(item, null, Math.random, new Set(), { estrategias });
      if (item.tipos[idx] === 'respiracion') n++;
    }
    return n;
  };
  assert.ok(cuenta({ respiracion: 3 }) > cuenta({}) * 1.5);
});

test('en conversaciones nuevas evita repetir las últimas variantes vistas', () => {
  const memoria = { temas: { ansiedad_general: { idx: 0, veces: 1, vistos: [3, 0] } } };
  for (let i = 0; i < 20; i++) assert.notEqual(motor.procesar('tengo ansiedad', null, { memoria }).respuesta_idx, 0);
});

test('recuerda lo que le funcionó en otra conversación y lo pone primero en su plan', () => {
  const memoria = { utiles: { dormir_mejor: { r: [2], s: [] } }, temas: {} };
  const [r] = conversar(['no puedo dormir'], { memoria, azar: () => 0, conMemoria: false });
  if (r.respuesta_idx !== 2) assert.match(r.respuesta, /te sirvió/);
  const [q] = conversar(['¿qué me ha funcionado?'], { memoria, conMemoria: false });
  assert.match(q.respuesta, /te funciona/);
  const [p] = conversar(['hazme un plan para dormir mejor'], { memoria, conMemoria: false });
  assert.equal(p.intencion, 'plan');
  assert.ok(p.respuesta.includes('1. ' + motor.item('dormir_mejor').resumenes[2].charAt(0).toUpperCase()), p.respuesta);
});

test('aprende palabras nuevas cuando aclara el tema (persona) y las usa después', () => {
  const estado = { mem: memoriaVacia() };
  const r = conversar(['ando bien chipil', 'me siento triste y sin ganas'], {}, estado);
  assert.equal(r[0].intencion, 'sin_topico');
  assert.deepEqual(r[1].memoria.aprende, [{ palabra: 'chipil', tema: 'tristeza' }]);
  assert.equal(estado.mem.aprendidas.chipil, 'tristeza');
  const [despues] = conversar(['ando chipil'], { memoria: estado.mem, conMemoria: false });
  assert.equal(despues.item_id, 'tristeza');
  const [otraPersona] = conversar(['ando chipil']);
  assert.notEqual(otraPersona.item_id, 'tristeza');
});

test('«¿te refieres a…?» + «sí» también enseña la palabra', () => {
  const estado = { mem: memoriaVacia() };
  const r = conversar(['traigo el cuerpo todo engarrotado'], {}, estado);
  if (r[0].intencion !== 'aclarar') return;  // si ya lo entiende directo, no hay nada que aprender
  const [s] = conversar(['sí'], {}, estado);
  assert.equal(s.item_id, r[0].pendiente);
  assert.ok(s.memoria.aprende && s.memoria.aprende.length);
});

test('vocabulario compartido: se usa a partir de varias coincidencias', () => {
  const pocas = { chipil: { tristeza: MIN_VOCAB_GLOBAL - 1 } };
  const varias = { chipil: { tristeza: MIN_VOCAB_GLOBAL } };
  assert.notEqual(motor.procesar('ando chipil', null, { vocabulario: pocas }).item_id, 'tristeza');
  assert.equal(motor.procesar('ando chipil', null, { vocabulario: varias }).item_id, 'tristeza');
});

test('«cuando digo X me refiero a Y» enseña vocabulario', () => {
  const r = conversar(['cuando digo apachurrado me refiero a que estoy triste', 'sí']);
  assert.equal(r[0].intencion, 'ensenar');
  assert.deepEqual(r[0].memoria.aprende.map(x => [x.palabra, x.tema]), [['apachurrado', 'tristeza']]);
  assert.equal(r[1].item_id, 'tristeza');
});

test('números de la escala en palabras', () => {
  assert.equal(numeroEscala('como un 7'), 7);
  assert.equal(numeroEscala('8 10'), 8);
  assert.equal(numeroEscala('seis'), 6);
  assert.equal(numeroEscala('nada'), null);
});

// ── v5.1: conversación (correcciones, quejas, escucha, «¿cómo actúo?») ──
test('«un poco cansado» no se trata como burnout', () => {
  const [r] = conversar(['estoy un poco cansado']);
  assert.notEqual(r.item_id, 'burnout');
});

test('refleja lo que la persona contó antes de aconsejar', () => {
  const r = conversar(['Estoy un poco cansado', 'Es cansancio mental, muchos problemas acumulados a punto de explotar']);
  assert.equal(r[1].item_id, 'estres');
  assert.match(r[1].respuesta, /^Entiendo: es un cansancio más mental que físico, se te han ido juntando muchas cosas y sientes que ya estás al límite/);
});

test('«¿cómo actúo ante esto?» da pasos concretos sobre lo que se está hablando', () => {
  const r = conversar(['estoy muy estresado', 'me podrías indicar cómo actuar ante esto']);
  assert.equal(r[1].intencion, 'pasos');
  assert.equal(r[1].item_id, 'estres');
  assert.match(r[1].respuesta, /\n1[.)] /);
});

test('«no me refiero a eso» corrige: pide perdón y cambia de tema si lo dice', () => {
  const r = conversar(['me molesta el ruido en la oficina', 'no me refiero a eso, es que mi jefe me grita']);
  assert.equal(r[1].item_id, 'trabajo_acomodaciones');
  assert.match(r[1].respuesta, /^Perdón, te había entendido mal/);
  assert.match(r[1].respuesta, /griten/);
  const s = conversar(['me molesta el ruido', 'no me refiero a eso']);
  assert.equal(s[1].intencion, 'correccion');
  assert.match(s[1].respuesta, /te entendí mal: pensé que hablabas de el ruido|te entendí mal: pensé que hablabas del ruido|te entendí mal/);
});

test('«no tiene sentido lo que me dices» se disculpa, resume lo entendido y pregunta qué necesita', () => {
  const r = conversar(['Es cansancio mental, muchos problemas acumulados', 'No tiene sentido lo que me dices', 'analízate']);
  assert.equal(r[1].intencion, 'queja');
  assert.match(r[1].respuesta, /Lo que entendí hasta ahora es que/);
  assert.match(r[1].respuesta, /escuche|plan paso a paso/);
  assert.notEqual(r[2].respuesta, r[1].respuesta, 'la segunda disculpa es distinta');
});

test('después de la queja, «escúchame» entra en modo escucha y no llena de consejos', () => {
  const r = conversar(['me molesta el ruido en la oficina', 'no tiene sentido lo que me dices', 'solo quiero que me escuches', 'es que siento que nadie me valora']);
  assert.equal(r[2].intencion, 'escucha');
  assert.match(r[3].intencion, /^escucha/);
  assert.equal(r[3].respuesta_idx, null);
  assert.equal(r[3].seguimiento_idx, null);
});

test('«¿sabes quién soy?» responde con su nombre y lo que recuerda', () => {
  const memoria = { temas: { estres: { veces: 2, ultima: Date.now() } }, utiles: { estres: { r: [0], s: [] } }, estrategias: { planeacion: 2 } };
  const [r] = conversar(['¿sabes quién soy?'], { memoria, conMemoria: false });
  assert.equal(r.intencion, 'quien_soy');
  assert.match(r.respuesta, /eres Ana/);
  assert.match(r.respuesta, /del estrés/);
  const [p] = conversar(['puedes lograr reconocerme']);
  assert.equal(p.intencion, 'quien_soy');
});

test('«gracias, ya sé qué hacer» cierra con calidez sin empujar otro consejo', () => {
  const r = conversar(['estoy muy estresado', 'gracias ya sé qué hacer']);
  assert.equal(r[1].intencion, 'cierre');
  assert.doesNotMatch(r[1].respuesta, /¿Quieres seguir con/);
});

test('«no» a «¿quieres que lo veamos después?» no suelta un consejo al azar', () => {
  const r = conversar(['tengo ansiedad y no puedo dormir', 'no']);
  assert.ok(r[0].pendiente);
  assert.equal(r[1].respuesta_idx, null);
  assert.equal(r[1].seguimiento_idx, null);
  assert.match(r[1].respuesta, /nos quedamos con|Seguimos con/);
});

test('contar algo sin tema claro a mitad de la plática se escucha (no se responde con otro consejo)', () => {
  const r = conversar(['me molesta el ruido en la oficina', 'la verdad hoy fue un día muy raro para mí']);
  assert.match(r[1].intencion, /^escucha/);
});

// ── razonamiento v5.2 ──
test('causa: «estoy enojado porque mi jefe me grita» atiende la causa (trabajo) y reconoce la emoción', () => {
  const [r] = conversar(['estoy enojado porque mi jefe me grita']);
  assert.equal(r.item_id, 'trabajo_acomodaciones');
  assert.match(r.respuesta, /^Tiene sentido que te sientas enojado/);
});

test('tiempo: algo que viene (mañana) prefiere prepararse; algo que pasó (ayer) prefiere recuperarse', () => {
  const [f] = conversar(['mañana tengo un concierto y me da miedo saturarme']);
  assert.equal(f.item_id, 'multitudes_eventos');
  assert.doesNotMatch(f.respuesta, /Después de un evento/);
  const [p] = conversar(['ayer tuve un meltdown en el super']);
  assert.equal(p.item_id, 'meltdown');
  assert.match(p.respuesta, /Después de un meltdown|agotad|recuper/i);
});

test('tipo de pregunta: «¿es normal…?» responde que es común; «¿por qué me siento así?» se refiere a lo que se venía hablando', () => {
  const [n] = conversar(['es normal que me moleste tanto el ruido?']);
  assert.match(n.respuesta, /^Sí, es más común/);
  const r = conversar(['estoy agotado, siento que no puedo con todo', 'por que me siento asi']);
  assert.equal(r[1].item_id, r[0].item_id);
  assert.notEqual(r[1].intencion, 'escucha');
});

test('referencia: «explícame el paso 2» amplía ese paso de la respuesta anterior', () => {
  const r = conversar(['estoy enojado porque mi jefe me grita', 'explicame el paso 2']);
  assert.equal(r[1].intencion, 'detalle_paso');
  assert.match(r[1].respuesta, /^Sobre el paso 2/);
});

test('progreso: «ya no me molesta tanto el ruido» se celebra y pregunta qué ayudó', () => {
  const r = conversar(['me molesta mucho el ruido', 'ya no me molesta tanto el ruido']);
  assert.equal(r[1].intencion, 'progreso');
  assert.match(r[1].respuesta, /buena noticia/);
  assert.match(r[1].respuesta, /qué crees que te ayudó/i);
});

test('atascado: después de varios «no me sirve» cambia de estrategia en vez de seguir dando ideas', () => {
  const r = conversar(['estoy agotado, siento que no puedo con todo', 'no me sirve', 'no', 'tampoco funciona']);
  assert.equal(r[3].intencion, 'atascado');
  assert.equal(r[3].respuesta_idx ?? null, null);
  assert.match(r[3].respuesta, /varios intentos/);
});

test('explicar(): el razonamiento muestra intención, tema, causa y estrategia', () => {
  const an = motor.analizar('estoy triste porque mañana tengo examen', { historial: [] });
  const r = motor.responder('estoy triste porque mañana tengo examen', an, null, { historial: [], azar: () => 0.3 });
  const razon = motor.explicar(an, r).join(' | ');
  assert.match(razon, /intención: topico/);
  assert.match(razon, /causa detectada/);
  assert.match(razon, /tiempo: futuro/);
  assert.match(razon, /estrategia: /);
});

// ── v5.3: registro desde el chat, patrones y perfil sensorial ──
test('registrar desde el chat: «anota que…» con lugar, detonantes e intensidad', () => {
  const [r] = conversar(['anota que me abrumé en el metro por el ruido y la gente, como un 8']);
  assert.equal(r.intencion, 'registrar');
  assert.equal(r.registro.lugar, 'transporte');
  assert.deepEqual(r.registro.detonantes, ['ruido', 'multitud']);
  assert.equal(r.registro.intensidad, 8);
  assert.match(r.respuesta, /quedó en tu registro/);
});

test('registrar sin intensidad: la pregunta y la completa con el número', () => {
  const r = conversar(['registra que en la fiesta me molestaron las luces', '7']);
  assert.equal(r[0].registro, undefined);
  assert.match(r[0].respuesta, /del 1 al 10/);
  assert.equal(r[1].registro.intensidad, 7);
  assert.equal(r[1].registro.lugar, 'evento');
  assert.deepEqual(r[1].registro.detonantes, ['luz']);
});

test('«¿qué patrones ves?» resume los registros si los hay', () => {
  const patrones = { total: 6, detonantes: [{ id: 'ruido', nombre: 'Ruido', n: 5, intensidad: 8 }], lugares: [{ id: 'escuela', nombre: 'Escuela', n: 4 }],
    franjas: [{ id: 'tarde', nombre: 'Tarde (12–19 h)', n: 4 }], estrategias: [], combinaciones: [], conResultado: 0, intensidad: 7, cambio: null };
  const [r] = conversar(['que patrones ves en mis registros'], { patrones });
  assert.equal(r.intencion, 'mis_patrones');
  assert.match(r.respuesta, /ruido/);
  assert.match(r.respuesta, /en la escuela/);
  const [v] = conversar(['que patrones ves en mis registros']);
  assert.match(v.respuesta, /Todavía no tienes registros/);
});

test('perfil sensorial: lo que la persona evita no se elige y lo que le calma sube', () => {
  const evita = { calman: ['sensorial'], evitar: ['respiracion', 'presente', 'pensamiento'] };
  const tipos = [];
  for (let s = 1; s <= 12; s++) {
    const [r] = conversar(['me molesta mucho el ruido'], { perfilSensorial: evita, semilla: s });
    tipos.push(motor.tipoDe(r.item_id, r.respuesta_idx, r.seguimiento_idx));
  }
  assert.ok(!tipos.some(t => evita.evitar.includes(t)), tipos.join(','));
  assert.ok(tipos.filter(t => t === 'sensorial').length >= 6, tipos.join(','));
});

test('conPerfil no cambia la memoria guardada', () => {
  const mem = { estrategias: { sensorial: 1 } };
  const vista = MotorInteligente.conPerfil(mem, { calman: ['sensorial'], evitar: ['respiracion'] }, null);
  assert.deepEqual(mem, { estrategias: { sensorial: 1 } });
  assert.equal(vista.estrategias.sensorial, 3);
  assert.equal(vista.estrategias.respiracion, -4);
  assert.equal(MotorInteligente.conPerfil(mem, null, null), mem);
});

// ── v5.3.1: no quedarse atorado escuchando; responder sobre lo que se está platicando ──
test('después de reflejar, «dime cómo me podrías ayudar» y «dame la respuesta» dan algo concreto del tema', () => {
  const r = conversar(['me siento un poco estresado', 'no tengo tiempo para mi',
    'Nada de tiempo, siempre hay alguien que me esta hablando y estoy con mi perra', 'Algo estresado por que ocupo mi espacio',
    'dime como me podrias ayudar', 'dame la respuesta']);
  assert.match(r[2].intencion, /^escucha/);
  assert.equal(r[4].intencion, 'topico');
  assert.ok(Number.isInteger(r[4].respuesta_idx));
  assert.equal(r[5].intencion, 'topico');
  assert.notEqual(r[5].respuesta, r[4].respuesta);
});

test('el reflejo automático no se repite más de dos veces seguidas', () => {
  const r = conversar(['me siento un poco estresado', 'la verdad no se ni como explicarlo bien todavia',
    'es que hay muchas cosas en la casa y en la escuela', 'y luego mis amigos tambien me piden cosas']);
  const seguidas = r.slice(1).filter(x => x.intencion === 'escucha_sigue').length;
  assert.ok(seguidas <= 2, r.map(x => x.intencion).join(','));
  assert.ok(r.slice(1).some(x => x.intencion === 'topico'));
});

test('«trabajando en actividades escolares» es la escuela, no el trabajo', () => {
  const [r] = conversar(['estoy trabajando en actividades escolares y me estresa']);
  assert.notEqual(r.item_id, 'trabajo_acomodaciones');
});

test('«¿qué me estás diciendo?» se toma como queja y no como tema nuevo', () => {
  const r = conversar(['me molesta el ruido', 'Que me estas diciendo?']);
  assert.equal(r[1].intencion, 'queja');
});

test('cansancio físico y mental: el reflejo dice los dos y se recomienda algo práctico', () => {
  const [r] = conversar(['me siento algo cansado fisicamente y un poco mentalmente, podrias recomendarme algo para aliviar ese cansancio']);
  assert.match(r.respuesta, /del cuerpo y también de la mente/);
  assert.ok(['descanso_sensorial', 'burnout', 'aceptacion_autocuidado'].includes(r.item_id), r.item_id);
});

// ── v5.3.2: conversaciones de prueba con usuarios ──
test('«no he estudiado», «trabajo y estudio» no se van a citas médicas', () => {
  assert.notEqual(conversar(['tengo examen mañana', 'no he estudiado nada'])[1].item_id, 'citas_medicas');
  assert.notEqual(conversar(['estoy cansada', 'trabajo y estudio'])[1].item_id, 'citas_medicas');
});

test('a media plática, «es de matemáticas» sigue con el examen y no responde de entrevistas', () => {
  const r = conversar(['tengo examen mañana y estoy nervioso', 'es de matematicas']);
  assert.notEqual(r[1].intencion, 'fuera');
  assert.doesNotMatch(r[1].respuesta, /entrevista/i);
});

test('«estoy bien» y «aquí nomás» no se celebran ni se toman como algo no entendido', () => {
  const [a] = conversar(['estoy bien']);
  assert.equal(a.intencion, 'neutro');
  assert.doesNotMatch(a.respuesta, /Felicidades/);
  assert.equal(conversar(['hola', 'pues aqui nomas'])[1].intencion, 'neutro');
  assert.equal(conversar(['mas o menos'])[0].item_id, 'validacion_emocional');
});

test('«solo quería platicar» y «cuéntame algo» platican, sin soltar un tema al azar', () => {
  const r = conversar(['solo queria platicar', 'cuentame algo']);
  assert.equal(r[0].intencion, 'charla');
  assert.equal(r[1].intencion, 'charla');
  assert.notEqual(r[0].respuesta, r[1].respuesta);
});

test('«ya no quiero nada» pregunta directo por riesgo y da la línea de ayuda', () => {
  const r = conversar(['me siento mal', 'ya no quiero nada', 'no, solo estoy desanimado']);
  assert.equal(r[1].intencion, 'riesgo_check');
  assert.match(r[1].respuesta, /800 911 2000/);
  assert.notEqual(r[2].intencion, 'crisis');
  const s = conversar(['ya no quiero nada', 'si']);
  assert.equal(s[1].intencion, 'crisis');
});

test('«ya intenté con audífonos» da otra opción que no sea audífonos', () => {
  const r = conversar(['me molesta el ruido en el trabajo', 'ya intente con audifonos']);
  assert.equal(r[1].intencion, 'no_funciono');
  assert.doesNotMatch(r[1].respuesta.split(':').slice(1).join(':'), /aud[ií]fono/i);
});

test('«no puedo cambiarme de lugar» da una alternativa dentro del tema', () => {
  const r = conversar(['me molesta el ruido en el trabajo', 'no puedo cambiarme de lugar']);
  assert.equal(r[1].intencion, 'obstaculo');
  assert.equal(r[1].item_id, 'ruido_oficina');
});

test('pelea con un hermano es conflicto familiar, no una ruptura de pareja', () => {
  const [r] = conversar(['me peleé con mi hermano']);
  assert.equal(r.item_id, 'conflictos_familia');
  assert.doesNotMatch(r.respuesta, /ruptura/i);
});

test('«no sé cómo decirle que me dolió» ayuda a expresarlo y «sí quiero hablar de eso» escucha', () => {
  const r = conversar(['me pelee con mi novia', 'si quiero hablar de eso', 'no se como decirle que me dolio']);
  assert.equal(r[1].intencion, 'escucha');
  assert.equal(r[2].item_id, 'relaciones');
  assert.ok(Number.isInteger(r[2].respuesta_idx) || Number.isInteger(r[2].seguimiento_idx));
});

test('«ya estoy un poco mejor» cuenta como que funcionó', () => {
  const r = conversar(['tengo ansiedad', 'ya estoy un poco mejor']);
  assert.equal(r[1].intencion, 'funciono');
});

test('en el camión no responde con consejos para manejar', () => {
  const [r] = conversar(['hay mucha gente en el camion y me abrumo']);
  assert.equal(r.item_id, 'transporte_publico');
  assert.doesNotMatch(r.respuesta, /manejar/);
});
