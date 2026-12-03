// Pruebas de la API (Cloudflare Worker) en Node: tokens de Firebase firmados aquí mismo y una IA simulada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import api, { verificarToken, _fijarLlaves, salidaSegura, numerosValidos, sanearRegistros, sanearContexto } from '../api/src/index.js';

const PROYECTO = 'neuro-calma';
const b64 = buf => Buffer.from(buf).toString('base64url');
const { privateKey, publicKey } = await crypto.subtle.generateKey(
  { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']);
const jwk = { ...(await crypto.subtle.exportKey('jwk', publicKey)), kid: 'prueba-1', alg: 'RS256', use: 'sig' };
_fijarLlaves([jwk]);

async function token(extra = {}, { kid = 'prueba-1', llave = privateKey } = {}) {
  const ahora = Math.floor(Date.now() / 1000);
  const cab = b64(JSON.stringify({ alg: 'RS256', kid, typ: 'JWT' }));
  const datos = b64(JSON.stringify({ aud: PROYECTO, iss: `https://securetoken.google.com/${PROYECTO}`, sub: 'ana123', iat: ahora - 10,
    auth_time: ahora - 100, exp: ahora + 3600, email_verified: true, firebase: { sign_in_provider: 'password' }, ...extra }));
  const firma = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', llave, new TextEncoder().encode(cab + '.' + datos));
  return `${cab}.${datos}.${b64(firma)}`;
}

function entorno({ respuesta = 'Entiendo que hoy fue un día pesado. Prueba tomar cinco minutos en un lugar tranquilo. ¿Qué parte te costó más?', falla = false, limite = true } = {}) {
  const llamadas = [];
  return {
    llamadas,
    FIREBASE_PROJECT_ID: PROYECTO,
    AI: { async run(modelo, opciones) { llamadas.push({ modelo, opciones }); if (falla) throw new Error('cuota'); return { response: typeof respuesta === 'function' ? respuesta(opciones) : respuesta }; } },
    LIMITE: { async limit() { return { success: limite }; } },
  };
}
async function llamar(ruta, cuerpo, env, { tk, origen = 'https://neuro-calma.web.app', metodo = 'POST' } = {}) {
  const headers = { 'Content-Type': 'application/json', Origin: origen };
  if (tk !== null) headers.Authorization = 'Bearer ' + (tk || await token());
  const r = await api.fetch(new Request('https://api.ejemplo.dev' + ruta, { method: metodo, headers, body: metodo === 'POST' ? JSON.stringify(cuerpo) : undefined }), env);
  return { estado: r.status, datos: r.status === 204 ? null : await r.json(), cab: r.headers };
}

// ── autenticación ─────────────────────────────────────────
test('token válido de Firebase se acepta', async () => {
  assert.deepEqual(await verificarToken(await token(), PROYECTO), { uid: 'ana123' });
  assert.deepEqual(await verificarToken(await token({ email_verified: false, firebase: { sign_in_provider: 'google.com' } }), PROYECTO), { uid: 'ana123' });
});

test('tokens inválidos se rechazan: otro proyecto, vencido, firma falsa, correo sin confirmar, llave desconocida', async () => {
  await assert.rejects(verificarToken(await token({ aud: 'otro-proyecto' }), PROYECTO));
  await assert.rejects(verificarToken(await token({ exp: Math.floor(Date.now() / 1000) - 5 }), PROYECTO));
  await assert.rejects(verificarToken(await token({ email_verified: false }), PROYECTO));
  await assert.rejects(verificarToken(await token({}, { kid: 'otra' }), PROYECTO));
  const otra = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign']);
  await assert.rejects(verificarToken(await token({}, { llave: otra.privateKey }), PROYECTO));
  await assert.rejects(verificarToken('no.es.token', PROYECTO));
});

test('sin token responde 401 y no llama a la IA', async () => {
  const env = entorno();
  const r = await llamar('/v1/conversar', { mensaje: 'hola' }, env, { tk: null });
  assert.equal(r.estado, 401);
  assert.equal(env.llamadas.length, 0);
});

test('CORS: solo orígenes de NeuroCalma (web y apps)', async () => {
  const env = entorno();
  for (const origen of ['https://neuro-calma.web.app', 'https://localhost', 'capacitor://localhost']) {
    const r = await api.fetch(new Request('https://api.ejemplo.dev/v1/conversar', { method: 'OPTIONS', headers: { Origin: origen } }), env);
    assert.equal(r.status, 204);
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), origen);
  }
  const malo = await api.fetch(new Request('https://api.ejemplo.dev/v1/conversar', { method: 'OPTIONS', headers: { Origin: 'https://sitio-raro.com' } }), env);
  assert.equal(malo.status, 403);
  const r = await llamar('/v1/conversar', { mensaje: 'hola' }, env, { origen: 'https://sitio-raro.com' });
  assert.equal(r.estado, 403);
});

