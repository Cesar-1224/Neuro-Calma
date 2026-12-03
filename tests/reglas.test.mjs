// Pruebas de las reglas de seguridad con el emulador de Firebase.
// Requiere:  npm install   y   Java 11+ instalado.
// Ejecutar:  npm run test:reglas
import { test, after, beforeEach } from 'node:test';
import fs from 'node:fs';
import {
  initializeTestEnvironment, assertSucceeds, assertFails,
} from '@firebase/rules-unit-testing';
import {
  doc, collection, getDoc, getDocs, setDoc, addDoc, writeBatch, serverTimestamp, increment, deleteDoc, arrayUnion,
} from 'firebase/firestore';

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.log('⏭  Estas pruebas se ejecutan con:  npm run test:reglas  (levanta el emulador).');
  process.exit(0);
}

let env;
// Se prepara con await al cargar el archivo (no con before): en algunas versiones de Node 22
// el before() de nivel superior no termina antes del primer beforeEach.
try {
  env = await initializeTestEnvironment({
    // emulators:exec define GCLOUD_PROJECT; usar el mismo evita el aviso de «single project mode»
    projectId: process.env.GCLOUD_PROJECT || 'neuro-calma',
    firestore: { rules: fs.readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8') },
  });
} catch (e) {
  console.error('\n✖ No se pudo preparar el entorno de pruebas:', e && (e.stack || e.message || e));
  process.exit(1);
}
after(async () => { await env?.cleanup(); });
beforeEach(async () => { if (!env) throw new Error('El entorno no se inició (ver el error de arriba)'); await env.clearFirestore(); });

const ana = () => env.authenticatedContext('ana', { email: 'ana@correo.mx', email_verified: true }).firestore();
const beto = () => env.authenticatedContext('beto', { email: 'beto@correo.mx', email_verified: true }).firestore();
const sinVerificar = () => env.authenticatedContext('ana', { email: 'ana@correo.mx', email_verified: false }).firestore();
const conGoogle = () => env.authenticatedContext('gaby', { email: 'gaby@gmail.com', firebase: { sign_in_provider: 'google.com' } }).firestore();
const anonimo = () => env.unauthenticatedContext().firestore();

const perfil = (nombre = 'Ana', email = 'ana@correo.mx') => ({
  nombre, email, total_preguntas: 0, creado_en: serverTimestamp(), actualizado_en: serverTimestamp(),
});

/** Crea perfil + conversación con pregunta y respuesta, igual que la app. */
async function preguntaDeAna(db, { itemId = 'ruido_oficina', idx = 1 } = {}) {
  await setDoc(doc(db, 'usuarios/ana'), perfil());
  const b = writeBatch(db);
  const conv = doc(collection(db, 'usuarios/ana/conversaciones'));
  b.set(conv, { titulo: 'Ruido', total_mensajes: 2, creado_en: serverTimestamp(), actualizado_en: serverTimestamp() });
  const mu = doc(collection(db, `usuarios/ana/conversaciones/${conv.id}/mensajes`));
  const mb = doc(collection(db, `usuarios/ana/conversaciones/${conv.id}/mensajes`));
  b.set(mu, { rol: 'usuario', contenido: 'me molesta el ruido', orden: 10, es_crisis: false, creado_en: serverTimestamp() });
  b.set(mb, { rol: 'asistente', contenido: 'Prueba audífonos', orden: 11, es_crisis: false, item_id: itemId,
              respuesta_idx: idx, confianza: 0.85, dentro_tema: true, origen: 'mejorada', creado_en: serverTimestamp() });
  b.update(doc(db, 'usuarios/ana'), { total_preguntas: increment(1) });
  await b.commit();
  return { conv: conv.id, msg: mb.id };
}

function valoracion(db, conv, msg, nueva, previa = null, { itemId = 'ruido_oficina', idx = 1 } = {}) {
  const b = writeBatch(db);
  b.update(doc(db, `usuarios/ana/conversaciones/${conv}/mensajes/${msg}`), { valoracion: nueva });
  b.set(doc(db, `aprendizaje5/${itemId}`), {
    ['s' + idx]: increment(nueva - (previa ?? 0)), ['t' + idx]: increment(previa == null ? 1 : 0),
    ref_conv: conv, ref_msg: msg, actualizado_en: serverTimestamp(),
  }, { merge: true });
  return b.commit();
}

// ── Verificación de correo ───────────────────────────────
test('sin confirmar el correo no se puede guardar ni leer nada', async () => {
  await assertFails(setDoc(doc(sinVerificar(), 'usuarios/ana'), perfil()));
  await assertFails(getDoc(doc(sinVerificar(), 'usuarios/ana')));
  await assertFails(getDoc(doc(sinVerificar(), 'aprendizaje5/ruido_oficina')));
});

test('las cuentas de Google entran sin paso extra', async () => {
  await assertSucceeds(setDoc(doc(conGoogle(), 'usuarios/gaby'), perfil('Gaby', 'gaby@gmail.com')));
});

// ── Perfil ───────────────────────────────────────────────
test('cada quien crea y lee solo su perfil', async () => {
  await assertSucceeds(setDoc(doc(ana(), 'usuarios/ana'), perfil()));
  await assertSucceeds(getDoc(doc(ana(), 'usuarios/ana')));
  await assertFails(getDoc(doc(beto(), 'usuarios/ana')));
  await assertFails(getDoc(doc(anonimo(), 'usuarios/ana')));
  await assertFails(setDoc(doc(beto(), 'usuarios/ana'), perfil('Intruso', 'beto@correo.mx')));
});

test('el perfil no acepta campos extra, otro correo ni contador inflado', async () => {
  await assertFails(setDoc(doc(ana(), 'usuarios/ana'), { ...perfil(), rol: 'admin' }));
  await assertFails(setDoc(doc(ana(), 'usuarios/ana'), perfil('Ana', 'otra@correo.mx')));
  await assertFails(setDoc(doc(ana(), 'usuarios/ana'), { ...perfil(), total_preguntas: 99 }));
  await setDoc(doc(ana(), 'usuarios/ana'), perfil());
  const db = ana();   // el lote y sus referencias deben ser de la misma instancia
  const b = writeBatch(db);
  b.update(doc(db, 'usuarios/ana'), { total_preguntas: increment(50) });
  await assertFails(b.commit());
});

// ── Chat ─────────────────────────────────────────────────
test('flujo de pregunta completo permitido para la dueña', async () => {
  await assertSucceeds(preguntaDeAna(ana()));
});

test('nadie más puede leer, escribir ni borrar conversaciones ajenas', async () => {
  const { conv, msg } = await preguntaDeAna(ana());
  await assertFails(getDocs(collection(beto(), 'usuarios/ana/conversaciones')));
  await assertFails(getDoc(doc(beto(), `usuarios/ana/conversaciones/${conv}/mensajes/${msg}`)));
  await assertFails(deleteDoc(doc(beto(), `usuarios/ana/conversaciones/${conv}`)));
  await assertFails(setDoc(doc(beto(), `usuarios/ana/conversaciones/${conv}/mensajes/x`),
    { rol: 'usuario', contenido: 'hola', orden: 1, es_crisis: false, creado_en: serverTimestamp() }));
});

test('mensajes inválidos son rechazados', async () => {
  const { conv } = await preguntaDeAna(ana());
  const ruta = `usuarios/ana/conversaciones/${conv}/mensajes/nuevo`;
  const base = { rol: 'usuario', contenido: 'hola', orden: 1, es_crisis: false, creado_en: serverTimestamp() };
  await assertFails(setDoc(doc(ana(), ruta), { ...base, rol: 'sistema' }));
  await assertFails(setDoc(doc(ana(), ruta), { ...base, contenido: '' }));
  await assertFails(setDoc(doc(ana(), ruta), { ...base, contenido: 'x'.repeat(8001) }));
  await assertFails(setDoc(doc(ana(), ruta), { ...base, valoracion: 10 }));
  await assertFails(setDoc(doc(ana(), ruta), { ...base, extra: true }));
  await assertFails(setDoc(doc(ana(), ruta), { ...base, origen: 'otro' }));
  await assertFails(setDoc(doc(ana(), `usuarios/ana/conversaciones/no-existe/mensajes/x`), base));
});

test('borrar la conversación y sus mensajes', async () => {
  const { conv, msg } = await preguntaDeAna(ana());
  await assertSucceeds(deleteDoc(doc(ana(), `usuarios/ana/conversaciones/${conv}/mensajes/${msg}`)));
  await assertSucceeds(deleteDoc(doc(ana(), `usuarios/ana/conversaciones/${conv}`)));
});

// ── Aprendizaje ──────────────────────────────────────────
test('valorar y cambiar la valoración ajusta el aprendizaje', async () => {
  const { conv, msg } = await preguntaDeAna(ana());
  await assertSucceeds(valoracion(ana(), conv, msg, 8));
  await assertSucceeds(valoracion(ana(), conv, msg, 3, 8));
  await assertSucceeds(getDoc(doc(beto(), 'aprendizaje5/ruido_oficina'))); // lectura para cualquier usuario con sesión
  await assertFails(getDoc(doc(anonimo(), 'aprendizaje5/ruido_oficina')));
});

test('no se puede inflar el aprendizaje', async () => {
  const { conv, msg } = await preguntaDeAna(ana());
  // valor fuera de rango
  await assertFails(valoracion(ana(), conv, msg, 50));
  // escribir aprendizaje sin valorar el mensaje
  await assertFails(setDoc(doc(ana(), 'aprendizaje5/ruido_oficina'),
    { s1: 1000, t1: 1, ref_conv: conv, ref_msg: msg, actualizado_en: serverTimestamp() }));
  // delta que no coincide con la valoración
  const db = ana();
  const b = writeBatch(db);
  b.update(doc(db, `usuarios/ana/conversaciones/${conv}/mensajes/${msg}`), { valoracion: 5 });
  b.set(doc(db, 'aprendizaje5/ruido_oficina'),
    { s1: increment(500), t1: increment(1), ref_conv: conv, ref_msg: msg, actualizado_en: serverTimestamp() }, { merge: true });
  await assertFails(b.commit());
  // otro tópico distinto al del mensaje
  await assertFails(valoracion(ana(), conv, msg, 9, null, { itemId: 'dormir_mejor', idx: 1 }));
  // usar el mensaje de otra persona
  await assertFails(valoracion(beto(), conv, msg, 9));
});

// ── Memoria ──────────────────────────────────────────────
test('la memoria es privada de cada persona', async () => {
  await setDoc(doc(ana(), 'usuarios/ana'), perfil());
  const memoria = { temas: { ruido_oficina: { veces: 1, idx: 0, conv: 'c1', ultima: serverTimestamp() } },
                    ultimo: { item_id: 'ruido_oficina', conv: 'c1', fecha: serverTimestamp() }, actualizado_en: serverTimestamp() };
  await assertSucceeds(setDoc(doc(ana(), 'usuarios/ana/memoria/resumen'), memoria));
  await assertSucceeds(getDoc(doc(ana(), 'usuarios/ana/memoria/resumen')));
  await assertFails(getDoc(doc(beto(), 'usuarios/ana/memoria/resumen')));
  await assertFails(setDoc(doc(beto(), 'usuarios/ana/memoria/resumen'), memoria));
  await assertFails(setDoc(doc(ana(), 'usuarios/ana/memoria/otro'), memoria));
  await assertFails(setDoc(doc(ana(), 'usuarios/ana/memoria/resumen'), { ...memoria, extra: 1 }));
});

test('memoria v3: perfil y lo que le funcionó, con forma validada', async () => {
  await setDoc(doc(ana(), 'usuarios/ana'), perfil());
  const ref = doc(ana(), 'usuarios/ana/memoria/resumen');
  await assertSucceeds(setDoc(ref, { perfil: { apodo: 'Anita', estilo: 'corto' }, actualizado_en: serverTimestamp() }, { merge: true }));
  await assertSucceeds(setDoc(ref, { utiles: { ruido_oficina: { r: arrayUnion(1) } } }, { merge: true }));
  await assertSucceeds(setDoc(ref, { no_utiles: { olores: { s: arrayUnion(2) } } }, { merge: true }));
  await assertFails(setDoc(ref, { perfil: { estilo: 'gritando' } }, { merge: true }));
  await assertFails(setDoc(ref, { perfil: { apodo: 'x'.repeat(30) } }, { merge: true }));
  await assertFails(setDoc(ref, { perfil: { rol: 'admin' } }, { merge: true }));
});

test('valorar un consejo de seguimiento ajusta ss/ts del aprendizaje', async () => {
  const db = ana();
  await setDoc(doc(db, 'usuarios/ana'), perfil());
  const b = writeBatch(db);
  const conv = doc(collection(db, 'usuarios/ana/conversaciones'));
  b.set(conv, { titulo: 'Ruido', total_mensajes: 2, creado_en: serverTimestamp(), actualizado_en: serverTimestamp() });
  const mb = doc(collection(db, `usuarios/ana/conversaciones/${conv.id}/mensajes`));
  b.set(mb, { rol: 'asistente', contenido: 'Otra idea', orden: 11, es_crisis: false, item_id: 'ruido_oficina',
              respuesta_idx: null, seguimiento_idx: 2, pendiente: 'olores', ofrece_completa: false, confianza: 0.75, dentro_tema: true, creado_en: serverTimestamp() });
  await assertSucceeds(b.commit());
  const ok = writeBatch(db);
  ok.update(mb, { valoracion: 9 });
  ok.set(doc(db, 'aprendizaje5/ruido_oficina'), { ss2: increment(9), ts2: increment(1), ref_conv: conv.id, ref_msg: mb.id, actualizado_en: serverTimestamp() }, { merge: true });
  await assertSucceeds(ok.commit());
  const malo = writeBatch(db);
  malo.update(mb, { valoracion: 3 });
  malo.set(doc(db, 'aprendizaje5/ruido_oficina'), { s2: increment(-6), ref_conv: conv.id, ref_msg: mb.id, actualizado_en: serverTimestamp() }, { merge: true });
  await assertFails(malo.commit());
});

test('sugerencias anónimas: solo crear, sin datos extra, nadie las lee desde la app', async () => {
  await assertSucceeds(addDoc(collection(ana(), 'sugerencias'), { texto: 'cómo manejo el ruido del bebé', creado_en: serverTimestamp() }));
  await assertFails(addDoc(collection(ana(), 'sugerencias'), { texto: 'hola', uid: 'ana', creado_en: serverTimestamp() }));
  await assertFails(addDoc(collection(ana(), 'sugerencias'), { texto: 'x'.repeat(200), creado_en: serverTimestamp() }));
  await assertFails(addDoc(collection(anonimo(), 'sugerencias'), { texto: 'hola', creado_en: serverTimestamp() }));
  await assertFails(getDocs(collection(ana(), 'sugerencias')));
});

test('editar: se pueden borrar mensajes y bajar el contador, no inflarlo', async () => {
  const db = ana();
  const { conv, msg } = await preguntaDeAna(db);
  const b = writeBatch(db);
  b.delete(doc(db, `usuarios/ana/conversaciones/${conv}/mensajes/${msg}`));
  b.update(doc(db, `usuarios/ana/conversaciones/${conv}`), { total_mensajes: 1, actualizado_en: serverTimestamp() });
  await assertSucceeds(b.commit());
  await assertFails(setDoc(doc(db, `usuarios/ana/conversaciones/${conv}`), { total_mensajes: 50 }, { merge: true }));
  await assertFails(setDoc(doc(db, `usuarios/ana/conversaciones/${conv}`), { total_mensajes: -1 }, { merge: true }));
  await assertFails(deleteDoc(doc(beto(), `usuarios/ana/conversaciones/${conv}`)));
});

test('todo lo demás está cerrado (incluida la colección vieja de aprendizaje)', async () => {
  await assertFails(setDoc(doc(ana(), 'otra_coleccion/x'), { a: 1 }));
  await assertFails(getDocs(collection(ana(), 'usuarios')));
  await assertFails(getDoc(doc(ana(), 'aprendizaje/ruido_oficina')));
});

// ── v5: memoria ampliada, escala, vocabulario compartido y panel ──
const administradora = async () => {
  await env.withSecurityRulesDisabled(async c => { await setDoc(doc(c.firestore(), 'admins/cesar'), { nombre: 'Cesar' }); });
  return env.authenticatedContext('cesar', { email: 'cesar@correo.mx', email_verified: true }).firestore();
};

test('memoria v5: versión, perfil de estrategias y vocabulario personal con límites', async () => {
  await setDoc(doc(ana(), 'usuarios/ana'), perfil());
  const ref = doc(ana(), 'usuarios/ana/memoria/resumen');
  await assertSucceeds(setDoc(ref, { version: 5, estrategias: { respiracion: 2, movimiento: -1 }, aprendidas: { chipil: 'tristeza' },
    temas: { estres: { veces: 1, idx: 2, vistos: [2], svistos: [], ultima: Date.now(), conv: 'c1' } },
    ultimo: { item_id: 'estres', conv: 'c1', msg: 'm1', r: 2, s: null, fecha: Date.now() }, actualizado_en: serverTimestamp() }, { merge: true }));
  const muchas = Object.fromEntries(Array.from({ length: 101 }, (_, i) => ['palabra' + i, 'tristeza']));
  await assertFails(setDoc(ref, { aprendidas: muchas }, { merge: true }));
  await assertFails(setDoc(ref, { version: 'cinco' }, { merge: true }));
  await assertFails(setDoc(ref, { otro_campo: 1 }, { merge: true }));
});

test('mensajes con escala del 1 al 10 válida', async () => {
  const db = ana();
  await setDoc(doc(db, 'usuarios/ana'), perfil());
  const conv = doc(collection(db, 'usuarios/ana/conversaciones'));
  const base = { rol: 'asistente', contenido: 'Un 8 es fuerte', orden: 11, es_crisis: false, item_id: 'ansiedad_general', respuesta_idx: 0, creado_en: serverTimestamp() };
  const b = writeBatch(db);
  b.set(conv, { titulo: 'Ansiedad', total_mensajes: 2, creado_en: serverTimestamp(), actualizado_en: serverTimestamp() });
  b.set(doc(collection(db, `usuarios/ana/conversaciones/${conv.id}/mensajes`)), { ...base, pide_escala: 'despues', escala: 8 });
  await assertSucceeds(b.commit());
  const malo = (extra) => { const x = writeBatch(db); x.set(doc(collection(db, `usuarios/ana/conversaciones/${conv.id}/mensajes`)), { ...base, ...extra }); return x.commit(); };
  await assertFails(malo({ escala: 11 }));
  await assertFails(malo({ pide_escala: 'siempre' }));
});

test('vocabulario compartido: solo +1 a una palabra y un tema a la vez', async () => {
  const ref = d => doc(d, 'vocabulario/global');
  const suma = (d, palabra, tema, n = 1) => setDoc(ref(d), { p: { [palabra]: { [tema]: increment(n) } }, ult: { palabra, tema }, actualizado_en: serverTimestamp() }, { merge: true });
  await assertSucceeds(suma(ana(), 'chipil', 'tristeza'));
  await assertSucceeds(suma(beto(), 'chipil', 'tristeza'));
  await assertSucceeds(getDoc(ref(beto())));
  await assertFails(getDoc(ref(anonimo())));
  await assertFails(suma(ana(), 'chipil', 'tristeza', 5));                       // más de 1
  await assertFails(suma(ana(), 'Chipil!', 'tristeza'));                          // palabra inválida
  await assertFails(setDoc(ref(ana()), { p: { chipil: { tristeza: increment(1) } }, ult: { palabra: 'otra', tema: 'tristeza' }, actualizado_en: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(ref(ana()), { p: { a1: { tristeza: increment(1) }, chipil: { tristeza: increment(1) } }, ult: { palabra: 'chipil', tema: 'tristeza' }, actualizado_en: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(doc(ana(), 'vocabulario/otro'), { p: {}, ult: { palabra: 'x', tema: 'y' }, actualizado_en: serverTimestamp() }));
  await assertFails(deleteDoc(ref(ana())));
});

test('panel: solo administradores leen y borran sugerencias y corrigen el vocabulario', async () => {
  const sug = await addDoc(collection(ana(), 'sugerencias'), { texto: 'ando chipil', creado_en: serverTimestamp() });
  await setDoc(doc(ana(), 'vocabulario/global'), { p: { chipil: { tristeza: increment(1) } }, ult: { palabra: 'chipil', tema: 'tristeza' }, actualizado_en: serverTimestamp() }, { merge: true });
  const admin = await administradora();
  await assertSucceeds(getDocs(collection(admin, 'sugerencias')));
  await assertSucceeds(deleteDoc(doc(admin, `sugerencias/${sug.id}`)));
  await assertSucceeds(setDoc(doc(admin, 'vocabulario/global'), { p: {} , ult: { palabra: 'x', tema: 'y' }, actualizado_en: serverTimestamp() }));
  await assertFails(getDocs(collection(ana(), 'sugerencias')));
  // nadie puede hacerse administrador desde la app
  await assertFails(setDoc(doc(ana(), 'admins/ana'), { nombre: 'Ana' }));
  await assertSucceeds(getDoc(doc(admin, 'admins/cesar')));
  await assertFails(getDoc(doc(ana(), 'admins/cesar')));
});

// ── v5.3: perfil sensorial y registros ──
test('perfil sensorial: privado, con niveles 0–4 y listas de valores conocidos', async () => {
  await setDoc(doc(ana(), 'usuarios/ana'), perfil());
  const ref = doc(ana(), 'usuarios/ana/perfil/sensorial');
  await assertSucceeds(setDoc(ref, { sentidos: { auditivo: 4, visual: 2 }, detonantes: ['ruido', 'luz'], calman: ['respiracion'], evitar: ['presion'],
    notas: 'Me ayudan los audífonos', baja_estimulacion: true, actualizado_en: serverTimestamp() }));
  await assertFails(getDoc(doc(beto(), 'usuarios/ana/perfil/sensorial')));
  await assertFails(setDoc(ref, { sentidos: { auditivo: 5 }, actualizado_en: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(ref, { detonantes: ['inventado'], actualizado_en: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(ref, { calman: ['magia'], actualizado_en: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(ref, { diagnostico: 'TEA', actualizado_en: serverTimestamp() }, { merge: true }));
  await assertFails(setDoc(doc(ana(), 'usuarios/ana/perfil/otro'), { notas: '', actualizado_en: serverTimestamp() }));
});

test('registros: la dueña crea, edita y borra; valores fuera de rango o ajenos se rechazan', async () => {
  await setDoc(doc(ana(), 'usuarios/ana'), perfil());
  const base = { fecha: new Date(Date.now() - 3600e3), lugar: 'escuela', detonantes: ['ruido', 'multitud'], intensidad: 8, intensidad_despues: 4,
    estrategia: 'sensorial', actividad: 'clase', estrategia_texto: 'audífonos', notas: '', ruido: 4, iluminacion: 2, origen: 'manual',
    creado_en: serverTimestamp(), actualizado_en: serverTimestamp() };
  const ref = doc(collection(ana(), 'usuarios/ana/registros'));
  await assertSucceeds(setDoc(ref, base));
  await assertSucceeds(setDoc(ref, { ...base, creado_en: (await getDoc(ref)).data().creado_en, intensidad_despues: 3 }));
  const nuevo = extra => setDoc(doc(collection(ana(), 'usuarios/ana/registros')), { ...base, ...extra });
  await assertFails(nuevo({ intensidad: 11 }));
  await assertFails(nuevo({ intensidad_despues: -1 }));
  await assertFails(nuevo({ lugar: 'luna' }));
  await assertFails(nuevo({ detonantes: ['ruido', 'algo'] }));
  await assertFails(nuevo({ estrategia: 'gritar' }));
  await assertFails(nuevo({ fecha: new Date(Date.now() + 86400e3) }));
  await assertFails(nuevo({ notas: 'x'.repeat(501) }));
  await assertFails(nuevo({ extra: true }));
  await assertSucceeds(nuevo({ intensidad_despues: null, estrategia: null, ruido: null, iluminacion: null, origen: 'chat' }));
  await assertFails(getDocs(collection(beto(), 'usuarios/ana/registros')));
  await assertFails(setDoc(doc(collection(beto(), 'usuarios/ana/registros')), base));
  await assertSucceeds(deleteDoc(ref));
});

// ── v5.6: comentarios de la beta (usabilidad y accesibilidad) ──
const comentario = (extra = {}) => ({ area: 'teclado', facilidad: 4, texto: 'No encontré cómo cerrar el plan con Escape', pagina: 'mi-espacio',
  plataforma: 'web', ancho: 390, prefs: { tema: 'oscuro', letra: 18, baja: false, movimiento: true, modo: 'normal' }, version: '5.6',
  creado_en: serverTimestamp(), ...extra });
test('comentarios de la beta: se crean sin datos de la cuenta, validados, y solo el panel los lee', async () => {
  await assertSucceeds(addDoc(collection(ana(), 'comentarios_beta'), comentario()));
  await assertSucceeds(addDoc(collection(ana(), 'comentarios_beta'), comentario({ facilidad: null })));
  await assertFails(addDoc(collection(anonimo(), 'comentarios_beta'), comentario()));
  await assertFails(addDoc(collection(ana(), 'comentarios_beta'), comentario({ uid: 'ana' })));
  await assertFails(addDoc(collection(ana(), 'comentarios_beta'), comentario({ area: 'hackeo' })));
  await assertFails(addDoc(collection(ana(), 'comentarios_beta'), comentario({ facilidad: 9 })));
  await assertFails(addDoc(collection(ana(), 'comentarios_beta'), comentario({ texto: 'x'.repeat(1001) })));
  await assertFails(addDoc(collection(ana(), 'comentarios_beta'), comentario({ prefs: { tema: 'oscuro', letra: 18, baja: false, movimiento: true, modo: 'normal', email: 'a@b.mx' } })));
  await assertFails(getDocs(collection(ana(), 'comentarios_beta')));
  const admin = await administradora();
  await assertSucceeds(getDocs(collection(admin, 'comentarios_beta')));
});
