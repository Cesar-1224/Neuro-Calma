/*
 * NeuroCalma — lógica de la pantalla de acceso.
 * Entrar, crear cuenta, Google, Apple (iPhone), recuperar contraseña y confirmar correo.
 * Valida en el navegador antes de hablar con Firebase y traduce cada error a algo accionable.
 */
import {
  validarNombre, validarEmail, validarPasswordNueva, validarPasswordActual, validarConfirmacion, reglasPassword,
} from './validacion.js';

const $ = id => document.getElementById(id);
const listo = new Promise(r => {
  if (window.NeuroCalma) r(window.NeuroCalma);
  else window.addEventListener('neurocalma-listo', () => r(window.NeuroCalma), { once: true });
});

let NC = null;
let modo = 'entrar';          // 'entrar' | 'crear'
let intentado = false;        // tras el primer envío, validar mientras se escribe
let ocupado = false;
let esperaReenvio = null;
const VISTAS = ['vistaAcceso', 'vistaRecuperar', 'vistaEnviado', 'vistaVerificar', 'vistaCargando'];

// ── utilidades de interfaz ───────────────────────────────
function mostrarVista(id, enfocar = true) {
  VISTAS.forEach(v => { $(v).hidden = v !== id; });
  ocultarAviso();
  if (enfocar) { const h = $(id).querySelector('h1, h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
}
function avatar(expresion) { $('ncAvatar').src = 'expr/' + expresion + '.png'; }
function aviso(texto, tipo = 'error') {
  const a = $('ncAviso');
  a.textContent = texto;
  a.classList.toggle('nc-aviso-ok', tipo !== 'error');
  a.setAttribute('role', tipo === 'error' ? 'alert' : 'status');
  a.hidden = !texto;
  if (tipo === 'error' && texto) avatar('empathy');
}
function ocultarAviso() { $('ncAviso').hidden = true; }
function marcarError(inputId, errId, mensaje) {
  $(errId).textContent = mensaje || '';
  if (mensaje) $(inputId).setAttribute('aria-invalid', 'true'); else $(inputId).removeAttribute('aria-invalid');
}
function ocupar(boton, si) {
  ocupado = si;
  boton.classList.toggle('nc-ocupado', si);
  boton.setAttribute('aria-busy', String(si));
  document.querySelectorAll('.nc-login button, .nc-login input').forEach(el => {
    if (el.id === 'btnReenviar' && esperaReenvio) return;
    el.disabled = si;
  });
}

// ── modo entrar / crear ──────────────────────────────────
const TEXTOS = {
  entrar: { titulo: 'Qué bueno verte', sub: 'Entra para seguir donde te quedaste.', boton: 'Entrar' },
  crear: { titulo: 'Crea tu cuenta', sub: 'Tus conversaciones quedan guardadas y las ves en todos tus dispositivos.', boton: 'Crear cuenta' },
};
function setModo(nuevo, enfocar = false) {
  modo = nuevo;
  intentado = false;
  const crear = modo === 'crear';
  $('tabEntrar').setAttribute('aria-selected', String(!crear));
  $('tabCrear').setAttribute('aria-selected', String(crear));
  $('tabEntrar').tabIndex = crear ? -1 : 0;
  $('tabCrear').tabIndex = crear ? 0 : -1;
  $('campoNombre').hidden = !crear;
  $('campoConfirmar').hidden = !crear;
  $('campoAcepto').hidden = !crear;
  $('reglasPassword').hidden = !crear;
  $('olvidePassword').hidden = crear;
  $('inputPassword').setAttribute('autocomplete', crear ? 'new-password' : 'current-password');
  $('ncTitulo').textContent = TEXTOS[modo].titulo;
  $('ncSubtitulo').textContent = TEXTOS[modo].sub;
  $('btnEnviar').querySelector('span').textContent = TEXTOS[modo].boton;
  [['inputNombre', 'errNombre'], ['inputEmail', 'errEmail'], ['inputPassword', 'errPassword'],
   ['inputConfirmar', 'errConfirmar'], ['inputAcepto', 'errAcepto']].forEach(([i, e]) => marcarError(i, e, ''));
  $('sugEmail').hidden = true;
  ocultarAviso();
  avatar('calm_intro');
  pintarReglas();
  if (enfocar) (crear ? $('inputNombre') : $('inputEmail')).focus();
}

// ── validadores por campo ────────────────────────────────
function vNombre() {
  if (modo !== 'crear') return true;
  const r = validarNombre($('inputNombre').value);
  marcarError('inputNombre', 'errNombre', r.ok ? '' : r.error);
  return r.ok;
}
function vEmail() {
  const r = validarEmail($('inputEmail').value);
  marcarError('inputEmail', 'errEmail', r.ok ? '' : r.error);
  const sug = $('sugEmail');
  if (r.ok && r.sugerencia) { sug.textContent = `¿Quisiste decir ${r.sugerencia}?`; sug.dataset.valor = r.sugerencia; sug.hidden = false; }
  else sug.hidden = true;
  return r.ok;
}
function vPassword() {
  const p = $('inputPassword').value;
  const r = modo === 'crear' ? validarPasswordNueva(p, $('inputEmail').value) : validarPasswordActual(p);
  marcarError('inputPassword', 'errPassword', r.ok ? '' : r.error);
  return r.ok;
}
function vConfirmar() {
  if (modo !== 'crear') return true;
  const r = validarConfirmacion($('inputPassword').value, $('inputConfirmar').value);
  marcarError('inputConfirmar', 'errConfirmar', r.ok ? '' : r.error);
  return r.ok;
}
function vAcepto() {
  if (modo !== 'crear') return true;
  const ok = $('inputAcepto').checked;
  marcarError('inputAcepto', 'errAcepto', ok ? '' : 'Para crear tu cuenta confirma que tienes 18 años o más y aceptas el aviso de privacidad.');
  return ok;
}
function pintarReglas() {
  const ul = $('reglasPassword');
  ul.replaceChildren(...reglasPassword($('inputPassword').value, $('inputEmail').value).map(r => {
    const li = document.createElement('li');
    li.dataset.ok = String(r.ok);
    li.textContent = r.texto;
    li.setAttribute('aria-label', `${r.texto}: ${r.ok ? 'cumplido' : 'pendiente'}`);
    return li;
  }));
}

const CAMPOS = [
  ['inputNombre', vNombre], ['inputEmail', vEmail], ['inputPassword', vPassword],
  ['inputConfirmar', vConfirmar], ['inputAcepto', vAcepto],
];
CAMPOS.forEach(([id, validar]) => {
  const el = $(id);
  el.addEventListener('blur', () => { if (intentado || (el.value && el.type !== 'checkbox')) validar(); });
  el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => {
    if (intentado || el.getAttribute('aria-invalid') === 'true') validar();
    if (id === 'inputPassword' || id === 'inputEmail') pintarReglas();
    if (id === 'inputPassword' && modo === 'crear' && $('inputConfirmar').value) vConfirmar();
  });
});

$('sugEmail').addEventListener('click', () => {
  $('inputEmail').value = $('sugEmail').dataset.valor;
  $('sugEmail').hidden = true;
  vEmail();
  $('inputPassword').focus();
});

// Mostrar / ocultar contraseña
document.querySelectorAll('.nc-ver').forEach(btn => btn.addEventListener('click', () => {
  const input = $(btn.dataset.para);
  const ver = input.type === 'password';
  input.type = ver ? 'text' : 'password';
  btn.textContent = ver ? 'Ocultar' : 'Mostrar';
  btn.setAttribute('aria-pressed', String(ver));
  btn.setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Mostrar contraseña');
  input.focus();
}));

// Aviso de Bloq Mayús
['inputPassword', 'inputConfirmar'].forEach(id => ['keydown', 'keyup'].forEach(ev => $(id).addEventListener(ev, e => {
  if (typeof e.getModifierState === 'function') $('capsAviso').hidden = !e.getModifierState('CapsLock');
})));

// Pestañas (también con flechas del teclado)
$('tabEntrar').addEventListener('click', () => setModo('entrar', true));
$('tabCrear').addEventListener('click', () => setModo('crear', true));
document.querySelector('.nc-pestanas').addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    const siguiente = modo === 'entrar' ? 'crear' : 'entrar';
    setModo(siguiente);
    (siguiente === 'crear' ? $('tabCrear') : $('tabEntrar')).focus();
  }
});