test('límite por cuenta: 429', async () => {
  const r = await llamar('/v1/conversar', { mensaje: 'me siento rarisimo hoy' }, entorno({ limite: false }));
  assert.equal(r.estado, 429);
});

// ── conversar ─────────────────────────────────────────────
test('conversar: responde con la IA, con reglas y la plática previa', async () => {
  const env = entorno();
  const r = await llamar('/v1/conversar', { mensaje: 'hoy fue un dia rarisimo en el trabajo', tema: 'el estrés',
    historial: [{ rol: 'usuario', texto: 'estoy estresado' }, { rol: 'asistente', texto: '¿Qué te estresa?' }] }, env);
  assert.equal(r.estado, 200);
  assert.equal(r.datos.tipo, 'ia');
  assert.match(r.datos.respuesta, /día pesado/);
  const msgs = env.llamadas[0].opciones.messages;
  assert.equal(msgs[0].role, 'system');
  assert.match(msgs[0].content, /Nunca recomiendes medicamentos/);
  assert.match(msgs[0].content, /el estrés/);
  assert.equal(msgs.length, 4);
});

test('conversar: crisis y peligro no pasan por la IA', async () => {
  const env = entorno();
  const c = await llamar('/v1/conversar', { mensaje: 'ya no quiero vivir' }, env);
  assert.equal(c.datos.tipo, 'crisis');
  assert.match(c.datos.respuesta, /800 911 2000/);
  const p = await llamar('/v1/conversar', { mensaje: 'mi papa me pega' }, env);
  assert.equal(p.datos.tipo, 'peligro');
  assert.equal(env.llamadas.length, 0);
});

test('conversar: se descarta lo que hable de medicamentos o dosis', async () => {
  const r = await llamar('/v1/conversar', { mensaje: 'no puedo dormir bien desde hace dias' }, entorno({ respuesta: 'Puedes tomar melatonina, 5 mg antes de dormir.' }));
  assert.equal(r.estado, 422);
  assert.equal(salidaSegura('Te recomiendo sertralina para la ansiedad, consulta la dosis.'), null);
  assert.ok(salidaSegura('Respira lento y busca un lugar tranquilo unos minutos. ¿Cómo te sientes ahora?'));
});

test('conversar: si la IA falla, 503 (la app usa su motor local)', async () => {
  const r = await llamar('/v1/conversar', { mensaje: 'me siento rarisimo' }, entorno({ falla: true }));
  assert.equal(r.estado, 503);
  assert.equal(r.datos.error, 'ia_no_disponible');
});

test('conversar: limpia markdown y recorta respuestas largas', async () => {
  const largo = '**Claro**. ' + 'Esta es una frase de prueba bastante larga. '.repeat(40);
  const r = await llamar('/v1/conversar', { mensaje: 'cuentame algo para relajarme' }, entorno({ respuesta: largo }));
  assert.equal(r.estado, 200);
  assert.ok(!r.datos.respuesta.includes('**'));
  assert.ok(r.datos.respuesta.length <= 900);
});

// ── analizar ──────────────────────────────────────────────
const d = (n, h) => { const x = new Date(); x.setDate(x.getDate() - n); x.setHours(h, 0, 0, 0); return x.toISOString(); };
const REG = [
  { fecha: d(1, 14), lugar: 'escuela', detonantes: ['ruido'], intensidad: 8, intensidad_despues: 4, estrategia: 'sensorial', notas: 'texto privado' },
  { fecha: d(2, 15), lugar: 'escuela', detonantes: ['ruido', 'multitud'], intensidad: 9, intensidad_despues: 5, estrategia: 'sensorial' },
  { fecha: d(4, 13), lugar: 'escuela', detonantes: ['ruido'], intensidad: 7, intensidad_despues: 6, estrategia: 'pensamiento' },
  { fecha: d(6, 9), lugar: 'transporte', detonantes: ['multitud'], intensidad: 6, intensidad_despues: 5, estrategia: 'pensamiento' },
  { fecha: d(9, 14), lugar: 'escuela', detonantes: ['ruido'], intensidad: 9, intensidad_despues: 5, estrategia: 'sensorial' },
];

