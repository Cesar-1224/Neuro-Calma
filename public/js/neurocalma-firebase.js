/*
 * NeuroCalma — capa de datos con Firebase (Authentication + Firestore).
 *
 * Estructura en Firestore:
 *   usuarios/{uid}                                  { nombre, email, total_preguntas, creado_en, actualizado_en }
 *   usuarios/{uid}/conversaciones/{convId}          { titulo, total_mensajes, creado_en, actualizado_en }
 *   usuarios/{uid}/conversaciones/{convId}/mensajes/{msgId}
 *        { rol, contenido, orden, creado_en, es_crisis, item_id, respuesta_idx, confianza, dentro_tema, valoracion }
 *   usuarios/{uid}/memoria/resumen                  lo que el asistente aprendió de la persona (ver js/memoria.js)
 *   aprendizaje5/{itemId}                           { s0, t0, … ss0, ts0, … } suma y total de valoraciones por respuesta (contenido v5)
 *   vocabulario/global                              { p: { palabra: { tema: n } } } palabras aprendidas entre todas las personas
 *   sugerencias/{id}                                preguntas sin respuesta, anónimas (las revisa el panel)
 *   admins/{uid}                                    quién puede abrir panel.html (se crea a mano en la consola)
 *
 * Expone window.NeuroCalma para que el index.html lo use.
 */

import { initializeApp } from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-app.js';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, browserPopupRedirectResolver,
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  sendPasswordResetEmail, sendEmailVerification, reload, updateProfile, deleteUser,
  EmailAuthProvider, GoogleAuthProvider, OAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  signInWithCredential, reauthenticateWithCredential, reauthenticateWithPopup, updatePassword,
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, doc, collection, getDoc, getDocs,
  setDoc, writeBatch, query, orderBy, limit, onSnapshot, serverTimestamp, increment, deleteField,
} from 'https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore.js';
import * as configuracion from './firebase-config.js';
const { firebaseConfig, firestoreDatabaseId } = configuracion;
const apiConfig = configuracion.apiConfig || { url: '' };
import { MotorInteligente } from './motor.js';
import { aplicar, desdeDocumento, memoriaVacia, olvidarConversacion } from './memoria.js';
import { analizarRegistros, resumirRegistros, recomendar, generarPlan, validarRegistro } from './analisis.js';
import { validarNombre, validarEmail, validarPasswordNueva, validarPasswordActual } from './validacion.js';
import { normalizarModo, debeMejorar, contextoMejorada, unirMejorada } from './mejorada.js';

const TITULO_MAX = 65;
const configurado = !String(firebaseConfig.apiKey || '').startsWith('PEGA_AQUI');

// ── plataforma: web o app nativa (Capacitor) ─────────────
const cap = window.Capacitor;
const esNativo = () => !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
const plataforma = () => (esNativo() && typeof cap.getPlatform === 'function' ? cap.getPlatform() : 'web');
const pluginAuth = () => {
  const p = cap && ((cap.Plugins && cap.Plugins.FirebaseAuthentication) ||
            (typeof cap.registerPlugin === 'function' && cap.registerPlugin('FirebaseAuthentication')));
  if (!p) throw Object.assign(new Error('Falta el complemento de inicio de sesión en la app.'), { code: 'nc/sin-plugin' });
  return p;
};

const app = initializeApp(firebaseConfig);
// En la app nativa: sin resolutor de ventanas (evita que el login se congele en iOS);
// en la web: con resolutor para «Continuar con Google».
const auth = initializeAuth(app, esNativo()
  ? { persistence: [indexedDBLocalPersistence, browserLocalPersistence] }
  : { persistence: [indexedDBLocalPersistence, browserLocalPersistence], popupRedirectResolver: browserPopupRedirectResolver });
auth.languageCode = 'es';
let db;
try {
  // Caché local: menos lecturas (ahorra cuota gratis) y funciona con mala conexión.
  db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }, firestoreDatabaseId || '(default)');
} catch (e) {
  db = initializeFirestore(app, {}, firestoreDatabaseId || '(default)');
}

const proveedorGoogle = new GoogleAuthProvider();
proveedorGoogle.setCustomParameters({ prompt: 'select_account' });

let motor = null;
let usuarioActual = null;

// ── utilidades ───────────────────────────────────────────
const tituloDesde = t => (String(t || '').split(/\s+/).join(' ').trim().slice(0, TITULO_MAX).trim() || 'Conversación');
const aISO = ts => {
  if (!ts) return new Date().toISOString();
  if (typeof ts.toDate === 'function') return ts.toDate().toISOString();
  return new Date(ts).toISOString();
};
const limpiarNombre = n => String(n || '').split(/\s+/).join(' ').trim().slice(0, 80);
const errorNC = (code, mensaje) => Object.assign(new Error(mensaje || MENSAJES_ERROR[code] || code), { code });
const exigirSesion = () => {
  if (!usuarioActual) throw errorNC('nc/sin-sesion');
  return usuarioActual;
};
const refUsuario = uid => doc(db, 'usuarios', uid);
const refConvs = uid => collection(db, 'usuarios', uid, 'conversaciones');
const refConv = (uid, cid) => doc(db, 'usuarios', uid, 'conversaciones', cid);
const refMsgs = (uid, cid) => collection(db, 'usuarios', uid, 'conversaciones', cid, 'mensajes');
const refMsg = (uid, cid, mid) => doc(db, 'usuarios', uid, 'conversaciones', cid, 'mensajes', mid);
const refMemoria = uid => doc(db, 'usuarios', uid, 'memoria', 'resumen');
const refPerfil = uid => doc(db, 'usuarios', uid, 'perfil', 'sensorial');
const refRegistros = uid => collection(db, 'usuarios', uid, 'registros');
const refRegistro = (uid, rid) => doc(db, 'usuarios', uid, 'registros', rid);
const MAX_REGISTROS_ANALISIS = 500;
const COL_APRENDIZAJE = 'aprendizaje5';   // contenido v5: las valoraciones de versiones anteriores no aplican
const refAprendizaje = itemId => doc(db, COL_APRENDIZAJE, itemId);
const refVocabulario = () => doc(db, 'vocabulario', 'global');
const aMs = v => (v && typeof v.toMillis === 'function' ? v.toMillis() : typeof v === 'number' ? v : (Date.parse(v) || 0));

// ── memoria del asistente entre conversaciones (ver js/memoria.js) ──
let memoriaCache = null;
const historiales = new Map();   // conversación → últimos mensajes (contexto para el motor)
let vocabularioCache = null;     // vocabulario compartido (se lee una vez por sesión)

