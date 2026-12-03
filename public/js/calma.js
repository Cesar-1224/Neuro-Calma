/*
 * NeuroCalma — Calma rápida (calma.html).
 * Flujo corto para un momento difícil: intensidad antes → técnica guiada → intensidad después → (opcional) guardar en el registro.
 *  - Funciona sin cuenta y sin internet; guardar requiere sesión (Firestore lo sube cuando regresa la señal).
 *  - Baja estimulación / movimiento reducido: sin círculo animado, solo texto. Vibración suave en cada fase (si se permite).
 *  - Los tiempos se calculan con el reloj (no con contadores), así no se desfasan si el celular se pone lento.
 */
import { DETONANTES, LUGARES_REGISTRO } from './analisis.js';
import { vibrar } from './nativo.js';

const $ = id => document.getElementById(id);
const PASOS = ['pasoAntes', 'pasoElegir', 'pasoGuia', 'pasoDespues', 'pasoFin'];
const estado = { antes: null, despues: null, tecnica: null, lugar: null, detonantes: new Set(), inicio: null, completa: false };
let NC = null, sesion = null, temporizador = null, bloqueoPantalla = null;

const listo = new Promise(r => {
  if (window.NeuroCalma) return r(window.NeuroCalma);
  window.addEventListener('neurocalma-listo', () => r(window.NeuroCalma), { once: true });
  setTimeout(() => r(window.NeuroCalma || null), 6000);   // sin Firebase: la técnica sigue funcionando
});

function ir(id) {
  PASOS.forEach(p => { $(p).hidden = p !== id; });
  const t = $(id).querySelector('h2');
  if (t) { t.setAttribute('tabindex', '-1'); t.focus({ preventScroll: true }); }
  window.scrollTo(0, 0);
}

// ── escalas y chips ─────────────────────────────────────
function escala(cont, desde, hasta, alElegir) {
  cont.replaceChildren(...Array.from({ length: hasta - desde + 1 }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = String(desde + i); b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      cont.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      alElegir(desde + i);
    });
    return b;
  }));
  if (hasta - desde + 1 === 11) cont.style.gridTemplateColumns = 'repeat(6,1fr)';
}
function chips(cont, opciones, { multiple, alCambiar }) {
  cont.replaceChildren(...opciones.map(([id, nombre]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = nombre; b.dataset.valor = id; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => {
      const activo = b.getAttribute('aria-pressed') !== 'true';
      if (!multiple) cont.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', String(activo));
      alCambiar(id, activo);
    });
    return b;
  }));
}

// ── técnicas ────────────────────────────────────────────
// Cada técnica es una lista de fases { texto, instruccion, seg, clase } o de pasos manuales { texto, instruccion, manual: true }.
const respiracion = ciclos => Array.from({ length: ciclos }, (_, i) => [
  { texto: 'Inhala', instruccion: i === 0 ? 'Por la nariz, despacio. Deja que el aire llene tu panza.' : '', seg: 4, clase: 'inhala' },
  { texto: 'Exhala', instruccion: i === 0 ? 'Suelta el aire lento, como si soplaras una vela sin apagarla.' : '', seg: 6, clase: 'exhala' },
]).flat();

const TECNICAS = {
  respiracion: { estrategia: 'respiracion', nombre: 'respiración lenta (1 min)', fases: () => respiracion(6) },
  respiracion3: { estrategia: 'respiracion', nombre: 'respiración lenta (3 min)', fases: () => respiracion(18) },
  aterrizar: { estrategia: 'presente', nombre: 'aterrizar en el presente (5-4-3-2-1)', fases: () => [
    { texto: '5', instruccion: 'Nombra 5 cosas que puedes ver. Pueden ser muy simples: una pared, tu mano, una luz.', manual: true },
    { texto: '4', instruccion: 'Toca 4 cosas y fíjate cómo se sienten: tu ropa, la mesa, el piso bajo tus pies.', manual: true },
    { texto: '3', instruccion: 'Escucha 3 sonidos. Si hay mucho ruido, elige el más suave.', manual: true },
    { texto: '2', instruccion: 'Encuentra 2 olores. Si no hay, piensa en dos que te gusten.', manual: true },
    { texto: '1', instruccion: 'Haz 1 respiración lenta y nota el sabor en tu boca.', manual: true },
  ] },
  presion: { estrategia: 'presion', nombre: 'presión y soltar', fases: () => Array.from({ length: 3 }, (_, i) => [
    { texto: 'Empuja', instruccion: i === 0 ? 'Junta las palmas frente a tu pecho y empújalas con fuerza (o abrázate fuerte).' : 'Otra vez: empuja.', seg: 5, clase: 'inhala' },
    { texto: 'Suelta', instruccion: 'Afloja los brazos y los hombros. Nota la diferencia.', seg: 10, clase: 'exhala' },
  ]).flat() },
};

