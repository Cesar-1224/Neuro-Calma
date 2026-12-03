/*
 * NeuroCalma — «Comentarios de la beta» (v5.6): registra comentarios de usabilidad y accesibilidad.
 *
 * Uso:  import { montarComentarios } from './js/comentarios.js';
 *       montarComentarios(contenedorDelBoton, { pagina: 'chat' });
 *
 * Se guarda en Firestore (comentarios_beta) SIN nombre, correo ni identificador de cuenta, con el contexto que ayuda a
 * reproducir el problema: pantalla, tipo de dispositivo, ancho y preferencias visuales activas. Solo el panel (admins) lo lee.
 */
export const AREAS = [
  ['teclado', 'Usarlo con teclado'], ['legibilidad', 'Leer los textos (tamaño, contraste, claridad)'], ['movil', 'Usarlo en el celular'],
  ['preferencias', 'Preferencias visuales (tema, tamaño, baja estimulación)'], ['chat', 'El chat y sus respuestas'],
  ['espacio', 'Mi espacio (registro, patrones, estrategias)'], ['calma', 'Calma rápida'], ['otro', 'Otro'],
];
export const FACILIDAD = [[1, 'Muy difícil'], [2, 'Difícil'], [3, 'Regular'], [4, 'Fácil'], [5, 'Muy fácil']];
export const PAGINAS = ['chat', 'mi-espacio', 'calma', 'otra'];
const MAX = 1000;

/** Contexto que acompaña al comentario (nada personal). */
export function contextoActual(pagina = 'otra') {
  const raiz = document.documentElement;
  const cap = window.Capacitor;
  const plataforma = cap && typeof cap.getPlatform === 'function' && cap.isNativePlatform && cap.isNativePlatform() ? cap.getPlatform() : 'web';
  let modo = 'normal';
  try { modo = localStorage.getItem('nc-modo') === 'mejorada' ? 'mejorada' : 'normal'; } catch (e) { /* nada */ }
  const letra = Math.round(parseFloat(getComputedStyle(raiz).fontSize) || 16);
  return {
    pagina: PAGINAS.includes(pagina) ? pagina : 'otra',
    plataforma: ['web', 'android', 'ios'].includes(plataforma) ? plataforma : 'web',
    ancho: Math.max(0, Math.min(10000, Math.round(window.innerWidth || 0))),
    prefs: {
      tema: raiz.dataset.theme === 'dark' ? 'oscuro' : 'claro',
      letra: Math.max(8, Math.min(40, letra)),
      baja: raiz.dataset.baja === '1',
      movimiento: !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches),
      modo,
    },
  };
}

/** Valida lo que escribió la persona. Devuelve el comentario listo o lanza un error con mensaje amable. */
export function armarComentario({ area, facilidad, texto }, contexto) {
  const t = String(texto || '').replace(/\s+/g, ' ').trim()
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[correo]').replace(/\+?\d[\d\s().-]{6,}\d/g, '[número]');
  if (t.length < 3) throw new Error('Escribe tu comentario (al menos unas palabras).');
  const f = Number(facilidad);
  return {
    area: AREAS.some(([id]) => id === area) ? area : 'otro',
    facilidad: Number.isInteger(f) && f >= 1 && f <= 5 ? f : null,
    texto: t.slice(0, MAX),
    ...contexto,
  };
}

const CSS = `
.nc-com-btn{font:inherit}
dialog.nc-com{border:none;border-radius:14px;padding:0;max-width:min(520px,calc(100vw - 24px));width:100%;color:var(--text,#14213d);background:var(--card,#fff);box-shadow:0 10px 40px rgba(0,0,0,.25)}
dialog.nc-com::backdrop{background:rgba(10,20,40,.45)}
.nc-com form{padding:18px 18px 16px;display:grid;gap:10px}
.nc-com h2{margin:0;font-size:1.1rem}.nc-com p{margin:0;font-size:.9rem;line-height:1.45}
.nc-com label,.nc-com legend{font-weight:600;font-size:.92rem}
.nc-com select,.nc-com textarea{font:inherit;font-size:1rem;width:100%;padding:8px 10px;border:1px solid var(--line,#ccd6e5);border-radius:10px;background:var(--card,#fff);color:inherit}
.nc-com textarea{min-height:110px;resize:vertical}
.nc-com fieldset{border:1px solid var(--line,#dfe5ef);border-radius:10px;padding:8px 10px;margin:0}
.nc-com .nc-com-escala{display:flex;flex-wrap:wrap;gap:6px}.nc-com .nc-com-escala label{display:flex;align-items:center;gap:6px;font-weight:400;border:1px solid var(--line,#dfe5ef);border-radius:999px;padding:6px 10px;min-height:36px;cursor:pointer}
.nc-com .nc-com-escala input{width:18px;height:18px;margin:0}
.nc-com .nc-com-nota{color:var(--muted,#5b6b85);font-size:.82rem}
.nc-com .nc-com-acciones{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
.nc-com button{font:inherit;border-radius:10px;padding:9px 16px;min-height:40px;cursor:pointer;border:1px solid var(--line,#ccd6e5);background:var(--card,#fff);color:inherit}
.nc-com button.nc-com-enviar{background:#012059;border-color:#012059;color:#fff}
.nc-com :focus-visible{outline:3px solid #2f6fd6;outline-offset:2px}
.nc-com [role=status]{min-height:1.2em;font-size:.9rem}
html[data-theme="dark"] dialog.nc-com{background:#16243b;color:#e5ecf7}html[data-theme="dark"] .nc-com button.nc-com-enviar{background:#315f9e;border-color:#315f9e}`;