async function cargarMemoria() {
  const u = exigirSesion();
  if (memoriaCache && memoriaCache._uid === u.uid) return memoriaCache;
  let datos = {};
  try { const snap = await getDoc(refMemoria(u.uid)); datos = snap.exists() ? snap.data() : {}; }
  catch (e) { console.warn('memoria', e); }
  const { mem, migrar } = desdeDocumento(datos);
  if (migrar) {
    // Viene de una versión anterior del contenido: se conservan temas, apodo y estilo; se reinicia lo demás.
    try { const b = writeBatch(db); b.update(refMemoria(u.uid), { ...migrar, actualizado_en: serverTimestamp() }); await b.commit(); }
    catch (e) { console.warn('migrar memoria', e); }
  }
  memoriaCache = { ...mem, _uid: u.uid };
  return memoriaCache;
}

async function cargarVocabulario() {
  if (vocabularioCache) return vocabularioCache;
  try { const snap = await getDoc(refVocabulario()); vocabularioCache = (snap.exists() && snap.data().p) || {}; }
  catch (e) { vocabularioCache = {}; }
  return vocabularioCache;
}

/** Lo que el asistente recuerda de ti (para mostrarlo o depurarlo). */
async function memoria() {
  const { _uid, ...m } = await cargarMemoria();
  return structuredClone(m);
}

/** Borra la memoria del asistente (no borra las conversaciones). */
async function olvidarMemoria() {
  const u = exigirSesion();
  const batch = writeBatch(db);
  batch.delete(refMemoria(u.uid));
  await batch.commit();
  memoriaCache = { ...memoriaVacia(), _uid: u.uid };
}

/** Guarda en el documento de memoria los cambios que devolvió aplicar(). */
function guardarCambiosMemoria(batch, uid, cambios) {
  if (!cambios || !Object.keys(cambios).length) return;
  if (cambios.olvidar) { batch.delete(refMemoria(uid)); return; }
  batch.set(refMemoria(uid), { ...cambios, actualizado_en: serverTimestamp() }, { merge: true });
}

/** Suma una palabra aprendida al vocabulario compartido (una vez por persona y palabra). */
async function sumarVocabulario({ palabra, tema }) {
  if (!/^[a-z]{3,20}$/.test(palabra) || !/^[a-z_]{2,40}$/.test(tema)) return;
  await setDoc(refVocabulario(), { p: { [palabra]: { [tema]: increment(1) } }, ult: { palabra, tema }, actualizado_en: serverTimestamp() }, { merge: true });
  if (vocabularioCache) {
    vocabularioCache[palabra] = vocabularioCache[palabra] || {};
    vocabularioCache[palabra][tema] = (vocabularioCache[palabra][tema] || 0) + 1;
  }
}

const simplificar = m => ({ id: m.id || null, rol: m.rol, contenido: m.contenido, item_id: m.item_id ?? null,
  respuesta_idx: m.respuesta_idx ?? null, seguimiento_idx: m.seguimiento_idx ?? null, intencion: m.intencion ?? null,
  pendiente: m.pendiente ?? null, ofrece_completa: !!m.ofrece_completa, pide_escala: m.pide_escala ?? null, escala: m.escala ?? null });

/** Quita correos, teléfonos y números largos antes de guardar una sugerencia anónima. */
const anonimizar = t => String(t || '')
  .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[correo]')
  .replace(/\+?\d[\d\s().-]{6,}\d/g, '[número]')
  .replace(/\s+/g, ' ').trim().slice(0, 160);

/**
 * Guarda un lote. Sin internet, Firestore lo aplica en la caché local de inmediato y lo envía al volver la red,
 * pero la promesa no termina hasta entonces: en ese caso no se espera (si no, la app se quedaría congelada).
 */
async function confirmar(lote) {
  const promesa = lote.commit();
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    promesa.catch(e => console.warn('se guardará al volver la conexión', e && e.code));
    return;
  }
  await promesa;
}