function sinMovimiento() {
  return document.documentElement.dataset.baja === '1' || matchMedia('(prefers-reduced-motion: reduce)').matches;
}

async function mantenerPantalla(si) {
  try {
    if (si && 'wakeLock' in navigator && !bloqueoPantalla) bloqueoPantalla = await navigator.wakeLock.request('screen');
    if (!si && bloqueoPantalla) { await bloqueoPantalla.release(); bloqueoPantalla = null; }
  } catch (e) { bloqueoPantalla = null; }
}

function pararGuia() {
  clearInterval(temporizador); temporizador = null;
  $('circulo').className = 'circulo';
  mantenerPantalla(false);
}

function empezar(clave) {
  const t = TECNICAS[clave];
  if (!t) return;
  estado.tecnica = clave; estado.completa = false; estado.inicio = estado.inicio || new Date();
  const fases = t.fases();
  let i = -1, finFase = 0;
  ir('pasoGuia');
  $('terminar').textContent = 'Terminar';
  mantenerPantalla(true);

  const mostrarFase = () => {
    const f = fases[i];
    $('fase').textContent = f.texto;
    if (f.instruccion) $('instruccion').textContent = f.instruccion;
    else if (i < 2) $('instruccion').textContent = '';
    $('circulo').className = 'circulo' + (f.clase && !sinMovimiento() ? ' ' + f.clase : '');
    $('siguiente').hidden = !f.manual;
    $('cuenta').textContent = f.manual ? `${i + 1} de ${fases.length}` : '';
    vibrar(f.clase === 'exhala' ? 'ligera' : 'media');
    if (f.manual) $('siguiente').focus({ preventScroll: true });
  };
  const avanzar = () => {
    i += 1;
    if (i >= fases.length) { terminar(true); return; }
    finFase = Date.now() + (fases[i].seg || 0) * 1000;
    mostrarFase();
  };
  const tic = () => {
    const f = fases[i];
    if (!f || f.manual) return;
    const resta = Math.ceil((finFase - Date.now()) / 1000);
    if (resta <= 0) { avanzar(); return; }
    const total = fases.filter(x => !x.manual).length / 2;
    const ciclo = Math.floor(i / 2) + 1;
    $('cuenta').textContent = `${resta} · ${ciclo} de ${total}`;
  };
  $('siguiente').onclick = avanzar;
  clearInterval(temporizador);
  temporizador = setInterval(tic, 200);
  avanzar();
}

function terminar(completa) {
  pararGuia();
  estado.completa = completa;
  if (completa) vibrar('exito');
  pintarDespues();
  ir('pasoDespues');
}

// ── después y guardar ───────────────────────────────────
function pintarDespues() {
  // Si saltó la intensidad de antes, se puede poner aquí (hace falta para guardar)
  let filaAntes = $('filaAntesTarde');
  if (estado.antes === null && !filaAntes) {
    filaAntes = document.createElement('div');
    filaAntes.id = 'filaAntesTarde';
    const p = Object.assign(document.createElement('p'), { className: 'ayuda', textContent: '¿Y qué tan fuerte era antes de empezar? (para tu registro)' });
    const e = Object.assign(document.createElement('div'), { className: 'escala', id: 'escalaAntesTarde' });
    e.setAttribute('role', 'group'); e.setAttribute('aria-label', 'Intensidad antes, de 1 a 10');
    escala(e, 1, 10, v => { estado.antes = v; actualizarGuardar(); });
    filaAntes.append(p, e);
    $('detalles').before(filaAntes);
  }
  actualizarGuardar();
}

function actualizarGuardar() {
  const b = $('guardar');
  $('avisoSesion').hidden = !!sesion;
  b.disabled = !sesion || estado.antes === null;
  b.title = !sesion ? 'Inicia sesión para guardar' : estado.antes === null ? 'Elige qué tan fuerte era antes' : '';
}

