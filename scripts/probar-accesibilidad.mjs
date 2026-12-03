/*
 * NeuroCalma — pruebas de usabilidad y accesibilidad (beta 5.6).
 *
 * Uso (una vez):  npx playwright install chromium
 *       luego:    npm run probar:accesibilidad
 * Escribe:  docs/pruebas-usabilidad-accesibilidad.md  y  docs/evidencias/a11y-*.png
 *
 * Corre las pantallas reales (chat, Mi espacio, Calma rápida, privacidad) en Chromium, sin internet:
 * la capa de Firebase se reemplaza por tests/simulador-firebase.js (sesión de prueba y datos PRUEBA-A).
 * Casos: teclado (T), legibilidad (L), móvil (M) y preferencias visuales (P). Referencia: WCAG 2.2 nivel AA.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let chromium;
try { ({ chromium } = await import('playwright')); }
catch (e) {
  try { ({ chromium } = await import(process.env.PLAYWRIGHT_MODULO || 'playwright-core')); }
  catch (e2) { console.error('Falta Playwright:  npm install --no-save playwright  y  npx playwright install chromium'); process.exit(2); }
}

// ── servidor local de public/ (con el simulador en lugar de Firebase) ──
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml' };
const servidor = http.createServer((req, res) => {
  let ruta = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (ruta === '/') ruta = '/index.html';
  const archivo = ruta === '/js/neurocalma-firebase.js' ? path.join(raiz, 'tests/simulador-firebase.js') : path.join(raiz, 'public', path.normalize(ruta));
  if (!archivo.startsWith(path.join(raiz, 'public')) && !archivo.endsWith('simulador-firebase.js')) { res.writeHead(403); res.end(); return; }
  fs.readFile(archivo, (err, datos) => {
    if (err) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TIPOS[path.extname(archivo)] || 'application/octet-stream' }); res.end(datos);
  });
});
await new Promise(r => servidor.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${servidor.address().port}`;
const PAGINAS = { chat: '/index.html', 'mi-espacio': '/mi-espacio.html', calma: '/calma.html', privacidad: '/privacidad.html' };

const navegador = await chromium.launch();
const resultados = [];
const caso = (id, area, nombre, pagina, ok, detalle, nivel = ok ? 'pasa' : 'falla') => {
  resultados.push({ id, area, nombre, pagina, ok, detalle, nivel });
  console.log(`${ok ? '✔' : nivel === 'aviso' ? '!' : '✘'} ${id} [${pagina}] ${nombre} — ${detalle}`);
};
async function abrir(pagina, { ancho = 1280, alto = 800, tema = null, baja = null, letra = null, movimiento = null } = {}) {
  const ctx = await navegador.newContext({ viewport: { width: ancho, height: alto }, reducedMotion: movimiento || 'no-preference', locale: 'es-MX' });
  await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());
  await ctx.addInitScript(({ tema, baja, letra }) => {
    try {
      localStorage.setItem('neurocalma-sidebar', 'visible');
      if (tema) localStorage.setItem('neurocalma-theme', tema);
      if (baja !== null) localStorage.setItem('nc-baja', baja ? '1' : '0');
      if (letra) localStorage.setItem('neurocalma-font', String(letra));
    } catch (e) { /* nada */ }
  }, { tema, baja, letra });
  const p = await ctx.newPage();
  const errores = []; p.on('pageerror', e => errores.push(e.message));
  await p.goto(BASE + PAGINAS[pagina], { waitUntil: 'load' });
  await p.waitForTimeout(700);
  p._errores = errores;
  return p;
}