// ── API de NeuroCalma (opcional) ─────────────────────────
const anonimizarLargo = (t, max) => String(t || '').replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[correo]').replace(/\+?\d[\d\s().-]{6,}\d/g, '[número]').replace(/\s+/g, ' ').trim().slice(0, max);
// Modo de respuesta (v5.6): «normal» = solo motor local; «mejorada» = motor local + IA de la API.
// Se guarda en este dispositivo (nc-modo). Si nunca se eligió, empieza en normal.
const leerModo = () => { try { return normalizarModo(localStorage.getItem('nc-modo')); } catch (e) { return 'normal'; } };
const iaPermitida = () => leerModo() === 'mejorada';
const apiConfigurada = () => !!(apiConfig.url && /^https:\/\//.test(apiConfig.url));
function apiDisponible() { return !!(apiConfigurada() && (typeof navigator === 'undefined' || navigator.onLine !== false)); }
/** Llama a la API con el token de la sesión. Devuelve null si no está configurada, no hay red, tarda mucho o falla. */
async function llamarApi(ruta, cuerpo, { tiempo = apiConfig.tiempoMaximoMs || 8000 } = {}) {
  if (!apiDisponible() || !auth.currentUser) return null;
  const control = new AbortController();
  const reloj = setTimeout(() => control.abort(), tiempo);
  try {
    const token = await auth.currentUser.getIdToken();
    const r = await fetch(apiConfig.url.replace(/\/$/, '') + ruta, {
      method: 'POST', signal: control.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(cuerpo),
    });
    if (!r.ok) return null;
    return await r.json();
  } catch (e) { return null; }
  finally { clearTimeout(reloj); }
}

const MENSAJES_ERROR = {
  'auth/email-already-in-use': 'Ya hay una cuenta con ese correo. Entra con él o recupera tu contraseña.',
  'auth/invalid-email': 'Revisa tu correo; debe verse como nombre@dominio.com',
  'auth/missing-email': 'Escribe tu correo.',
  'auth/missing-password': 'Escribe tu contraseña.',
  'auth/weak-password': 'Tu contraseña necesita al menos 8 caracteres, una letra y un número.',
  'auth/password-does-not-meet-requirements': 'Tu contraseña necesita al menos 8 caracteres, una letra y un número.',
  'auth/invalid-credential': 'El correo o la contraseña no coinciden.',
  'auth/invalid-login-credentials': 'El correo o la contraseña no coinciden.',
  'auth/wrong-password': 'El correo o la contraseña no coinciden.',
  'auth/user-not-found': 'El correo o la contraseña no coinciden.',
  'auth/user-mismatch': 'Elegiste una cuenta distinta a la que tiene la sesión abierta.',
  'auth/user-disabled': 'Esta cuenta está desactivada.',
  'auth/too-many-requests': 'Hubo muchos intentos seguidos. Espera unos minutos y vuelve a intentarlo.',
  'auth/network-request-failed': 'No hay conexión a internet. Revisa tu red y vuelve a intentarlo.',
  'auth/requires-recent-login': 'Por seguridad, confirma tu identidad de nuevo.',
  'auth/popup-blocked': 'Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes para este sitio.',
  'auth/account-exists-with-different-credential': 'Ese correo ya tiene cuenta con otro método. Entra como lo hiciste la primera vez.',
  'auth/credential-already-in-use': 'Esa cuenta ya está vinculada a otro usuario.',
  'auth/unauthorized-domain': 'Este dominio no está autorizado en Firebase Authentication.',
  'auth/expired-action-code': 'El enlace ya expiró. Pide uno nuevo.',
  'auth/invalid-action-code': 'El enlace no es válido o ya se usó. Pide uno nuevo.',
  'auth/api-key-not-valid': 'Falta configurar Firebase (js/firebase-config.js).',
  'auth/configuration-not-found': 'Activa el método de acceso en Firebase Authentication.',
  'auth/operation-not-allowed': 'Activa el método de acceso en Firebase Authentication.',
  'permission-denied': 'No tienes permiso para esa acción.',
  'unavailable': 'Sin conexión con el servidor. Inténtalo de nuevo.',
  'resource-exhausted': 'Se alcanzó el límite gratuito de hoy. Inténtalo más tarde.',
  'nc/sin-sesion': 'Inicia sesión primero.',
  'nc/sin-config': 'Falta configurar Firebase: pega tus datos en js/firebase-config.js.',
  'nc/sin-plugin': 'Falta el complemento de inicio de sesión en la app. Reinstala la última versión.',
  'nc/no-verificado': 'Confirma tu correo con el enlace que te enviamos.',
  'nc/password-requerida': 'Escribe tu contraseña para confirmar.',
  'nc/cancelado': '',
  'nc/no-admin': 'Esta cuenta no tiene acceso al panel.',
};
const CODIGOS_CANCELACION = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'];
/** true si el error es solo que la persona cerró la ventana de Google/Apple (no hay que mostrar nada). */
export const esCancelacion = e => !!e && (CODIGOS_CANCELACION.includes(e.code) || e.code === 'nc/cancelado' ||
  /cancel/i.test(String(e.message || '')) && !e.code?.startsWith('auth/'));
export const errorAmigable = e => (e && e.code in MENSAJES_ERROR ? MENSAJES_ERROR[e.code] : null) ||
  (e && e.message) || 'Ocurrió un error inesperado.';

// ── base de conocimiento ─────────────────────────────────
async function cargarMotor() {
  if (motor) return motor;
  const r = await fetch('base_conocimiento.json', { cache: 'no-cache' });
  if (!r.ok) throw new Error('No se pudo cargar la base de conocimiento.');
  motor = new MotorInteligente(await r.json());
  return motor;
}

// ── sesión ───────────────────────────────────────────────
const metodos = user => (user ? user.providerData.map(p => p.providerId) : []);
/** Solo las cuentas de correo/contraseña necesitan confirmar el correo (Google y Apple ya lo verifican). */
const necesitaVerificar = user => !!user && !user.emailVerified && !metodos(user).some(m => m === 'google.com' || m === 'apple.com');

async function asegurarPerfil(user) {
  const ref = refUsuario(user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return snap.data();
  const datos = {
    nombre: limpiarNombre(user.displayName || (user.email || 'Usuario').split('@')[0]) || 'Usuario',
    email: user.email || null,
    total_preguntas: 0,
    creado_en: serverTimestamp(),
    actualizado_en: serverTimestamp(),
  };
  await setDoc(ref, datos);
  return datos;
}

/*
 * Estado de la sesión para la pantalla de acceso:
 *   { tipo: 'fuera' }                         sin sesión
 *   { tipo: 'verificar', email }              cuenta creada; falta confirmar el correo
 *   { tipo: 'dentro', usuario }               lista para usar la app
 *   { tipo: 'error', error }                  algo falló al cargar el perfil
 */
const oyentesEstado = new Set();
let ultimoEstado = null;
function publicar(estado) { ultimoEstado = estado; oyentesEstado.forEach(f => { try { f(estado); } catch (e) { console.error(e); } }); }

async function procesarUsuario(user) {
  if (!user) { usuarioActual = null; memoriaCache = null; historiales.clear(); publicar({ tipo: 'fuera' }); return; }
  if (necesitaVerificar(user)) { usuarioActual = null; publicar({ tipo: 'verificar', email: user.email }); return; }
  try {
    const perfil = await asegurarPerfil(user);
    usuarioActual = { uid: user.uid, email: user.email, nombre: perfil.nombre, metodos: metodos(user) };
    publicar({ tipo: 'dentro', usuario: usuarioActual });
  } catch (e) {
    console.error(e);
    usuarioActual = null;
    publicar({ tipo: 'error', error: e });
  }
}
onAuthStateChanged(auth, procesarUsuario);
if (!esNativo()) getRedirectResult(auth).catch(e => { if (!esCancelacion(e)) publicar({ tipo: 'error', error: e }); });

function onEstado(callback) {
  oyentesEstado.add(callback);
  if (ultimoEstado) setTimeout(() => callback(ultimoEstado), 0);
  return () => oyentesEstado.delete(callback);
}

/** Compatibilidad: avisa solo cuando hay un usuario listo (o null). */
function onSesion(callback) {
  return onEstado(e => {
    if (e.tipo === 'dentro') callback(e.usuario);
    else if (e.tipo === 'error') callback(null, e.error);
    else callback(null);
  });
}

function validarConfig() { if (!configurado) throw errorNC('nc/sin-config'); }
function exigir(resultado, code = 'nc/validacion') { if (!resultado.ok) throw errorNC(code, resultado.error); return resultado.valor; }

async function registrar(nombre, email, password) {
  validarConfig();
  nombre = exigir(validarNombre(nombre));
  email = exigir(validarEmail(email));
  password = exigir(validarPasswordNueva(password, email));
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(cred.user, { displayName: nombre });
  try { await sendEmailVerification(cred.user); } catch (e) { console.warn('verificación', e); }
  return { email: cred.user.email };
}

async function entrar(email, password) {
  validarConfig();
  email = exigir(validarEmail(email));
  password = exigir(validarPasswordActual(password));
  await signInWithEmailAndPassword(auth, email, password);
}

async function entrarConGoogle() {
  validarConfig();
  if (esNativo()) {
    let r;
    try { r = await pluginAuth().signInWithGoogle({ skipNativeAuth: true }); }
    catch (e) { if (esCancelacion(e)) throw errorNC('nc/cancelado'); throw e; }
    if (!r || !r.credential || !r.credential.idToken) throw errorNC('nc/cancelado');
    await signInWithCredential(auth, GoogleAuthProvider.credential(r.credential.idToken));
    return;
  }
  try {
    await signInWithPopup(auth, proveedorGoogle);
  } catch (e) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) {
      await signInWithRedirect(auth, proveedorGoogle); // la página se recarga y vuelve con la sesión
      return;
    }
    if (esCancelacion(e)) throw errorNC('nc/cancelado');
    throw e;
  }
}

