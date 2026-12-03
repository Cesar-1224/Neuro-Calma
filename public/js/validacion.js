/*
 * NeuroCalma — validación de formularios de acceso.
 * Funciones puras (sin DOM): las usa la pantalla de inicio de sesión y las pruebas.
 * Cada validador devuelve { ok, valor, error? } con mensajes listos para mostrar.
 */

export const LIMITES = { nombreMin: 2, nombreMax: 80, emailMax: 254, passMin: 8, passMax: 128 };

// Correo práctico: algo@dominio.tld, sin espacios, TLD de 2+ letras.
const RE_EMAIL = /^[^\s@]{1,64}@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i;

// Errores de dedo frecuentes en dominios → sugerencia «¿Quisiste decir…?»
const DOMINIOS = ['gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'yahoo.com.mx', 'live.com', 'icloud.com',
  'hotmail.es', 'outlook.es', 'prodigy.net.mx', 'protonmail.com'];
const TYPOS = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com',
  'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gnail.com': 'gmail.com',
  'hotmal.com': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmail.co': 'hotmail.com', 'hotmail.con': 'hotmail.com',
  'homail.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.co': 'outlook.com', 'outllok.com': 'outlook.com',
  'yaho.com': 'yahoo.com', 'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'icloud.co': 'icloud.com',
  'iclod.com': 'icloud.com', 'yahoo.com.m': 'yahoo.com.mx',
};

function distancia(a, b) { // Levenshtein (cadenas cortas)
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

/** Sugiere el correo corregido si el dominio parece un error de dedo; null si no. */
export function sugerirCorreo(email) {
  const valor = String(email || '').trim().toLowerCase();
  const at = valor.lastIndexOf('@');
  if (at < 1) return null;
  const local = valor.slice(0, at), dominio = valor.slice(at + 1);
  if (!dominio || DOMINIOS.includes(dominio)) return null;
  if (TYPOS[dominio]) return `${local}@${TYPOS[dominio]}`;
  let mejor = null, min = 3;
  for (const d of DOMINIOS) {
    const dist = distancia(dominio, d);
    if (dist > 0 && dist < min && Math.abs(d.length - dominio.length) <= 2) { mejor = d; min = dist; }
  }
  return mejor && min <= 2 ? `${local}@${mejor}` : null;
}

export function validarNombre(nombre) {
  const valor = String(nombre || '').replace(/\s+/g, ' ').trim();
  if (!valor) return { ok: false, valor, error: 'Escribe tu nombre.' };
  if ([...valor].length < LIMITES.nombreMin) return { ok: false, valor, error: 'Tu nombre necesita al menos 2 letras.' };
  if ([...valor].length > LIMITES.nombreMax) return { ok: false, valor, error: 'Usa máximo 80 caracteres.' };
  if (!/\p{L}/u.test(valor)) return { ok: false, valor, error: 'Tu nombre debe incluir letras.' };
  if (/[<>{}\\]/.test(valor)) return { ok: false, valor, error: 'Quita los símbolos < > { } \\ de tu nombre.' };
  return { ok: true, valor };
}

export function validarEmail(email) {
  const valor = String(email || '').trim().toLowerCase();
  if (!valor) return { ok: false, valor, error: 'Escribe tu correo.' };
  if (valor.length > LIMITES.emailMax) return { ok: false, valor, error: 'El correo es demasiado largo.' };
  if (/\s/.test(valor)) return { ok: false, valor, error: 'El correo no puede tener espacios.' };
  if (!valor.includes('@')) return { ok: false, valor, error: 'Falta la @ en tu correo.' };
  if (!RE_EMAIL.test(valor) || valor.includes('..')) return { ok: false, valor, error: 'Revisa tu correo; debe verse como nombre@dominio.com' };
  return { ok: true, valor, sugerencia: sugerirCorreo(valor) };
}

/** Reglas de contraseña nueva, para mostrarlas como lista que se va palomeando. */
export function reglasPassword(password, email = '') {
  const p = String(password || '');
  const local = String(email || '').split('@')[0].toLowerCase();
  return [
    { id: 'largo', texto: 'Al menos 8 caracteres', ok: p.length >= LIMITES.passMin && p.length <= LIMITES.passMax },
    { id: 'letra', texto: 'Una letra', ok: /\p{L}/u.test(p) },
    { id: 'numero', texto: 'Un número', ok: /\d/.test(p) },
    { id: 'distinta', texto: 'Distinta a tu correo', ok: p.length > 0 && !(local.length >= 3 && p.toLowerCase().includes(local)) },
  ];
}

export function validarPasswordNueva(password, email = '') {
  const p = String(password || '');
  if (!p) return { ok: false, valor: p, error: 'Crea una contraseña.' };
  if (p.length > LIMITES.passMax) return { ok: false, valor: p, error: 'Usa máximo 128 caracteres.' };
  if (/^\s|\s$/.test(p)) return { ok: false, valor: p, error: 'Quita los espacios al inicio o al final.' };
  const falta = reglasPassword(p, email).filter(r => !r.ok);
  if (falta.length) return { ok: false, valor: p, error: 'Tu contraseña necesita: ' + falta.map(r => r.texto.toLowerCase()).join(', ') + '.' };
  return { ok: true, valor: p };
}

export function validarPasswordActual(password) {
  const p = String(password || '');
  if (!p) return { ok: false, valor: p, error: 'Escribe tu contraseña.' };
  if (p.length > LIMITES.passMax) return { ok: false, valor: p, error: 'La contraseña es demasiado larga.' };
  return { ok: true, valor: p };
}

export function validarConfirmacion(password, confirmacion) {
  if (!confirmacion) return { ok: false, valor: confirmacion, error: 'Repite tu contraseña.' };
  if (password !== confirmacion) return { ok: false, valor: confirmacion, error: 'Las contraseñas no coinciden.' };
  return { ok: true, valor: confirmacion };
}