// ── utilidades que corren dentro de la página ──
const EN_PAGINA = {
  // Elementos interactivos visibles y habilitados
  interactivos: () => [...document.querySelectorAll('a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"]),summary')]
    .filter(e => !e.disabled && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden],[inert],dialog:not([open])') && e.tabIndex >= 0)
    .map(e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.getAttribute('aria-label') ? `[${e.getAttribute('aria-label').slice(0, 30)}]` : `:${(e.textContent || e.name || e.type || '').trim().slice(0, 30)}`)
      + (e.tagName === 'INPUT' && !e.id && e.value ? '=' + e.value : ''))),
  // Contraste de texto (WCAG 1.4.3): color del texto contra el primer fondo sólido de sus ancestros
  contraste: () => {
    const rgb = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const [r, g, b, a = 1] = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return [r, g, b, a]; };
    const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const fondo = el => {
      const capas = [];
      for (let e = el; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null;   // imagen de fondo: no se puede calcular
        const c = rgb(cs.backgroundColor); if (c && c[3] > 0) { capas.push(c); if (c[3] >= 1) break; }
      }
      let base = [255, 255, 255];
      for (const c of capas.reverse()) base = base.map((v, i) => v * (1 - c[3]) + c[i] * c[3]);
      return base;
    };
    const fallas = [], vistos = new Set(); let revisados = 0;
    for (const el of document.querySelectorAll('body *')) {
      if (!el.getClientRects().length || el.closest('[hidden],[aria-hidden="true"],dialog:not([open])')) continue;
      const propio = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1);
      if (!propio) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
      const c = rgb(cs.color), bg = fondo(el); if (!c || !bg) continue;
      const fg = bg.map((v, i) => v * (1 - c[3]) + c[i] * c[3]);
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      const ratio = (a + 0.05) / (b + 0.05);
      const tam = parseFloat(cs.fontSize), negrita = Number(cs.fontWeight) >= 700;
      const minimo = tam >= 24 || (tam >= 18.66 && negrita) ? 3 : 4.5;
      const deshabilitado = el.closest('button:disabled,input:disabled,select:disabled,[aria-disabled="true"]');
      revisados++;
      if (ratio + 0.005 < minimo && !deshabilitado) {
        const clave = `${el.tagName}.${el.className}|${cs.color}|${bg}`;
        if (!vistos.has(clave)) { vistos.add(clave); fallas.push(`«${el.textContent.trim().slice(0, 40)}» ${ratio.toFixed(2)}:1 (mín. ${minimo}) ${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''}`); }
      }
    }
    return { revisados, fallas };
  },
  tamanosTexto: () => {
    const chicos = new Set(); let min = 99;
    for (const el of document.querySelectorAll('body *')) {
      if (!el.getClientRects().length || el.closest('[hidden],[aria-hidden="true"],dialog:not([open])')) continue;
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      const t = parseFloat(getComputedStyle(el).fontSize); min = Math.min(min, t);
      if (t < 12) chicos.add(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} ${t}px «${el.textContent.trim().slice(0, 25)}»`);
    }
    return { min, chicos: [...chicos] };
  },
  interlineado: () => {
    const malos = [];
    for (const el of document.querySelectorAll('p, li, .msg, .resumen, .cuerpo')) {
      if (!el.getClientRects().length || el.closest('[hidden]') || el.textContent.trim().length < 60) continue;
      const cs = getComputedStyle(el); const lh = cs.lineHeight === 'normal' ? 1.2 : parseFloat(cs.lineHeight) / parseFloat(cs.fontSize);
      if (lh < 1.4) malos.push(`${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ')[0] : ''} ${lh.toFixed(2)}`);
    }
    return [...new Set(malos)];
  },
  desborde: () => ({ ancho: document.documentElement.scrollWidth, vista: window.innerWidth,
    culpables: [...document.querySelectorAll('body *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > window.innerWidth + 1 && !e.closest('.mapa,.envoltura,table,pre,[hidden]'))
      .slice(0, 5).map(e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : e.className && typeof e.className === 'string' ? '.' + e.className.split(' ')[0] : '')) }),
  objetivos: () => {
    const chicos = [], bajo44 = [];
    for (const e of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,summary,[role=tab],[role=radio]')) {
      if (e.disabled || !e.getClientRects().length || e.closest('[hidden],dialog:not([open])')) continue;
      const r = (e.type === 'checkbox' || e.type === 'radio') && e.closest('label') ? e.closest('label').getBoundingClientRect() : e.getBoundingClientRect();
      if (e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.closest('p,li,small')) continue;   // enlaces dentro de un texto (excepción de WCAG 2.5.8)
      const nombre = (e.id ? '#' + e.id : e.tagName.toLowerCase()) + ` «${(e.getAttribute('aria-label') || e.textContent || e.value || '').trim().slice(0, 20)}»`;
      if (r.width < 24 || r.height < 24) chicos.push(`${nombre} ${Math.round(r.width)}×${Math.round(r.height)}`);
      else if (r.width < 44 || r.height < 44) bajo44.push(nombre);
    }
    return { chicos, bajo44 };
  },
  nombres: () => {
    const sin = [];
    for (const e of document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=tab],img')) {
      if (!e.getClientRects().length || e.closest('[hidden],dialog:not([open])')) continue;
      if (e.tagName === 'IMG') { if (!e.hasAttribute('alt')) sin.push('img ' + e.src.split('/').pop()); continue; }
      const etiqueta = e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.title || (e.labels && e.labels.length) || e.closest('label') || (e.textContent || '').trim() || e.placeholder || (e.type === 'submit' && e.value);
      if (!etiqueta) sin.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id : ''));
    }
    return sin;
  },
  animando: () => document.getAnimations().filter(a => a.playState === 'running' && (a.effect && a.effect.getComputedTiming && a.effect.getComputedTiming().duration > 50)).length,
};