test('analizar: calcula patrones en el servidor y no usa texto libre', async () => {
  const env = entorno();
  const r = await llamar('/v1/analizar', { registros: REG }, env);
  assert.equal(r.estado, 200);
  assert.equal(r.datos.analisis.total, 5);
  assert.equal(r.datos.analisis.detonantes[0].id, 'ruido');
  assert.match(r.datos.resumen, /ruido/);
  assert.equal(r.datos.recomendaciones.length, 5);
  assert.equal(env.llamadas.length, 0, 'sin narrativa no se llama a la IA');
  assert.ok(!sanearRegistros(REG).some(x => 'notas' in x));
});

test('analizar con narrativa: la IA recibe solo datos agregados y no puede inventar cifras', async () => {
  const base = await llamar('/v1/analizar', { registros: REG }, entorno());
  const real = base.datos.analisis.detonantes[0].intensidad;   // intensidad promedio del ruido
  const bien = entorno({ respuesta: o => {
    assert.ok(!o.messages[1].content.includes('texto privado'), 'las notas no llegan a la IA');
    return `Tus registros muestran que el ruido es lo que más te afecta, sobre todo en la escuela, con intensidad promedio de ${real}. El ajuste sensorial te ha funcionado. Te pueden servir los audífonos preventivos porque bajan el ruido antes de saturarte.`;
  } });
  const r = await llamar('/v1/analizar', { registros: REG, narrativa: true }, bien);
  assert.equal(bien.llamadas.length, 1);
  assert.match(r.datos.narrativa, /ruido/);
  const inventa = entorno({ respuesta: 'Llevas 47 registros y el ruido te afecta en el 93% de los casos. Prueba respirar despacio cuando lo notes.' });
  const r2 = await llamar('/v1/analizar', { registros: REG, narrativa: true }, inventa);
  assert.equal(r2.datos.narrativa, undefined, 'si inventa cifras, se descarta la narrativa');
  assert.ok(r2.datos.resumen, 'el resumen calculado sigue llegando');
});

test('analizar: menos de 3 registros no pide narrativa', async () => {
  const env = entorno();
  const r = await llamar('/v1/analizar', { registros: REG.slice(0, 2), narrativa: true }, env);
  assert.equal(r.estado, 200);
  assert.equal(env.llamadas.length, 0);
});

test('salud: responde sin token', async () => {
  const r = await llamar('/v1/salud', null, entorno(), { tk: null, metodo: 'GET' });
  assert.equal(r.estado, 200);
  assert.equal(r.datos.ok, true);
});

// ── respuesta mejorada (v5.6): OpenAI con respaldo de Workers AI ──
const fetchOriginal = globalThis.fetch;
function simularOpenAI({ respuesta = 'Suena a que el ruido del salón te dejó agotado hoy, y tiene sentido. Antes de la siguiente clase, ponte tapones y siéntate lejos de la puerta para que el ruido no te tome por sorpresa.', estado = 200, rechazaRazonamiento = false } = {}) {
  const pedidos = [];
  globalThis.fetch = async (url, op) => {
    if (!String(url).startsWith('https://api.openai.com/')) return fetchOriginal(url, op);
    const cuerpo = JSON.parse(op.body);
    pedidos.push({ url, cuerpo, auth: op.headers.Authorization });
    if (rechazaRazonamiento && 'reasoning_effort' in cuerpo) return new Response(JSON.stringify({ error: { message: 'Unsupported parameter' } }), { status: 400 });
    if (estado !== 200) return new Response('{}', { status: estado });
    return new Response(JSON.stringify({ choices: [{ message: { content: typeof respuesta === 'function' ? respuesta(cuerpo) : respuesta } }] }), { status: 200 });
  };
  return pedidos;
}
const CONTEXTO = { borrador: 'Bajar el volumen: tapones o audífonos y pausas de silencio.', intencion: 'topico', tema: 'el ruido', tipo_estrategia: 'sensorial',
  intensidad: 'media', lugar: 'la escuela', estrategias: [{ resumen: 'sentarte lejos de puertas', texto: 'Siéntate lejos de puertas y pasillos.' }],
  perfil: { estilo: 'normal', sensible_a: ['oído'], le_calman: ['sensorial'] }, memoria: { le_sirvio: ['usar audífonos'] }, con_cierre: true };

