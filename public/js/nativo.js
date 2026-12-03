/*
 * NeuroCalma — funciones que en la app (Android/iOS) usan el celular y en la web tienen un equivalente:
 *   vibrar()                → Haptics (app) / navigator.vibrate (Android web) / nada
 *   compartirArchivo()      → Filesystem + Share (app) / descarga (web)
 *   compartirTexto()        → Share (app) / navigator.share / portapapeles (web)
 *   recordatorio diario     → LocalNotifications (solo app)
 * Todo falla en silencio: si algo no está disponible, la app sigue funcionando.
 */
const cap = () => (typeof window !== 'undefined' ? window.Capacitor : undefined);
export const esNativo = () => { const c = cap(); return !!(c && typeof c.isNativePlatform === 'function' && c.isNativePlatform()); };
export const plataforma = () => (esNativo() && cap().getPlatform ? cap().getPlatform() : 'web');
const plugin = nombre => { const c = cap(); return (esNativo() && c && c.Plugins && c.Plugins[nombre]) || null; };
const bajaEstimulacion = () => { try { return localStorage.getItem('nc-baja') === '1'; } catch (e) { return false; } };

/** Vibración suave. tipo: 'ligera' | 'media' | 'exito'. En baja estimulación no vibra. */
export async function vibrar(tipo = 'ligera') {
  if (bajaEstimulacion()) return;
  try {
    const h = plugin('Haptics');
    if (h) {
      if (tipo === 'exito' && h.notification) return await h.notification({ type: 'SUCCESS' });
      return await h.impact({ style: tipo === 'media' ? 'MEDIUM' : 'LIGHT' });
    }
    if (navigator.vibrate) navigator.vibrate(tipo === 'exito' ? [30, 60, 30] : tipo === 'media' ? 40 : 20);
  } catch (e) { /* sin vibración */ }
}

/** Guarda/comparte un archivo de texto (CSV). Devuelve 'compartido' | 'descargado' | 'cancelado'. */
export async function compartirArchivo(nombre, contenido, mime = 'text/csv') {
  const fs = plugin('Filesystem'), sh = plugin('Share');
  if (fs && sh) {
    try {
      const r = await fs.writeFile({ path: nombre, data: contenido, directory: 'CACHE', encoding: 'utf8' });
      await sh.share({ title: nombre, text: 'Mis registros de NeuroCalma', files: [r.uri], dialogTitle: 'Guardar o compartir' });
      return 'compartido';
    } catch (e) { if (/cancel/i.test(String(e && e.message))) return 'cancelado'; throw e; }
  }
  const blob = new Blob(['﻿' + contenido], { type: mime + ';charset=utf-8' });   // BOM: Excel abre bien los acentos
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'descargado';
}

/** Comparte un texto (p. ej. el resumen para llevarlo a terapia). Devuelve 'compartido' | 'copiado' | 'cancelado'. */
export async function compartirTexto(titulo, texto) {
  const sh = plugin('Share');
  try {
    if (sh) { await sh.share({ title: titulo, text: texto, dialogTitle: titulo }); return 'compartido'; }
    if (navigator.share) { await navigator.share({ title: titulo, text: texto }); return 'compartido'; }
  } catch (e) { if (/cancel|abort/i.test(String(e && (e.name + e.message)))) return 'cancelado'; }
  await navigator.clipboard.writeText(texto);
  return 'copiado';
}

// ── recordatorio diario (notificación local; no usa internet ni servidores) ──
const ID_RECORDATORIO = 1001;
const CLAVE = 'nc-recordatorio';
export const recordatoriosDisponibles = () => !!plugin('LocalNotifications');
export function recordatorioGuardado() {
  try { const r = JSON.parse(localStorage.getItem(CLAVE) || 'null'); return r && Number.isInteger(r.hora) ? r : null; } catch (e) { return null; }
}
/** Valida «HH:MM» y devuelve { hora, minuto } o null. */
export function leerHora(texto) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(texto || '').trim());
  if (!m) return null;
  const hora = Number(m[1]), minuto = Number(m[2]);
  return hora <= 23 && minuto <= 59 ? { hora, minuto } : null;
}
export async function programarRecordatorio(textoHora) {
  const ln = plugin('LocalNotifications');
  const h = leerHora(textoHora);
  if (!ln) throw new Error('Los recordatorios funcionan en la app para Android o iPhone.');
  if (!h) throw new Error('Escribe la hora como 20:30.');
  let permiso = await ln.checkPermissions();
  if (permiso.display !== 'granted') permiso = await ln.requestPermissions();
  if (permiso.display !== 'granted') throw new Error('Activa las notificaciones de NeuroCalma en los ajustes del celular.');
  await ln.cancel({ notifications: [{ id: ID_RECORDATORIO }] }).catch(() => {});
  await ln.schedule({ notifications: [{
    id: ID_RECORDATORIO, title: 'NeuroCalma', body: '¿Cómo va tu día? Si algo te rebasó, regístralo en unos segundos. 💙',
    schedule: { on: { hour: h.hora, minute: h.minuto }, allowWhileIdle: true },
    extra: { abrir: 'mi-espacio.html#registrar' }, smallIcon: 'ic_stat_neurocalma',
  }] });
  try { localStorage.setItem(CLAVE, JSON.stringify(h)); } catch (e) { /* nada */ }
  return h;
}
export async function cancelarRecordatorio() {
  const ln = plugin('LocalNotifications');
  if (ln) await ln.cancel({ notifications: [{ id: ID_RECORDATORIO }] }).catch(() => {});
  try { localStorage.removeItem(CLAVE); } catch (e) { /* nada */ }
}