// ── envío del formulario ─────────────────────────────────
$('formAcceso').addEventListener('submit', async e => {
  e.preventDefault();
  if (ocupado) return;
  intentado = true;
  ocultarAviso();
  const resultados = CAMPOS.map(([id, validar]) => [id, validar()]);
  const primero = resultados.find(([id, ok]) => !ok && !$(id).closest('[hidden]'));
  if (primero) { $(primero[0]).focus(); return; }
  if (!NC) { aviso('Todavía estamos conectando. Intenta de nuevo en un momento.'); return; }

  const email = validarEmail($('inputEmail').value).valor;
  ocupar($('btnEnviar'), true);
  try {
    if (modo === 'crear') {
      await NC.registrar($('inputNombre').value, email, $('inputPassword').value);
    } else {
      await NC.entrar(email, $('inputPassword').value);
    }
    try { localStorage.setItem('neurocalma-email', email); } catch { /* sin almacenamiento */ }
  } catch (err) {
    manejarErrorAcceso(err);
  } finally {
    ocupar($('btnEnviar'), false);
  }
});

function manejarErrorAcceso(err) {
  const code = err && err.code;
  const msg = NC ? NC.errorAmigable(err) : String(err && err.message);
  if (code === 'auth/email-already-in-use') {
    marcarError('inputEmail', 'errEmail', 'Ya hay una cuenta con este correo.');
    aviso('Ese correo ya tiene cuenta. Cambia a «Entrar» o recupera tu contraseña.');
    $('inputEmail').focus();
  } else if (code === 'auth/weak-password' || code === 'auth/password-does-not-meet-requirements') {
    marcarError('inputPassword', 'errPassword', msg);
    $('inputPassword').focus();
  } else if (code === 'auth/invalid-email') {
    marcarError('inputEmail', 'errEmail', msg);
    $('inputEmail').focus();
  } else if (['auth/invalid-credential', 'auth/invalid-login-credentials', 'auth/wrong-password', 'auth/user-not-found'].includes(code)) {
    aviso('El correo o la contraseña no coinciden. Revísalos o usa «¿Olvidaste tu contraseña?».');
    $('inputPassword').select();
  } else if (code === 'nc/validacion') {
    aviso(msg);
  } else {
    aviso(msg);
  }
}