async function recorrerTab(p, pasos = 90) {
  const vistos = [], sinFoco = []; let atorado = 0, previo = null;
  await p.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
  for (let i = 0; i < pasos; i++) {
    await p.keyboard.press('Tab');
    const info = await p.evaluate(() => {
      const e = document.activeElement; if (!e || e === document.body) return null;
      const cs = getComputedStyle(e);
      const visible = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 1) || (cs.boxShadow && cs.boxShadow !== 'none');
      const desc = e.id ? '#' + e.id : e.tagName.toLowerCase() + (e.getAttribute('aria-label') ? `[${e.getAttribute('aria-label').slice(0, 30)}]` : `:${(e.textContent || e.name || e.type || '').trim().slice(0, 30)}`)
        + (e.tagName === 'INPUT' && !e.id && e.value ? '=' + e.value : '');
      // Las casillas y opciones sin id se identifican por su valor; el indicador de foco puede estar en la etiqueta que las envuelve (chips)
      const conIndicador = x => { if (!x) return false; const c = getComputedStyle(x); return (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 1) || (c.boxShadow && c.boxShadow !== 'none'); };
      const visibleEtiqueta = e.tagName === 'INPUT' && (conIndicador(e.closest('label')) || conIndicador(e.nextElementSibling));
      if (!e.dataset.ncPrueba) e.dataset.ncPrueba = String((window.__ncN = (window.__ncN || 0) + 1));
      return { id: desc, clave: e.dataset.ncPrueba, visible: visible || visibleEtiqueta };
    });
    if (!info) continue;
    if (info.clave === previo) atorado++; else atorado = 0;   // mismo elemento (no solo mismo texto) varias veces seguidas
    previo = info.clave; vistos.push(info.id);
    if (!info.visible) sinFoco.push(info.id);
    if (atorado >= 3) break;
  }
  return { vistos: [...new Set(vistos)], sinFoco: [...new Set(sinFoco)], atorado: atorado >= 3 };
}