test('mejorada: usa OpenAI con la llave del servidor, store:false y el borrador del motor local', async () => {
  const pedidos = simularOpenAI();
  try {
    const env = { ...entorno(), OPENAI_API_KEY: 'sk-prueba' };
    const r = await llamar('/v1/conversar', { modo: 'mejorada', mensaje: 'el ruido del salon me tiene harto', contexto: CONTEXTO,
      historial: [{ rol: 'usuario', texto: 'hola' }, { rol: 'asistente', texto: '¡Hola! ¿Cómo llegas hoy?' }] }, env);
    assert.equal(r.estado, 200);
    assert.equal(r.datos.modo, 'mejorada');
    assert.equal(r.datos.proveedor, 'openai');
    assert.match(r.datos.respuesta, /ruido del salón/);
    assert.equal(pedidos.length, 1);
    assert.equal(pedidos[0].auth, 'Bearer sk-prueba');
    assert.equal(pedidos[0].cuerpo.store, false);
    const sistema = pedidos[0].cuerpo.messages[0].content;
    assert.match(sistema, /BORRADOR/);
    assert.match(sistema, /Bajar el volumen/);
    assert.match(sistema, /No termines con una pregunta/);
    assert.match(sistema, /Nunca recomiendes medicamentos/);
    assert.equal(pedidos[0].cuerpo.messages.length, 4);
    assert.equal(env.llamadas.length, 0, 'no se usó Workers AI');
  } finally { globalThis.fetch = fetchOriginal; }
});

test('mejorada: si OpenAI falla, responde Workers AI; si el modelo no acepta razonamiento, reintenta sin él', async () => {
  simularOpenAI({ estado: 500 });
  try {
    const env = { ...entorno(), OPENAI_API_KEY: 'sk-prueba' };
    const r = await llamar('/v1/conversar', { modo: 'mejorada', mensaje: 'me siento rarisimo hoy', contexto: CONTEXTO }, env);
    assert.equal(r.estado, 200);
    assert.equal(r.datos.proveedor, 'cloudflare');
    assert.equal(env.llamadas.length, 1);
  } finally { globalThis.fetch = fetchOriginal; }
  const pedidos = simularOpenAI({ rechazaRazonamiento: true });
  try {
    const r = await llamar('/v1/conversar', { modo: 'mejorada', mensaje: 'me siento rarisimo hoy', contexto: CONTEXTO }, { ...entorno(), OPENAI_API_KEY: 'sk-prueba' });
    assert.equal(r.datos.proveedor, 'openai');
    assert.equal(pedidos.length, 2);
    assert.ok(!('reasoning_effort' in pedidos[1].cuerpo));
  } finally { globalThis.fetch = fetchOriginal; }
});

test('mejorada: sin llave de OpenAI usa Workers AI; crisis nunca llega a OpenAI; filtros aplican igual', async () => {
  const env = entorno();
  const r = await llamar('/v1/conversar', { modo: 'mejorada', mensaje: 'me siento rarisimo hoy', contexto: CONTEXTO }, env);
  assert.equal(r.datos.proveedor, 'cloudflare');
  const pedidos = simularOpenAI({ respuesta: 'Te puede ayudar tomar melatonina, 3 mg antes de dormir, para descansar mejor.' });
  try {
    const conLlave = { ...entorno(), OPENAI_API_KEY: 'sk-prueba' };
    const c = await llamar('/v1/conversar', { modo: 'mejorada', mensaje: 'ya no quiero vivir', contexto: CONTEXTO }, conLlave);
    assert.equal(c.datos.tipo, 'crisis');
    assert.equal(pedidos.length, 0);
    const m = await llamar('/v1/conversar', { modo: 'mejorada', mensaje: 'no puedo dormir nada', contexto: CONTEXTO }, conLlave);
    assert.equal(m.estado, 422);
  } finally { globalThis.fetch = fetchOriginal; }
});

test('mejorada: el contexto del cliente se sanea (largos, listas y valores permitidos)', () => {
  const c = sanearContexto({ borrador: 'x'.repeat(5000), intensidad: 'extrema', estrategias: Array(10).fill({ resumen: 'a', texto: 'b' }),
    perfil: { estilo: '<script>', sensible_a: Array(20).fill('oído') }, memoria: { le_sirvio: 'no es lista' } });
  assert.equal(c.borrador.length, 1500);
  assert.equal(c.intensidad, null);
  assert.equal(c.estrategias.length, 4);
  assert.equal(c.perfil.estilo, 'normal');
  assert.equal(c.perfil.sensible_a.length, 6);
  assert.deepEqual(c.memoria.le_sirvio, []);
});

test('salud: informa los proveedores sin mostrar la llave', async () => {
  const r = await llamar('/v1/salud', null, { ...entorno(), OPENAI_API_KEY: 'sk-secreta' }, { tk: null, metodo: 'GET' });
  assert.deepEqual(r.datos.proveedores, { openai: true, cloudflare: true });
  assert.ok(!JSON.stringify(r.datos).includes('sk-secreta'));
});