// ── Google y Apple ───────────────────────────────────────
async function accesoSocial(boton, accion) {
  if (ocupado || !NC) return;
  ocultarAviso();
  ocupar(boton, true);
  try { await accion(); }
  catch (err) { if (!NC.esCancelacion(err)) aviso(NC.errorAmigable(err)); }
  finally { ocupar(boton, false); }
}
$('btnGoogle').addEventListener('click', () => accesoSocial($('btnGoogle'), () => NC.entrarConGoogle()));
$('btnApple').addEventListener('click', () => accesoSocial($('btnApple'), () => NC.entrarConApple()));

// ── recuperar contraseña ─────────────────────────────────
$('olvidePassword').addEventListener('click', () => {
  $('inputEmailRec').value = $('inputEmail').value.trim();
  marcarError('inputEmailRec', 'errEmailRec', '');
  mostrarVista('vistaRecuperar');
});
$('formRecuperar').addEventListener('submit', async e => {
  e.preventDefault();
  if (ocupado || !NC) return;
  const r = validarEmail($('inputEmailRec').value);
  marcarError('inputEmailRec', 'errEmailRec', r.ok ? '' : r.error);
  if (!r.ok) { $('inputEmailRec').focus(); return; }
  ocupar($('btnRecuperar'), true);
  try {
    await NC.recuperarPassword(r.valor);
    mostrarEnviado(r.valor);
  } catch (err) {
    if (err.code === 'auth/user-not-found') mostrarEnviado(r.valor);   // no revelamos si la cuenta existe
    else aviso(NC.errorAmigable(err));
  } finally {
    ocupar($('btnRecuperar'), false);
  }
});
function mostrarEnviado(email) {
  $('emailEnviado').textContent = email;
  $('inputEmail').value = email;
  mostrarVista('vistaEnviado');
  avatar('positive');
}
document.querySelectorAll('[data-volver]').forEach(b => b.addEventListener('click', () => {
  mostrarVista('vistaAcceso');
  setModo('entrar');
  $('inputPassword').focus();
}));