async function credencialApple() {
  let r;
  try { r = await pluginAuth().signInWithApple({ skipNativeAuth: true }); }
  catch (e) { if (esCancelacion(e)) throw errorNC('nc/cancelado'); throw e; }
  if (!r || !r.credential || !r.credential.idToken) throw errorNC('nc/cancelado');
  return new OAuthProvider('apple.com').credential({ idToken: r.credential.idToken, rawNonce: r.credential.nonce });
}

async function entrarConApple() {
  validarConfig();
  if (plataforma() !== 'ios') throw errorNC('auth/operation-not-allowed', 'Apple está disponible en la app de iPhone.');
  await signInWithCredential(auth, await credencialApple());
}

/** Métodos que la pantalla debe mostrar en este dispositivo. */
function metodosDisponibles() {
  return { correo: true, google: true, apple: plataforma() === 'ios' };
}

async function reenviarVerificacion() {
  const user = auth.currentUser;
  if (!user) throw errorNC('nc/sin-sesion');
  await sendEmailVerification(user);
}

/** Vuelve a consultar si ya se confirmó el correo; si sí, entra a la app. */
async function comprobarVerificacion() {
  const user = auth.currentUser;
  if (!user) throw errorNC('nc/sin-sesion');
  await reload(user);
  if (necesitaVerificar(user)) return false;
  await user.getIdToken(true); // token nuevo con email_verified = true (lo exigen las reglas)
  await procesarUsuario(user);
  return true;
}

async function recuperarPassword(email) {
  validarConfig();
  email = exigir(validarEmail(email));
  await sendPasswordResetEmail(auth, email);
}

async function salir() {
  usuarioActual = null;
  if (esNativo()) { try { await pluginAuth().signOut(); } catch (e) { /* sin sesión nativa */ } }
  await signOut(auth);
}

async function cambiarNombre(nombre) {
  const u = exigirSesion();
  nombre = exigir(validarNombre(nombre));
  const batch = writeBatch(db);
  batch.update(refUsuario(u.uid), { nombre, actualizado_en: serverTimestamp() });
  await batch.commit();
  await updateProfile(auth.currentUser, { displayName: nombre });
  u.nombre = nombre;
  return u;
}

/** Cómo debe confirmar su identidad esta cuenta: 'password' | 'google.com' | 'apple.com'. */
function metodoDeAcceso() {
  const m = metodos(auth.currentUser);
  return m.includes('password') ? 'password' : m.includes('google.com') ? 'google.com' : m.includes('apple.com') ? 'apple.com' : 'password';
}

async function reautenticar(password) {
  const user = auth.currentUser;
  if (!user) throw errorNC('nc/sin-sesion');
  const metodo = metodoDeAcceso();
  if (metodo === 'password') {
    if (!password) throw errorNC('nc/password-requerida');
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, password));
  } else if (metodo === 'google.com') {
    if (esNativo()) {
      const r = await pluginAuth().signInWithGoogle({ skipNativeAuth: true });
      await reauthenticateWithCredential(user, GoogleAuthProvider.credential(r.credential.idToken));
    } else {
      try { await reauthenticateWithPopup(user, proveedorGoogle); }
      catch (e) { if (esCancelacion(e)) throw errorNC('nc/cancelado'); throw e; }
    }
  } else {
    await reauthenticateWithCredential(user, await credencialApple());
  }
  return user;
}

async function cambiarPassword(actual, nueva) {
  exigirSesion();
  const user = auth.currentUser;
  nueva = exigir(validarPasswordNueva(nueva, user.email));
  await reautenticar(actual);
  await updatePassword(user, nueva);
}

// ── lectura en tiempo real ───────────────────────────────
function escucharPerfil(callback) {
  const u = exigirSesion();
  return onSnapshot(refUsuario(u.uid), snap => {
    const d = snap.data({ serverTimestamps: 'estimate' }) || {};
    callback({ nombre: d.nombre || u.nombre, email: d.email || u.email, total_preguntas: d.total_preguntas || 0 });
  }, e => console.error('perfil', e));
}

function conversacionPublica(snap) {
  const d = snap.data({ serverTimestamps: 'estimate' });
  return { id: snap.id, titulo: d.titulo, total_mensajes: d.total_mensajes || 0,
           creado_en: aISO(d.creado_en), actualizado_en: aISO(d.actualizado_en) };
}

function mensajePublico(snap) {
  const d = snap.data({ serverTimestamps: 'estimate' });
  return { id: snap.id, rol: d.rol, contenido: d.contenido, item_id: d.item_id ?? null,
           respuesta_idx: d.respuesta_idx ?? null, confianza: d.confianza ?? null,
           dentro_tema: d.dentro_tema ?? null, es_crisis: !!d.es_crisis, valoracion: d.valoracion ?? null,
           seguimiento_idx: d.seguimiento_idx ?? null, intencion: d.intencion ?? null,
           pendiente: d.pendiente ?? null, ofrece_completa: !!d.ofrece_completa,
           pide_escala: d.pide_escala ?? null, escala: d.escala ?? null, origen: d.origen || 'local',
           orden: d.orden, creado_en: aISO(d.creado_en) };
}

function escucharConversaciones(callback, maximo = 100) {
  const u = exigirSesion();
  const q = query(refConvs(u.uid), orderBy('actualizado_en', 'desc'), limit(maximo));
  return onSnapshot(q, snap => callback(snap.docs.map(conversacionPublica)), e => console.error('conversaciones', e));
}

async function mensajes(convId) {
  const u = exigirSesion();
  const snap = await getDocs(query(refMsgs(u.uid, convId), orderBy('orden', 'asc')));
  return snap.docs.map(mensajePublico);
}

function escucharMensajes(convId, callback) {
  const u = exigirSesion();
  return onSnapshot(query(refMsgs(u.uid, convId), orderBy('orden', 'asc')),
    snap => callback(snap.docs.map(mensajePublico)), e => console.error('mensajes', e));
}

// ── chat ─────────────────────────────────────────────────
let ultimoOrden = 0;
const siguienteOrden = () => { ultimoOrden = Math.max(Date.now() * 2, ultimoOrden + 2); return ultimoOrden; };

/**
 * Pregunta a la IA y guarda pregunta + respuesta de forma atómica.
 * convId: conversación existente o null para crear una nueva.
 */