let dialogo = null;
function crearDialogo() {
  if (dialogo) return dialogo;
  const estilo = document.createElement('style'); estilo.textContent = CSS; document.head.append(estilo);
  dialogo = document.createElement('dialog');
  dialogo.className = 'nc-com';
  dialogo.setAttribute('aria-labelledby', 'ncComTit');
  dialogo.innerHTML = `<form id="ncComForm" novalidate>
    <h2 id="ncComTit">Comentarios de la beta</h2>
    <p>Cuéntanos qué te costó o qué mejorarías. Se guarda <b>sin tu nombre ni tu correo</b>; no escribas datos personales.</p>
    <div><label for="ncComArea">¿Sobre qué es tu comentario?</label><select id="ncComArea"></select></div>
    <fieldset><legend>¿Qué tan fácil fue? (opcional)</legend><div class="nc-com-escala" id="ncComFacil"></div></fieldset>
    <div><label for="ncComTexto">Tu comentario</label><textarea id="ncComTexto" maxlength="${MAX}" aria-describedby="ncComCuenta ncComNota" required></textarea>
      <p class="nc-com-nota" id="ncComCuenta" aria-live="polite">0 de ${MAX} caracteres</p></div>
    <p class="nc-com-nota" id="ncComNota">Junto con el comentario se guarda la pantalla, el tipo de dispositivo, el ancho de la pantalla y tus preferencias visuales (tema, tamaño de letra, baja estimulación, movimiento reducido), para poder reproducir lo que viste.</p>
    <p role="status" id="ncComMsg"></p>
    <div class="nc-com-acciones"><button type="button" id="ncComCancelar">Cancelar</button><button type="submit" class="nc-com-enviar" id="ncComEnviar">Enviar comentario</button></div>
  </form>`;
  document.body.append(dialogo);
  const $ = id => dialogo.querySelector('#' + id);
  $('ncComArea').append(...AREAS.map(([v, t]) => Object.assign(document.createElement('option'), { value: v, textContent: t })));
  $('ncComFacil').append(...FACILIDAD.map(([v, t]) => {
    const l = document.createElement('label');
    const i = Object.assign(document.createElement('input'), { type: 'radio', name: 'ncComFacil', value: String(v) });
    l.append(i, document.createTextNode(`${v} · ${t}`));
    return l;
  }));
  $('ncComTexto').addEventListener('input', e => { $('ncComCuenta').textContent = `${e.target.value.length} de ${MAX} caracteres`; });
  $('ncComCancelar').onclick = () => dialogo.close();
  return dialogo;
}

/** Pone el botón «Comentarios de la beta» en el contenedor y abre el formulario al tocarlo. */
export function montarComentarios(contenedor, { pagina = 'otra', clase = '', texto = 'Comentarios de la beta', area = null } = {}) {
  if (!contenedor || typeof document === 'undefined') return null;
  const boton = document.createElement('button');
  boton.type = 'button'; boton.className = ('nc-com-btn ' + clase).trim(); boton.textContent = texto;
  boton.setAttribute('aria-haspopup', 'dialog');
  contenedor.append(boton);
  boton.onclick = () => {
    const d = crearDialogo();
    const $ = id => d.querySelector('#' + id);
    $('ncComMsg').textContent = '';
    if (area) $('ncComArea').value = area;
    $('ncComForm').onsubmit = async e => {
      e.preventDefault();
      const NC = window.NeuroCalma;
      let comentario;
      try {
        comentario = armarComentario({ area: $('ncComArea').value, facilidad: (d.querySelector('input[name=ncComFacil]:checked') || {}).value, texto: $('ncComTexto').value }, contextoActual(pagina));
      } catch (err) { $('ncComMsg').textContent = err.message; $('ncComTexto').focus(); return; }
      if (!NC || !NC.enviarComentario || !NC.usuario) { $('ncComMsg').textContent = 'Inicia sesión para enviar tu comentario.'; return; }
      $('ncComEnviar').disabled = true; $('ncComMsg').textContent = 'Enviando…';
      try {
        await NC.enviarComentario(comentario);
        $('ncComMsg').textContent = '¡Gracias! Tu comentario quedó registrado.';
        $('ncComTexto').value = ''; $('ncComCuenta').textContent = `0 de ${MAX} caracteres`;
        d.querySelectorAll('input[name=ncComFacil]').forEach(i => { i.checked = false; });
        setTimeout(() => { if (d.open) d.close(); boton.focus(); }, 1400);
      } catch (err) { $('ncComMsg').textContent = 'No se pudo enviar: ' + (err.message || err); }
      finally { $('ncComEnviar').disabled = false; }
    };
    d.addEventListener('close', () => boton.focus(), { once: true });
    d.showModal();
    $('ncComArea').focus();
  };
  return boton;
}