// ── confirmar correo ─────────────────────────────────────
$('btnYaConfirme').addEventListener('click', async () => {
  if (ocupado) return;
  ocupar($('btnYaConfirme'), true);
  try {
    const ok = await NC.comprobarVerificacion();
    if (!ok) aviso('Aún no vemos la confirmación. Abre el enlace del correo y vuelve a intentarlo.');
  } catch (err) { aviso(NC.errorAmigable(err)); }
  finally { ocupar($('btnYaConfirme'), false); }
});
$('btnReenviar').addEventListener('click', async () => {
  if (ocupado || esperaReenvio) return;
  ocupar($('btnReenviar'), true);
  try {
    await NC.reenviarVerificacion();
    aviso('Listo, te enviamos otro correo. Revisa también la carpeta de spam.', 'ok');
    iniciarEspera(60);
  } catch (err) { aviso(NC.errorAmigable(err)); }
  finally { ocupar($('btnReenviar'), false); if (esperaReenvio) $('btnReenviar').disabled = true; }
});
function iniciarEspera(segundos) {
  const btn = $('btnReenviar');
  const texto = btn.querySelector('span');
  let restante = segundos;
  btn.disabled = true;
  texto.textContent = `Reenviar en ${restante} s`;
  esperaReenvio = setInterval(() => {
    restante -= 1;
    if (restante <= 0) { clearInterval(esperaReenvio); esperaReenvio = null; btn.disabled = false; texto.textContent = 'Reenviar correo'; }
    else texto.textContent = `Reenviar en ${restante} s`;
  }, 1000);
}
$('btnOtraCuenta').addEventListener('click', async () => { try { await NC.salir(); } catch { /* nada */ } });

// ── estado de la sesión ──────────────────────────────────
mostrarVista('vistaCargando', false);
setModo('entrar');
try { $('inputEmail').value = localStorage.getItem('neurocalma-email') || ''; } catch { /* nada */ }

listo.then(nc => {
  NC = nc;
  if (NC.metodosDisponibles().apple) $('btnApple').hidden = false;
  if (!NC.configurado) {
    mostrarVista('vistaAcceso', false);
    aviso('Falta configurar Firebase en js/firebase-config.js.');
    return;
  }
  NC.onEstado(estado => {
    if (estado.tipo === 'dentro') {
      avatar('positive');
      ocultarAviso();
      if (esperaReenvio) { clearInterval(esperaReenvio); esperaReenvio = null; }
      window.entrarApp && window.entrarApp(estado.usuario);
      return;
    }
    window.salirApp && window.salirApp();
    if (estado.tipo === 'verificar') {
      $('emailVerificar').textContent = estado.email || 'tu correo';
      mostrarVista('vistaVerificar');
      avatar('serene_future');
    } else if (estado.tipo === 'error') {
      mostrarVista('vistaAcceso');
      aviso('No pudimos cargar tu perfil. ' + NC.errorAmigable(estado.error));
    } else {
      // Sesión cerrada: volver limpio a «Entrar» (sin contraseñas ni avisos anteriores).
      $('inputPassword').value = '';
      $('inputConfirmar').value = '';
      $('inputAcepto').checked = false;
      mostrarVista('vistaAcceso', false);
      setModo('entrar');
    }
  });
});
