/*
 * NeuroCalma — detalles para celular (web, PWA y apps Android/iOS con Capacitor).
 *  - Aviso discreto cuando no hay internet (el motor local sigue funcionando y Firestore guarda al volver la red).
 *  - Botón «atrás» de Android: cierra lo que esté abierto antes de salir de la app.
 *  - En las apps nativas, los sitios de fuera se abren en el navegador del sistema (tel:/mailto: los maneja el sistema).
 *  - Accesos directos y notificaciones abren la pantalla indicada; al reanudar la app se avisa con «nc-reanudar».
 * No cambia el diseño: solo agrega comportamiento.
 */
(function () {
  const cap = window.Capacitor;
  const nativo = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  if (nativo) document.documentElement.classList.add('nativo', 'nativo-' + (cap.getPlatform ? cap.getPlatform() : 'app'));

  // ── aviso sin conexión ──
  const aviso = document.createElement('div');
  aviso.id = 'avisoSinRed';
  aviso.setAttribute('role', 'status');
  aviso.textContent = 'Sin conexión. El asistente sigue funcionando; lo que escribas se guarda cuando regrese la señal.';
  aviso.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(12px + env(safe-area-inset-bottom,0px));' +
    'z-index:9999;max-width:min(92vw,520px);background:#3d4a5e;color:#fff;padding:10px 14px;border-radius:10px;font:14px/1.4 system-ui,sans-serif;' +
    'box-shadow:0 4px 14px rgba(0,0,0,.25);display:none;text-align:center';
  const pintar = () => { aviso.style.display = navigator.onLine === false ? 'block' : 'none'; };
  const montar = () => { if (!aviso.isConnected) document.body.appendChild(aviso); pintar(); };
  if (document.body) montar(); else document.addEventListener('DOMContentLoaded', montar);
  window.addEventListener('online', pintar);
  window.addEventListener('offline', pintar);

  if (!nativo) return;
  const plugins = cap.Plugins || {};

  // ── botón atrás (Android) ──
  const visible = el => el && !el.hidden && !el.classList.contains('hidden') && getComputedStyle(el).display !== 'none';
  function atras() {
    // 1) diálogos abiertos (inicio de sesión, edición de mensaje, renombrar)
    const cancelar = document.querySelector('.msg-edit-botones button:last-child, .rename-cancel, [data-cerrar]');
    if (cancelar && visible(cancelar)) { cancelar.click(); return true; }
    // 2) en Calma rápida: primero detener la técnica, luego regresar al chat
    if (/calma/.test(location.pathname)) {
      const guia = document.getElementById('pasoGuia'), fin = document.getElementById('terminar');
      if (guia && !guia.hidden && fin) { fin.click(); return true; }
      location.href = 'index.html'; return true;
    }
    // 3) en «Mi espacio» o el panel: regresar
    if (/mi-espacio|panel/.test(location.pathname)) {
      const tabs = [...document.querySelectorAll('nav.tabs button')];
      if (tabs.length && tabs[0].getAttribute('aria-selected') !== 'true') { tabs[0].click(); return true; }
      location.href = 'index.html'; return true;
    }
    // 4) barra lateral abierta en pantalla chica
    const lateral = document.getElementById('sidebar');
    const boton = document.getElementById('sidebarToggle');
    if (lateral && boton && visible(lateral) && window.innerWidth < 760) { boton.click(); return true; }
    return false;
  }
  if (plugins.App && typeof plugins.App.addListener === 'function') {
    plugins.App.addListener('backButton', () => {
      if (atras()) return;
      // En el chat: mandar la app al fondo en lugar de cerrarla (no se pierde lo escrito)
      if (typeof plugins.App.minimizeApp === 'function') plugins.App.minimizeApp(); else if (plugins.App.exitApp) plugins.App.exitApp();
    });
  }

  // ── abrir pantallas desde accesos directos (neurocalma://abrir/calma.html) y notificaciones ──
  const PANTALLAS = /^(index\.html|calma\.html|mi-espacio\.html)(\?tecnica=[a-z0-9]+)?(#[a-z]+)?$/;
  function abrir(destino) {
    const d = String(destino || '').replace(/^neurocalma:\/\/abrir\//, '').replace(/^\//, '');
    if (!PANTALLAS.test(d)) return;
    const [pag, hash] = d.split('#');
    if (location.pathname.endsWith('/' + pag) && hash) { location.hash = hash; window.dispatchEvent(new HashChangeEvent('hashchange')); }
    else location.href = d;
  }
  if (plugins.App) {
    if (typeof plugins.App.addListener === 'function') {
      plugins.App.addListener('appUrlOpen', e => abrir(e && e.url));
      // Al regresar a la app: avisar a la pantalla para que actualice sus datos
      plugins.App.addListener('resume', () => window.dispatchEvent(new Event('nc-reanudar')));
    }
    if (typeof plugins.App.getLaunchUrl === 'function' && !sessionStorage.getItem('nc-lanzada')) {
      sessionStorage.setItem('nc-lanzada', '1');
      plugins.App.getLaunchUrl().then(r => { if (r && r.url) abrir(r.url); }).catch(() => {});
    }
  }
  if (plugins.LocalNotifications && typeof plugins.LocalNotifications.addListener === 'function') {
    plugins.LocalNotifications.addListener('localNotificationActionPerformed', e => {
      const extra = e && e.notification && e.notification.extra;
      if (extra && extra.abrir) abrir(extra.abrir);
    });
  }

  // ── enlaces externos ──
  document.addEventListener('click', ev => {
    const a = ev.target.closest && ev.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href');
    // tel: y mailto: los abre el sistema solo (marcador, correo); aquí solo los sitios de fuera
    const externo = /^https?:\/\//.test(href) && new URL(href).origin !== location.origin;
    if (!externo) return;
    ev.preventDefault();
    if (plugins.Browser && plugins.Browser.open) plugins.Browser.open({ url: href });
    else window.open(href, '_blank');
  });
})();