function textoResultado() {
  const t = TECNICAS[estado.tecnica];
  const a = estado.antes, d = estado.despues;
  let r = `Usaste ${t ? t.nombre : 'una técnica'}.`;
  if (a !== null && d !== null) {
    if (d < a) r += ` Bajaste de ${a} a ${d}. Eso cuenta, aunque no haya llegado a cero.`;
    else if (d === a) r += ` Quedaste igual (${a}). A veces el cuerpo tarda; puedes intentar otra técnica o buscar un lugar más tranquilo.`;
    else r += ` Subió de ${a} a ${d}. No es tu culpa: esta técnica quizá no es la de hoy. Prueba otra o pide apoyo a alguien de confianza.`;
  }
  if (d !== null && d >= 8) r += ' Si sientes que no puedes con esto, llama a la Línea de la Vida (800 911 2000).';
  return r;
}

async function guardar() {
  const b = $('guardar');
  if (!NC || !sesion || estado.antes === null) return;
  b.disabled = true; b.textContent = 'Guardando…';
  try {
    const t = TECNICAS[estado.tecnica];
    await NC.guardarRegistro({
      fecha: estado.inicio || new Date(),
      lugar: estado.lugar || 'otro',
      detonantes: [...estado.detonantes],
      intensidad: estado.antes,
      intensidad_despues: estado.despues,
      estrategia: t ? t.estrategia : null,
      estrategia_texto: t ? t.nombre.charAt(0).toUpperCase() + t.nombre.slice(1) : '',
      actividad: 'Calma rápida',
      notas: estado.completa ? '' : 'Terminé antes de acabar la técnica.',
      origen: 'manual',
    });
    vibrar('ligera');
    $('resultado').textContent = textoResultado() + ' Quedó guardado en tu registro.';
    ir('pasoFin');
  } catch (e) {
    console.error(e);
    b.textContent = 'Guardar en mi registro'; b.disabled = false;
    $('avisoSesion').hidden = false;
    $('avisoSesion').textContent = (NC.errorAmigable && NC.errorAmigable(e)) || 'No se pudo guardar. Intenta de nuevo en un momento.';
  }
  b.textContent = 'Guardar en mi registro';
}

function reiniciar({ nuevoEpisodio = false } = {}) {
  // Tras guardar, otra técnica es un registro nuevo: empieza desde como quedó
  if (nuevoEpisodio) { estado.antes = estado.despues >= 1 ? estado.despues : null; estado.inicio = new Date(); }
  estado.despues = null; estado.tecnica = null; estado.completa = false;
  const tarde = $('filaAntesTarde'); if (tarde) tarde.remove();
  $('escalaDespues').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', 'false'));
  ir('pasoElegir');
}

// ── arranque ───────────────────────────────────────────
escala($('escalaAntes'), 1, 10, v => { estado.antes = v; estado.inicio = new Date(); vibrar('ligera'); ir('pasoElegir'); });
escala($('escalaDespues'), 0, 10, v => { estado.despues = v; actualizarGuardar(); });
chips($('lugares'), LUGARES_REGISTRO, { multiple: false, alCambiar: (id, activo) => { estado.lugar = activo ? id : null; } });
chips($('detonantes'), DETONANTES.map(([id, n]) => [id, n]), { multiple: true, alCambiar: (id, activo) => { if (activo) estado.detonantes.add(id); else estado.detonantes.delete(id); } });

$('saltarAntes').addEventListener('click', () => { estado.inicio = new Date(); ir('pasoElegir'); });
document.querySelectorAll('[data-tecnica]').forEach(b => b.addEventListener('click', () => empezar(b.dataset.tecnica)));
$('terminar').addEventListener('click', () => terminar(false));
$('guardar').addEventListener('click', guardar);
$('otraVez').addEventListener('click', () => reiniciar());
$('denuevo').addEventListener('click', () => reiniciar({ nuevoEpisodio: true }));
$('salir').addEventListener('click', () => pararGuia());
document.addEventListener('visibilitychange', () => { if (!document.hidden && temporizador) mantenerPantalla(true); });

// ?tecnica=respiracion → empieza directo (atajos y enlaces desde el chat)
const pedida = new URLSearchParams(location.search).get('tecnica');
if (pedida && TECNICAS[pedida]) empezar(pedida);

actualizarGuardar();
listo.then(nc => {
  NC = nc;
  if (!nc || !nc.onSesion) return;
  nc.onSesion(u => { sesion = u; actualizarGuardar(); });
});

// Para pruebas
window.__calma = { estado, TECNICAS };