// ════════════════ TECLADO ════════════════
for (const pagina of ['chat', 'mi-espacio', 'calma']) {
  const p = await abrir(pagina);
  const todos = await p.evaluate(EN_PAGINA.interactivos);
  const r = await recorrerTab(p, Math.max(60, todos.length * 2 + 10));
  const faltan = todos.filter(x => !r.vistos.includes(x));
  caso('T1', 'Teclado', 'Todos los controles visibles se alcanzan con Tab', pagina, faltan.length === 0,
    faltan.length ? `sin alcanzar: ${faltan.slice(0, 6).join(', ')}` : `${r.vistos.length} controles en orden de tabulación`);
  caso('T2', 'Teclado', 'El foco siempre se ve (2.4.7)', pagina, r.sinFoco.length === 0, r.sinFoco.length ? `sin indicador: ${r.sinFoco.slice(0, 6).join(', ')}` : 'indicador visible en todos');
  caso('T3', 'Teclado', 'Sin trampas de teclado (2.1.2)', pagina, !r.atorado, r.atorado ? 'el foco se quedó atorado' : 'el foco recorre la página y sale');
  await p.context().close();
}
{
  const p = await abrir('chat');
  await p.focus('#qInput'); await p.keyboard.type('me molesta mucho el ruido'); await p.keyboard.press('Enter');
  await p.waitForTimeout(900);
  const n = await p.locator('.msg-bot').count();
  caso('T4', 'Teclado', 'Escribir y enviar un mensaje solo con teclado (Enter)', 'chat', n >= 1, n >= 1 ? 'la respuesta aparece y el foco vuelve al cuadro de texto' : 'no apareció respuesta');
  await p.focus('#modoResp button[aria-checked="true"]'); await p.keyboard.press('ArrowRight');
  const modo = await p.evaluate(() => document.querySelector('#modoResp button[aria-checked="true"]').dataset.modo);
  caso('T5', 'Teclado', 'Selector Normal/Mejorada con flechas', 'chat', modo === 'mejorada', `modo después de → : ${modo}`);
  await p.focus('#comentariosChat button'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
  const abierto = await p.evaluate(() => !!document.querySelector('dialog.nc-com[open]') && document.activeElement.id === 'ncComArea');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  const regreso = await p.evaluate(() => !document.querySelector('dialog.nc-com[open]') && !!document.activeElement.closest('#comentariosChat'));
  caso('T6', 'Teclado', 'Comentarios: abre con Enter, el foco entra al formulario, Escape cierra y regresa el foco', 'chat', abierto && regreso, `abre con foco: ${abierto}; cierra y regresa: ${regreso}`);
  await p.context().close();
}
{
  const p = await abrir('mi-espacio');
  await p.focus('nav.tabs button[aria-selected="true"]'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight');
  const r = await p.evaluate(() => ({ sel: document.querySelector('nav.tabs button[aria-selected="true"]').dataset.tab, foco: document.activeElement.dataset.tab, visible: !document.getElementById('tabHistorial').hidden }));
  caso('T7', 'Teclado', 'Pestañas de Mi espacio con flechas (patrón ARIA tabs)', 'mi-espacio', r.sel === 'tabHistorial' && r.foco === 'tabHistorial' && r.visible, `pestaña activa: ${r.sel}`);
  await p.keyboard.press('Home');
  await p.selectOption('#fuenteDatos', 'PRUEBA-B');
  await p.focus('#cruce-horario_lugar'); await p.keyboard.press('ArrowRight');
  const cruce = await p.evaluate(() => document.querySelector('.vista-tabs [aria-selected="true"]').dataset.cruce);
  caso('T8', 'Teclado', 'Vista inicial de patrones: cambiar de cruce con flechas', 'mi-espacio', cruce === 'horario_estimulo', `cruce activo: ${cruce}`);
  await p.context().close();
}
{
  const p = await abrir('calma');
  const antes = await p.evaluate(() => [...document.querySelectorAll('section,div')].filter(e => !e.hidden && e.id).map(e => e.id).join(','));
  await p.focus('#saltarAntes').catch(() => {}); await p.keyboard.press('Enter'); await p.waitForTimeout(250);
  await p.focus('button.opcion'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  const despues = await p.evaluate(() => [...document.querySelectorAll('section,div')].filter(e => !e.hidden && e.id).map(e => e.id).join(','));
  caso('T9', 'Teclado', 'Calma rápida: saltar y empezar una técnica con Enter', 'calma', antes !== despues, antes !== despues ? 'la técnica empieza sin mouse' : 'no cambió la pantalla');
  await p.context().close();
}

// ════════════════ LEGIBILIDAD ════════════════
for (const pagina of Object.keys(PAGINAS)) {
  const p = await abrir(pagina);
  if (pagina === 'mi-espacio') await p.selectOption('#fuenteDatos', 'PRUEBA-A');
  if (pagina === 'chat') { await p.fill('#qInput', 'tengo ansiedad'); await p.press('#qInput', 'Enter'); await p.waitForTimeout(700); }
  const c = await p.evaluate(EN_PAGINA.contraste);
  caso('L1', 'Legibilidad', 'Contraste del texto ≥ 4.5:1 (3:1 en texto grande) — tema claro', pagina, c.fallas.length === 0, c.fallas.length ? c.fallas.slice(0, 5).join('; ') : `${c.revisados} textos revisados`);
  const t = await p.evaluate(EN_PAGINA.tamanosTexto);
  caso('L2', 'Legibilidad', 'Ningún texto menor a 12 px', pagina, t.chicos.length === 0, t.chicos.length ? t.chicos.slice(0, 4).join('; ') : `mínimo ${t.min}px`);
  const lh = await p.evaluate(EN_PAGINA.interlineado);
  caso('L3', 'Legibilidad', 'Interlineado ≥ 1.4 en párrafos', pagina, lh.length === 0, lh.length ? lh.slice(0, 4).join('; ') : 'cumple', lh.length ? 'aviso' : 'pasa');
  const lang = await p.evaluate(() => document.documentElement.lang);
  caso('L4', 'Legibilidad', 'Idioma de la página declarado (3.1.1)', pagina, /^es/.test(lang), `lang="${lang}"`);
  const sin = await p.evaluate(EN_PAGINA.nombres);
  caso('L5', 'Legibilidad', 'Controles e imágenes con nombre o texto alternativo (1.1.1, 4.1.2)', pagina, sin.length === 0, sin.length ? sin.slice(0, 5).join(', ') : 'todos tienen nombre');
  if (p._errores.length) caso('L0', 'Legibilidad', 'La página carga sin errores de JavaScript', pagina, false, p._errores.slice(0, 2).join(' | '));
  await p.context().close();
}

// ════════════════ MÓVIL ════════════════
for (const pagina of Object.keys(PAGINAS)) {
  for (const [ancho, alto] of [[320, 640], [390, 844]]) {
    const p = await abrir(pagina, { ancho, alto });
    const d = await p.evaluate(EN_PAGINA.desborde);
    caso('M1', 'Móvil', `Sin desplazamiento horizontal a ${ancho} px (1.4.10)`, pagina, d.ancho <= d.vista + 1, d.ancho > d.vista + 1 ? `ancho ${d.ancho}px; se sale: ${d.culpables.join(', ')}` : 'cabe en la pantalla');
    if (ancho === 390) {
      const o = await p.evaluate(EN_PAGINA.objetivos);
      caso('M2', 'Móvil', 'Objetivos táctiles de al menos 24×24 px (2.5.8)', pagina, o.chicos.length === 0, o.chicos.length ? o.chicos.slice(0, 5).join('; ') : `ok; ${o.bajo44.length} entre 24 y 44 px (recomendado 44)`);
      const meta = await p.evaluate(() => (document.querySelector('meta[name=viewport]') || {}).content || '');
      caso('M3', 'Móvil', 'Se permite hacer zoom (sin user-scalable=no)', pagina, /width=device-width/.test(meta) && !/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\.0)?\b/.test(meta), `viewport: ${meta}`);
      const campos = await p.evaluate(() => [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]),select,textarea')].filter(e => e.getClientRects().length && parseFloat(getComputedStyle(e).fontSize) < 16).map(e => (e.id || e.tagName) + ' ' + getComputedStyle(e).fontSize));
      caso('M4', 'Móvil', 'Campos de texto de 16 px o más (el iPhone no hace zoom solo)', pagina, campos.length === 0, campos.length ? campos.slice(0, 4).join(', ') : 'cumple', campos.length ? 'aviso' : 'pasa');
      if (pagina !== 'privacidad') await p.screenshot({ path: path.join(raiz, `docs/evidencias/a11y-movil-${pagina}.png`) });
    }
    await p.context().close();
  }
  const h = await abrir(pagina, { ancho: 740, alto: 360 });
  const d = await h.evaluate(EN_PAGINA.desborde);
  caso('M5', 'Móvil', 'Celular en horizontal (740×360) sin desbordes (1.3.4)', pagina, d.ancho <= d.vista + 1, d.ancho > d.vista + 1 ? `se sale: ${d.culpables.join(', ')}` : 'cabe');
  await h.context().close();
}

// ════════════════ PREFERENCIAS VISUALES ════════════════
for (const pagina of ['chat', 'mi-espacio', 'calma']) {
  const p = await abrir(pagina, { tema: 'dark' });
  if (pagina === 'mi-espacio') await p.selectOption('#fuenteDatos', 'PRUEBA-A');
  const c = await p.evaluate(EN_PAGINA.contraste);
  const tema = await p.evaluate(() => document.documentElement.dataset.theme);
  caso('P1', 'Preferencias visuales', 'Tema oscuro: se aplica y conserva contraste ≥ 4.5:1', pagina, tema === 'dark' && c.fallas.length === 0, tema !== 'dark' ? 'no se aplicó el tema oscuro' : c.fallas.length ? c.fallas.slice(0, 5).join('; ') : `${c.revisados} textos revisados`);
  if (pagina === 'mi-espacio') await p.screenshot({ path: path.join(raiz, 'docs/evidencias/a11y-oscuro-mi-espacio.png') });
  await p.context().close();
}
for (const pagina of ['chat', 'mi-espacio', 'calma']) {
  const p = await abrir(pagina, { baja: true });
  await p.waitForTimeout(600);
  const r = await p.evaluate(() => ({ baja: document.documentElement.dataset.baja, anim: document.getAnimations().filter(a => a.playState === 'running').length }));
  caso('P2', 'Preferencias visuales', 'Baja estimulación: se activa, se recuerda y no hay animaciones', pagina, r.baja === '1' && r.anim === 0, `data-baja=${r.baja}, animaciones activas: ${r.anim}`);
  await p.context().close();
}
for (const pagina of ['chat', 'calma']) {
  const p = await abrir(pagina, { movimiento: 'reduce' });
  await p.waitForTimeout(600);
  const n = await p.evaluate(EN_PAGINA.animando);
  caso('P3', 'Preferencias visuales', 'Respeta «reducir movimiento» del sistema (2.3.3)', pagina, n === 0, `animaciones en curso: ${n}`);
  await p.context().close();
}
for (const pagina of ['chat']) {
  const p = await abrir(pagina, { ancho: 390, alto: 844, letra: 20 });
  const r = await p.evaluate(() => ({ raiz: getComputedStyle(document.documentElement).fontSize, ...(() => ({ ancho: document.documentElement.scrollWidth, vista: innerWidth }))() }));
  caso('P4', 'Preferencias visuales', 'Texto «Muy grande» (20 px) en celular sin cortes ni desbordes (1.4.4)', pagina, r.raiz === '20px' && r.ancho <= r.vista + 1, `raíz ${r.raiz}, ancho ${r.ancho}/${r.vista}`);
  await p.screenshot({ path: path.join(raiz, 'docs/evidencias/a11y-texto-grande-chat.png') });
  await p.context().close();
}
{
  const p = await abrir('mi-espacio', { ancho: 390, alto: 844, tema: 'dark', baja: true });
  await p.click('header .der .nc-com-btn');
  await p.selectOption('#ncComArea', 'legibilidad');
  await p.check('input[name=ncComFacil][value="4"]');
  await p.fill('#ncComTexto', 'En tema oscuro el texto de ayuda se lee bien; mi correo es ana@ejemplo.mx');
  await p.click('#ncComEnviar'); await p.waitForTimeout(300);
  const c = await p.evaluate(() => window.__comentarios[0]);
  const ok = c && c.area === 'legibilidad' && c.facilidad === 4 && c.prefs.tema === 'oscuro' && c.prefs.baja === true && c.ancho === 390 && c.pagina === 'mi-espacio' && !/ana@/.test(c.texto);
  caso('P5', 'Preferencias visuales', 'Los comentarios registran pantalla, ancho y preferencias activas, sin datos personales', 'mi-espacio', !!ok,
    c ? `área ${c.area}, facilidad ${c.facilidad}, ${c.pagina} ${c.ancho}px, tema ${c.prefs.tema}, baja ${c.prefs.baja}; texto: «${c.texto}»` : 'no se registró');
  await p.context().close();
}

await navegador.close(); servidor.close();

// ── reporte ──
const fallas = resultados.filter(r => r.nivel === 'falla'), avisos = resultados.filter(r => r.nivel === 'aviso');
const AREAS = ['Teclado', 'Legibilidad', 'Móvil', 'Preferencias visuales'];
const fecha = new Date().toISOString().slice(0, 10);
const L = ['# Pruebas de usabilidad y accesibilidad — NeuroCalma beta 5.6', '',
  `Fecha: ${fecha} · Generado con \`npm run probar:accesibilidad\` (scripts/probar-accesibilidad.mjs) · Chromium sin internet, con sesión y datos de prueba (PRUEBA-A).`,
  'Referencia: WCAG 2.2 nivel AA. Las pruebas automáticas no sustituyen a las sesiones con usuarios (sección «Comentarios registrados»).', '',
  '## Resultado', '', `**${resultados.length - fallas.length - avisos.length} pasan · ${avisos.length} avisos · ${fallas.length} fallas** de ${resultados.length} verificaciones.`, '',
  '| Área | Pasan | Avisos | Fallas |', '|---|---|---|---|',
  ...AREAS.map(a => { const x = resultados.filter(r => r.area === a); return `| ${a} | ${x.filter(r => r.nivel === 'pasa').length} | ${x.filter(r => r.nivel === 'aviso').length} | ${x.filter(r => r.nivel === 'falla').length} |`; }), ''];
for (const a of AREAS) {
  L.push(`## ${a}`, '', '| Caso | Pantalla | Verificación | Resultado | Detalle |', '|---|---|---|---|---|');
  for (const r of resultados.filter(x => x.area === a || (a === 'Legibilidad' && x.id === 'L0'))) L.push(`| ${r.id} | ${r.pagina} | ${r.nombre} | ${r.nivel === 'pasa' ? '✔ Pasa' : r.nivel === 'aviso' ? '! Aviso' : '✘ Falla'} | ${String(r.detalle).replace(/\|/g, '/')} |`);
  L.push('');
}
L.push('## Evidencias', '', '- `docs/evidencias/a11y-movil-chat.png`, `a11y-movil-mi-espacio.png`, `a11y-movil-calma.png` (390 px)',
  '- `docs/evidencias/a11y-oscuro-mi-espacio.png` (tema oscuro, vista inicial con PRUEBA-A)', '- `docs/evidencias/a11y-texto-grande-chat.png` (texto «Muy grande» en celular)', '');
for (const extra of ['docs/hallazgos-accesibilidad.md', 'docs/plantilla-sesiones-usabilidad.md']) if (fs.existsSync(path.join(raiz, extra))) L.push(fs.readFileSync(path.join(raiz, extra), 'utf8'));
fs.writeFileSync(path.join(raiz, 'docs/pruebas-usabilidad-accesibilidad.md'), L.join('\n') + '\n');
console.log(`\n${resultados.length - fallas.length} de ${resultados.length} sin fallas (${avisos.length} avisos) → docs/pruebas-usabilidad-accesibilidad.md`);
process.exit(fallas.length ? 1 : 0);