async function preguntar(pregunta, convId = null, contexto = null, opciones = {}) {
  const u = exigirSesion();
  pregunta = String(pregunta || '').trim().slice(0, 4000);
  if (!pregunta) throw Object.assign(new Error('La pregunta está vacía.'), { code: 'nc/vacia' });
  const [m, mem, vocab, perfil, listaReg] = await Promise.all([cargarMotor(), cargarMemoria(), cargarVocabulario(),
    perfilSensorial().catch(() => null), registros().catch(() => [])]);

  // Contexto: lo último que se dijo en esta conversación + la memoria de conversaciones anteriores.
  let historial = convId ? historiales.get(convId) : [];
  if (!historial) {
    try { historial = (await mensajes(convId)).map(simplificar); } catch (e) { historial = []; }
  }
  const patronesChat = listaReg && listaReg.length ? analizarRegistros(listaReg) : null;
  const ctx = { historial: historial.slice(-60), memoria: mem, nombre: u.nombre, vocabulario: vocab, perfilSensorial: perfil, patrones: patronesChat };
  const analisis = m.analizar(pregunta, ctx);
  const temaId = (analisis.item && analisis.item.id) || analisis.temaId || null;
  let aprendizaje = null;
  if (temaId) {
    try {
      const s = await getDoc(refAprendizaje(temaId));
      aprendizaje = s.exists() ? s.data() : null;
    } catch (e) { /* sin aprendizaje: se usa el valor neutral */ }
  }
  const r = m.responder(pregunta, analisis, aprendizaje, ctx);
  r.razon = m.explicar(analisis, r);
  // Respuesta mejorada: el motor local ya respondió (borrador); la API lo mejora con IA. Si falla, se queda la local.
  // En modo normal no sale nada a internet: todo viene de la memoria cargada.
  const modo = normalizarModo(opciones.modo || leerModo());
  r.origen = 'local';
  if (modo === 'mejorada' && debeMejorar(r) && apiDisponible()) {
    const ia = await llamarApi('/v1/conversar', {
      modo: 'mejorada',
      mensaje: anonimizarLargo(pregunta, 600),
      historial: historial.slice(-8).map(x => ({ rol: x.rol, texto: anonimizarLargo(x.contenido, 600) })),
      contexto: contextoMejorada(m, r, analisis, { memoria: mem, perfil }),
    }, { tiempo: apiConfig.tiempoMejoradaMs || 25000 });
    if (unirMejorada(r, ia)) r.razon.push(`respuesta mejorada con IA (${ia.proveedor || 'en línea'}) a partir del motor local`);
    else r.razon.push('respuesta mejorada no disponible: se usó el motor local');
  }
  console.info('[NeuroCalma · razonamiento]', r.razon.join(' | '));

  const batch = writeBatch(db);
  let nueva = false;
  let conv;
  if (convId) {
    conv = refConv(u.uid, convId);
    batch.update(conv, { actualizado_en: serverTimestamp(), total_mensajes: increment(2) });
  } else {
    conv = doc(refConvs(u.uid));
    nueva = true;
    batch.set(conv, { titulo: tituloDesde(pregunta), total_mensajes: 2,
                      creado_en: serverTimestamp(), actualizado_en: serverTimestamp() });
  }
  const msgUsuario = doc(refMsgs(u.uid, conv.id));
  const msgBot = doc(refMsgs(u.uid, conv.id));
  const orden = siguienteOrden();
  batch.set(msgUsuario, { rol: 'usuario', contenido: pregunta, orden, es_crisis: r.es_crisis,
                          creado_en: serverTimestamp(), ...(contexto && Object.keys(contexto).length ? { contexto: JSON.stringify(contexto).slice(0, 4000) } : {}) });
  batch.set(msgBot, { rol: 'asistente', contenido: r.respuesta, orden: orden + 1, es_crisis: r.es_crisis,
                      item_id: r.item_id, respuesta_idx: r.respuesta_idx, seguimiento_idx: r.seguimiento_idx,
                      intencion: r.intencion, confianza: r.confianza, dentro_tema: r.dentro_tema,
                      ...(r.pendiente ? { pendiente: r.pendiente } : {}), ...(r.ofrece_completa ? { ofrece_completa: true } : {}),
                      ...(r.pide_escala ? { pide_escala: r.pide_escala } : {}), ...(Number.isInteger(r.escala) ? { escala: r.escala } : {}),
                      ...(r.origen === 'mejorada' ? { origen: 'mejorada' } : {}),
                      creado_en: serverTimestamp() });
  batch.update(refUsuario(u.uid), { total_preguntas: increment(1) });

  // Memoria: temas hablados, preferencias, qué le sirvió, perfil de estrategias y vocabulario aprendido.
  const res = aplicar(mem, r, { conv: conv.id, msg: msgBot.id });
  guardarCambiosMemoria(batch, u.uid, res.cambios);
  // Preguntas que el asistente no supo responder: se guardan SIN datos de la persona, para mejorar el contenido.
  // «Anota que me abrumé en el metro por el ruido, un 8»: el chat también registra situaciones.
  let registroNuevo = null;
  if (r.registro) {
    try { registroNuevo = { ref: doc(refRegistros(u.uid)), datos: formaRegistro({ ...r.registro, origen: 'chat' }) }; }
    catch (e) { console.warn('registro desde el chat', e); }
    if (registroNuevo) batch.set(registroNuevo.ref, { ...registroNuevo.datos, creado_en: serverTimestamp(), actualizado_en: serverTimestamp() });
  }
  const textoSugerencia = r.memoria && r.memoria.sinRespuesta ? anonimizar(pregunta) : '';
  if (textoSugerencia.length >= 2) batch.set(doc(collection(db, 'sugerencias')), { texto: textoSugerencia, creado_en: serverTimestamp() });
  await confirmar(batch);

  // Actualizar cachés locales
  memoriaCache = { ...res.mem, _uid: u.uid };
  if (registroNuevo && registrosCache && registrosCache._uid === u.uid) registrosCache.lista.unshift({ id: registroNuevo.ref.id, ...registroNuevo.datos });
  historial.push({ id: msgUsuario.id, rol: 'usuario', contenido: pregunta },
    { id: msgBot.id, rol: 'asistente', contenido: r.respuesta, item_id: r.item_id, respuesta_idx: r.respuesta_idx,
      seguimiento_idx: r.seguimiento_idx, intencion: r.intencion, pendiente: r.pendiente || null, ofrece_completa: !!r.ofrece_completa,
      pide_escala: r.pide_escala || null, escala: Number.isInteger(r.escala) ? r.escala : null });
  historiales.set(conv.id, historial.slice(-60));

  // Aprendizaje para todas las personas (después de guardar, para no bloquear la respuesta si falla).
  if (res.valoracion && res.valoracion.msg) {
    try { await valorar(res.valoracion.conv || conv.id, res.valoracion.msg, res.valoracion.puntos, { soloSiVacio: res.valoracion.debil }); }
    catch (e) { console.warn('aprendizaje', e); }
  }
  for (const v of res.vocabulario) { try { await sumarVocabulario(v); } catch (e) { console.warn('vocabulario', e); } }

  const valorable = !!r.item_id && (Number.isInteger(r.respuesta_idx) || Number.isInteger(r.seguimiento_idx)) && !r.es_crisis;
  return {
    conversacion_id: conv.id,
    conversacion_nueva: nueva,
    mensaje_usuario_id: msgUsuario.id,
    respuesta: { id: msgBot.id, contenido: r.respuesta, item_id: r.item_id, respuesta_idx: r.respuesta_idx,
                 seguimiento_idx: r.seguimiento_idx, intencion: r.intencion, valorable,
                 confianza: r.confianza, dentro_tema: r.dentro_tema, es_crisis: r.es_crisis, razon: r.razon,
                 origen: r.origen || 'local', proveedor: r.proveedor || null },
  };
}

/**
 * Valora una respuesta (1-10). Se puede cambiar; el aprendizaje se ajusta con la diferencia.
 * opciones.soloSiVacio: no cambia una valoración que la persona ya dio (para señales suaves como «gracias»).
 */
async function valorar(convId, mensajeId, puntuacion, opciones = {}) {
  const u = exigirSesion();
  puntuacion = Math.round(Number(puntuacion));
  if (!(puntuacion >= 1 && puntuacion <= 10)) throw new Error('La valoración debe ser de 1 a 10.');
  const ref = refMsg(u.uid, convId, mensajeId);
  const snap = await getDoc(ref);
  if (!snap.exists()) throw new Error('Mensaje no encontrado.');
  const m = snap.data();
  const esRespuesta = Number.isInteger(m.respuesta_idx);
  if (m.rol !== 'asistente' || m.item_id == null || (!esRespuesta && !Number.isInteger(m.seguimiento_idx))) throw new Error('Este mensaje no se puede valorar.');
  const previa = m.valoracion ?? null;
  if (previa === puntuacion || (opciones.soloSiVacio && previa != null)) return { puntuacion: previa };
  // Respuesta i → s{i}/t{i};  consejo de seguimiento i → ss{i}/ts{i}
  const k = esRespuesta ? String(m.respuesta_idx) : 's' + m.seguimiento_idx;
  const batch = writeBatch(db);
  batch.update(ref, { valoracion: puntuacion });
  batch.set(refAprendizaje(m.item_id), {
    ['s' + k]: increment(puntuacion - (previa ?? 0)),
    ['t' + k]: increment(previa == null ? 1 : 0),
    ref_conv: convId, ref_msg: mensajeId, actualizado_en: serverTimestamp(),
  }, { merge: true });
  await confirmar(batch);
  return { puntuacion };
}

/**
 * Botones «Me sirvió» / «No me sirvió» de una respuesta: lo recuerda para esta persona
 * (y su perfil de estrategias) y suma al aprendizaje de todas las personas.
 */
async function opinar(convId, mensajeId, util) {
  const u = exigirSesion();
  const [m, mem] = await Promise.all([cargarMotor(), cargarMemoria()]);
  const snap = await getDoc(refMsg(u.uid, convId, mensajeId));
  if (!snap.exists()) throw new Error('Mensaje no encontrado.');
  const d = snap.data();
  if (d.rol !== 'asistente' || !d.item_id || !(Number.isInteger(d.respuesta_idx) || Number.isInteger(d.seguimiento_idx))) throw new Error('Este mensaje no se puede valorar.');
  const feedback = m.feedbackDeMensaje({ ...d, id: mensajeId }, util ? 1 : -1, 'fuerte', convId);
  const res = aplicar(mem, { item_id: null, memoria: { feedback } }, { conv: convId, msg: mensajeId });
  const batch = writeBatch(db);
  guardarCambiosMemoria(batch, u.uid, res.cambios);
  await confirmar(batch);
  memoriaCache = { ...res.mem, _uid: u.uid };
  await valorar(convId, mensajeId, util ? 9 : 3);
  return { util: !!util };
}

// ── perfil sensorial y registro de situaciones ──────────
let perfilCache = null;      // { _uid, ...datos }
let registrosCache = null;   // { _uid, lista }
const CAMPOS_PERFIL = ['sentidos', 'detonantes', 'calman', 'evitar', 'notas', 'baja_estimulacion'];

async function perfilSensorial() {
  const u = exigirSesion();
  if (perfilCache && perfilCache._uid === u.uid) return perfilCache;
  let datos = {};
  try { const s = await getDoc(refPerfil(u.uid)); if (s.exists()) datos = s.data(); } catch (e) { console.warn('perfil', e); }
  perfilCache = { _uid: u.uid, sentidos: {}, detonantes: [], calman: [], evitar: [], notas: '', baja_estimulacion: false, ...datos };
  return perfilCache;
}

/** Guarda (o actualiza) el perfil sensorial. Solo se guardan los campos conocidos. */
async function guardarPerfil(cambios) {
  const u = exigirSesion();
  const datos = {};
  for (const k of CAMPOS_PERFIL) if (k in cambios) datos[k] = cambios[k];
  if (datos.notas !== undefined) datos.notas = String(datos.notas || '').slice(0, 500);
  const b = writeBatch(db);
  b.set(refPerfil(u.uid), { ...datos, actualizado_en: serverTimestamp() }, { merge: true });
  await confirmar(b);
  perfilCache = { ...(await perfilSensorial()), ...datos };
  try { localStorage.setItem('nc-baja', perfilCache.baja_estimulacion ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
  return perfilCache;
}

const registroPublico = d => { const x = d.data(); return { id: d.id, ...x, fecha: x.fecha && x.fecha.toDate ? x.fecha.toDate() : new Date(x.fecha || Date.now()) }; };

async function registros({ recargar = false } = {}) {
  const u = exigirSesion();
  if (!recargar && registrosCache && registrosCache._uid === u.uid) return registrosCache.lista;
  const snap = await getDocs(query(refRegistros(u.uid), orderBy('fecha', 'desc'), limit(MAX_REGISTROS_ANALISIS)));
  registrosCache = { _uid: u.uid, lista: snap.docs.map(registroPublico) };
  return registrosCache.lista;
}

const numONull = v => (v === '' || v === null || v === undefined ? null : Number(v));
/** Prepara un registro con la forma exacta que aceptan las reglas. */
function formaRegistro(r) {
  const x = {
    fecha: r.fecha instanceof Date ? r.fecha : new Date(r.fecha || Date.now()),
    lugar: r.lugar, detonantes: [...new Set(r.detonantes || [])].slice(0, 8),
    intensidad: Number(r.intensidad), intensidad_despues: numONull(r.intensidad_despues),
    estrategia: r.estrategia || null,
    actividad: String(r.actividad || '').trim().slice(0, 80), estrategia_texto: String(r.estrategia_texto || '').trim().slice(0, 200),
    notas: String(r.notas || '').trim().slice(0, 500),
    ruido: numONull(r.ruido), iluminacion: numONull(r.iluminacion),
    origen: r.origen === 'chat' ? 'chat' : 'manual',
  };
  const errores = validarRegistro(x);
  if (errores.length) throw errorNC('nc/validacion', errores.join(' '));
  return x;
}

async function guardarRegistro(r, id = null) {
  const u = exigirSesion();
  const x = formaRegistro(r);
  const ref = id ? refRegistro(u.uid, id) : doc(refRegistros(u.uid));
  const b = writeBatch(db);
  if (id) b.update(ref, { ...x, actualizado_en: serverTimestamp() });
  else b.set(ref, { ...x, creado_en: serverTimestamp(), actualizado_en: serverTimestamp() });
  await confirmar(b);
  if (registrosCache && registrosCache._uid === u.uid) {
    registrosCache.lista = [{ id: ref.id, ...x }, ...registrosCache.lista.filter(y => y.id !== ref.id)].sort((a, c) => c.fecha - a.fecha);
  }
  return ref.id;
}

async function borrarRegistro(id) {
  const u = exigirSesion();
  const b = writeBatch(db);
  b.delete(refRegistro(u.uid, id));
  await confirmar(b);
  if (registrosCache && registrosCache._uid === u.uid) registrosCache.lista = registrosCache.lista.filter(y => y.id !== id);
}

async function aprendizajeDe(temas) {
  const out = {};
  await Promise.all([...new Set(temas)].map(async t => { try { const s = await getDoc(refAprendizaje(t)); if (s.exists()) out[t] = s.data(); } catch (e) { /* neutral */ } }));
  return out;
}

/** Todo lo que necesita el dashboard: patrones, resumen, recomendaciones y un plan. */
async function patrones({ contexto = {} } = {}) {
  const [m, perfil, lista] = await Promise.all([cargarMotor(), perfilSensorial(), registros()]);
  const a = analizarRegistros(lista);
  const recsBase = recomendar(m.kb, { perfil, analisis: a, contexto, limite: 8 });
  const aprendizaje = await aprendizajeDe(recsBase.map(x => x.tema));
  return {
    analisis: a, resumen: resumirRegistros(a), perfil, registros: lista,
    recomendaciones: recomendar(m.kb, { perfil, analisis: a, contexto, aprendizaje, limite: 5 }),
    plan: generarPlan(m.kb, { perfil, analisis: a, contexto, aprendizaje }),
  };
}

/** Resumen de patrones escrito por la IA a partir de los números (no se envían notas ni texto libre). */
async function resumenIA() {
  const [perfil, lista] = await Promise.all([perfilSensorial(), registros()]);
  if (!iaPermitida()) return null;   // en modo normal el resumen es el calculado en el dispositivo
  const datos = await llamarApi('/v1/analizar', {
    narrativa: true, modo: 'mejorada',
    registros: lista.slice(0, 500).map(x => ({ fecha: x.fecha instanceof Date ? x.fecha.toISOString() : x.fecha, lugar: x.lugar, detonantes: x.detonantes,
      intensidad: x.intensidad, intensidad_despues: x.intensidad_despues ?? null, estrategia: x.estrategia || null })),
    perfil: perfil ? { sentidos: perfil.sentidos || {}, calman: perfil.calman || [], evitar: perfil.evitar || [] } : null,
  }, { tiempo: 25000 });
  return datos && datos.narrativa ? { narrativa: datos.narrativa } : null;
}
const oyentesModo = new Set();
const ia = {
  /** ¿Se puede usar la respuesta mejorada ahorita? (API configurada, con internet y modo mejorada) */
  disponible: () => apiDisponible() && iaPermitida(),
  configurada: () => apiConfigurada(),
  modo: () => leerModo(),
  fijarModo(m) {
    const modo = normalizarModo(m);
    try { localStorage.setItem('nc-modo', modo); } catch (e) { /* nada */ }
    oyentesModo.forEach(f => { try { f(modo); } catch (e) { /* nada */ } });
    return modo;
  },
  alCambiarModo(f) { oyentesModo.add(f); return () => oyentesModo.delete(f); },
  // compatibilidad con la opción anterior «IA en línea»
  permitida: () => iaPermitida(),
  permitir(si) { ia.fijarModo(si ? 'mejorada' : 'normal'); },
};

async function planPara(contexto) {
  const [m, perfil, lista] = await Promise.all([cargarMotor(), perfilSensorial(), registros()]);
  return generarPlan(m.kb, { perfil, analisis: analizarRegistros(lista), contexto });
}

// ── panel de aprendizaje (solo cuentas en admins/{uid}) ──
async function esAdmin() {
  const u = exigirSesion();
  try { return (await getDoc(doc(db, 'admins', u.uid))).exists(); } catch (e) { return false; }
}
async function exigirAdmin() { if (!(await esAdmin())) throw errorNC('nc/no-admin'); }
// ── comentarios de la beta (usabilidad y accesibilidad) ──
const AREAS_COMENTARIO = ['teclado', 'legibilidad', 'movil', 'preferencias', 'chat', 'espacio', 'calma', 'otro'];
/** Guarda un comentario de usabilidad SIN datos de la cuenta (lo arma js/comentarios.js). */
async function enviarComentario(c) {
  exigirSesion();
  const p = c.prefs || {};
  const datos = {
    area: AREAS_COMENTARIO.includes(c.area) ? c.area : 'otro',
    facilidad: Number.isInteger(c.facilidad) && c.facilidad >= 1 && c.facilidad <= 5 ? c.facilidad : null,
    texto: String(c.texto || '').trim().slice(0, 1000),
    pagina: ['chat', 'mi-espacio', 'calma', 'otra'].includes(c.pagina) ? c.pagina : 'otra',
    plataforma: ['web', 'android', 'ios'].includes(c.plataforma) ? c.plataforma : 'web',
    ancho: Number.isInteger(c.ancho) ? Math.max(0, Math.min(10000, c.ancho)) : 0,
    prefs: { tema: p.tema === 'oscuro' ? 'oscuro' : 'claro', letra: Number.isInteger(p.letra) ? Math.max(8, Math.min(40, p.letra)) : 16,
      baja: !!p.baja, movimiento: !!p.movimiento, modo: p.modo === 'mejorada' ? 'mejorada' : 'normal' },
    version: NeuroCalma.version,
    creado_en: serverTimestamp(),
  };
  if (datos.texto.length < 3) throw errorNC('nc/vacia', 'Escribe tu comentario.');
  const b = writeBatch(db);
  b.set(doc(collection(db, 'comentarios_beta')), datos);
  await confirmar(b);
}

const admin = {
  esAdmin,
  async comentarios(maximo = 500) {
    await exigirAdmin();
    const snap = await getDocs(query(collection(db, 'comentarios_beta'), orderBy('creado_en', 'desc'), limit(maximo)));
    return snap.docs.map(d => ({ id: d.id, ...d.data(), creado_en: aISO(d.data().creado_en) }));
  },
  async borrarComentarios(ids) {
    await exigirAdmin();
    for (let i = 0; i < ids.length; i += 400) {
      const b = writeBatch(db);
      ids.slice(i, i + 400).forEach(id => b.delete(doc(db, 'comentarios_beta', id)));
      await b.commit();
    }
  },
  async sugerencias(maximo = 300) {
    await exigirAdmin();
    const snap = await getDocs(query(collection(db, 'sugerencias'), orderBy('creado_en', 'desc'), limit(maximo)));
    return snap.docs.map(d => ({ id: d.id, texto: d.data().texto, creado_en: aISO(d.data().creado_en) }));
  },
  async borrarSugerencias(ids) {
    await exigirAdmin();
    for (let i = 0; i < ids.length; i += 400) {
      const b = writeBatch(db);
      ids.slice(i, i + 400).forEach(id => b.delete(doc(db, 'sugerencias', id)));
      await b.commit();
    }
  },
  async aprendizaje() {
    await exigirAdmin();
    const snap = await getDocs(collection(db, COL_APRENDIZAJE));
    return Object.fromEntries(snap.docs.map(d => [d.id, d.data()]));
  },
  async vocabulario() {
    await exigirAdmin();
    const snap = await getDoc(refVocabulario());
    return (snap.exists() && snap.data().p) || {};
  },
  async quitarPalabra(palabra) {
    await exigirAdmin();
    const b = writeBatch(db);
    b.update(refVocabulario(), { ['p.' + palabra]: deleteField(), actualizado_en: serverTimestamp() });
    await b.commit();
    if (vocabularioCache) delete vocabularioCache[palabra];
  },
};

/**
 * Edita un mensaje tuyo de una conversación anterior: lo reemplaza por el texto nuevo,
 * borra lo que venía después (porque respondía al texto viejo) y vuelve a pedir respuesta.
 * Devuelve lo mismo que preguntar().
 */
async function editarMensaje(convId, mensajeId, nuevoTexto) {
  const u = exigirSesion();
  nuevoTexto = String(nuevoTexto || '').trim().slice(0, 4000);
  if (!nuevoTexto) throw Object.assign(new Error('El mensaje está vacío.'), { code: 'nc/vacia' });
  const lista = await mensajes(convId);
  const i = lista.findIndex(m => m.id === mensajeId);
  if (i < 0) throw new Error('Ese mensaje ya no existe.');
  if (lista[i].rol !== 'usuario') throw new Error('Solo puedes editar tus propios mensajes.');
  const borrar = lista.slice(i);
  for (let k = 0; k < borrar.length; k += 400) {
    const batch = writeBatch(db);
    borrar.slice(k, k + 400).forEach(m => batch.delete(refMsg(u.uid, convId, m.id)));
    if (k + 400 >= borrar.length) batch.update(refConv(u.uid, convId), { total_mensajes: i, actualizado_en: serverTimestamp() });
    await batch.commit();
  }
  historiales.delete(convId);
  return preguntar(nuevoTexto, convId, {});
}

/** Borra un mensaje tuyo y todo lo que venía después en esa conversación. */
async function borrarDesde(convId, mensajeId) {
  const u = exigirSesion();
  const lista = await mensajes(convId);
  const i = lista.findIndex(m => m.id === mensajeId);
  if (i < 0) return { restantes: lista.length };
  if (i === 0) { await borrarConversacion(convId); return { restantes: 0, borrada: true }; }
  const borrar = lista.slice(i);
  for (let k = 0; k < borrar.length; k += 400) {
    const batch = writeBatch(db);
    borrar.slice(k, k + 400).forEach(m => batch.delete(refMsg(u.uid, convId, m.id)));
    if (k + 400 >= borrar.length) batch.update(refConv(u.uid, convId), { total_mensajes: i, actualizado_en: serverTimestamp() });
    await batch.commit();
  }
  historiales.delete(convId);
  return { restantes: i };
}

async function renombrar(convId, titulo) {
  const u = exigirSesion();
  const batch = writeBatch(db);
  batch.update(refConv(u.uid, convId), { titulo: tituloDesde(titulo) });
  await batch.commit();
}

async function borrarConversacion(convId) {
  const u = exigirSesion();
  const snap = await getDocs(refMsgs(u.uid, convId));
  const refs = snap.docs.map(d => d.ref);
  for (let i = 0; i < refs.length; i += 400) {
    const batch = writeBatch(db);
    refs.slice(i, i + 400).forEach(r => batch.delete(r));
    await batch.commit();
  }
  const batch = writeBatch(db);
  batch.delete(refConv(u.uid, convId));
  // La memoria olvida los temas que solo venían de esta conversación.
  const mem = memoriaCache && memoriaCache._uid === u.uid ? memoriaCache : null;
  if (mem) {
    const rutas = olvidarConversacion(mem, convId);
    if (rutas.length) {
      // set con merge (y no update) para que no falle si el documento de memoria ya no existe
      const cambios = {};
      for (const r of rutas) {
        const [a, b] = r.split('.');
        if (b) { cambios[a] = cambios[a] || {}; cambios[a][b] = deleteField(); } else cambios[a] = deleteField();
      }
      batch.set(refMemoria(u.uid), cambios, { merge: true });
    }
  }
  await batch.commit();
  historiales.delete(convId);
}

/** Borra la cuenta y TODOS sus datos. Con correo pide la contraseña; con Google/Apple vuelve a pedir esa cuenta. */
async function eliminarCuenta(password) {
  const user = auth.currentUser;
  if (!user) throw errorNC('nc/sin-sesion');
  await reautenticar(password);
  if (!necesitaVerificar(user)) {           // una cuenta sin confirmar aún no pudo guardar datos
    const uid = user.uid;
    usuarioActual = usuarioActual || { uid };
    const convs = await getDocs(refConvs(uid));
    for (const c of convs.docs) await borrarConversacion(c.id);
    const regs = await getDocs(refRegistros(uid));
    for (let i = 0; i < regs.docs.length; i += 400) {
      const b = writeBatch(db);
      regs.docs.slice(i, i + 400).forEach(d => b.delete(d.ref));
      await b.commit();
    }
    const batch = writeBatch(db);
    batch.delete(refMemoria(uid));
    batch.delete(refPerfil(uid));
    batch.delete(refUsuario(uid));
    await batch.commit();
  }
  if (esNativo()) { try { await pluginAuth().signOut(); } catch (e) { /* nada */ } }
  await deleteUser(user);
  usuarioActual = null;
}

const NeuroCalma = {
  configurado, plataforma, metodosDisponibles, onEstado, onSesion,
  registrar, entrar, entrarConGoogle, entrarConApple, reenviarVerificacion, comprobarVerificacion,
  recuperarPassword, salir, cambiarNombre, cambiarPassword, metodoDeAcceso, eliminarCuenta,
  escucharPerfil, escucharConversaciones, mensajes, escucharMensajes, preguntar, valorar, opinar, memoria, olvidarMemoria,
  renombrar, editarMensaje, borrarDesde, borrarConversacion, errorAmigable, esCancelacion, cargarMotor, admin,
  perfilSensorial, guardarPerfil, registros, guardarRegistro, borrarRegistro, patrones, planPara, resumenIA, ia, enviarComentario,
  version: '5.6',
  get usuario() { return usuarioActual; },
};

window.NeuroCalma = NeuroCalma;
console.info('NeuroCalma v5.6 — respuesta normal y mejorada');
window.dispatchEvent(new Event('neurocalma-listo'));
export default NeuroCalma;
