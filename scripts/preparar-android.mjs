// Prepara el proyecto Android (después de "npx cap add android"). Se puede ejecutar varias veces.
// 1) Copia MainActivity.java (borde a borde en Android 15+)
// 2) Activa Google Sign-In en variables.gradle
// 3) Copia nativo/android/google-services.json (descárgalo de Firebase → app Android)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const android = path.join(raiz, 'android');
const ok = m => console.log('✔ ' + m), aviso = m => console.log('⚠ ' + m);

if (!fs.existsSync(android)) { console.error('✘ No existe la carpeta android/. Ejecuta primero:  npx cap add android'); process.exit(1); }

// 1. MainActivity
const destinoMain = path.join(android, 'app/src/main/java/com/neurocalma/app/MainActivity.java');
fs.mkdirSync(path.dirname(destinoMain), { recursive: true });
fs.copyFileSync(path.join(raiz, 'nativo/android/MainActivity.java'), destinoMain);
ok('MainActivity.java copiado');

// 2. variables.gradle
const vars = path.join(android, 'variables.gradle');
let texto = fs.readFileSync(vars, 'utf8');
if (!/rgcfaIncludeGoogle/.test(texto)) {
  texto = texto.replace(/ext\s*\{/, m => `${m}\n    rgcfaIncludeGoogle = true\n    androidxCredentialsVersion = '1.3.0'`);
  fs.writeFileSync(vars, texto);
  ok('Google Sign-In activado en variables.gradle');
} else ok('variables.gradle ya tenía Google Sign-In');

// 3. google-services.json
const gs = path.join(raiz, 'nativo/android/google-services.json');
if (fs.existsSync(gs)) {
  const datos = JSON.parse(fs.readFileSync(gs, 'utf8'));
  const paquetes = (datos.client || []).map(c => c.client_info?.android_client_info?.package_name);
  if (!paquetes.includes('com.neurocalma.app')) aviso('google-services.json no incluye com.neurocalma.app; revisa el nombre del paquete en Firebase.');
  const conHuella = (datos.client || []).some(c => (c.oauth_client || []).some(o => o.client_type === 1));
  if (!conHuella) aviso('google-services.json no tiene huella SHA-1: agrega tus SHA-1 en Firebase y vuelve a descargarlo (si no, Google falla en Android).');
  fs.copyFileSync(gs, path.join(android, 'app/google-services.json'));
  ok('google-services.json copiado');
} else {
  aviso('Falta nativo/android/google-services.json → el botón de Google no funcionará en Android hasta que lo agregues (ver guía).');
}

// 4. Versión de la app = versión de package.json (versionName 5.5.0 → versionCode 50500)
const pkg = JSON.parse(fs.readFileSync(path.join(raiz, 'package.json'), 'utf8'));
const [ma, mi, pa] = pkg.version.split('.').map(n => parseInt(n, 10) || 0);
const codigo = ma * 10000 + mi * 100 + pa;
const gradle = path.join(android, 'app/build.gradle');
if (fs.existsSync(gradle)) {
  let g = fs.readFileSync(gradle, 'utf8');
  g = g.replace(/versionCode\s+\d+/, `versionCode ${codigo}`).replace(/versionName\s+"[^"]*"/, `versionName "${pkg.version}"`);
  fs.writeFileSync(gradle, g);
  ok(`Versión ${pkg.version} (código ${codigo})`);
}

// 5. Privacidad y permisos en AndroidManifest.xml
const manifiesto = path.join(android, 'app/src/main/AndroidManifest.xml');
if (fs.existsSync(manifiesto)) {
  let m = fs.readFileSync(manifiesto, 'utf8');
  // Sin respaldo automático en la nube de Google: la app guarda datos sensibles en caché (Firestore offline)
  if (/android:allowBackup="true"/.test(m)) m = m.replace(/android:allowBackup="true"/, 'android:allowBackup="false" android:fullBackupContent="false"');
  else if (!/android:allowBackup=/.test(m)) m = m.replace(/<application\b/, '<application android:allowBackup="false" android:fullBackupContent="false"');
  const permisos = ['android.permission.INTERNET', 'android.permission.POST_NOTIFICATIONS', 'android.permission.VIBRATE', 'android.permission.RECEIVE_BOOT_COMPLETED'];
  for (const p of permisos) if (!m.includes(`"${p}"`)) m = m.replace(/<application\b/, `<uses-permission android:name="${p}" />\n    <application`);
  fs.writeFileSync(manifiesto, m);
  ok('AndroidManifest: sin respaldo automático; permisos de notificaciones y vibración');
}

// 6. Ícono pequeño de las notificaciones (silueta blanca, lo exige Android)
const drawable = path.join(android, 'app/src/main/res/drawable');
fs.mkdirSync(drawable, { recursive: true });
fs.writeFileSync(path.join(drawable, 'ic_stat_neurocalma.xml'),
`<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
  <path android:fillColor="#FFFFFFFF" android:pathData="M12,21.35l-1.45,-1.32C5.4,15.36 2,12.28 2,8.5 2,5.42 4.42,3 7.5,3c1.74,0 3.41,0.81 4.5,2.09C13.09,3.81 14.76,3 16.5,3 19.58,3 22,5.42 22,8.5c0,3.78 -3.4,6.86 -8.55,11.54L12,21.35z"/>
</vector>
`);
ok('Ícono de notificaciones');

// 7. Accesos directos (mantener presionado el ícono): Calma rápida, Registrar y Mis patrones
const xml = path.join(android, 'app/src/main/res/xml');
fs.mkdirSync(xml, { recursive: true });
const atajo = (id, corto, largo, url) => `  <shortcut android:shortcutId="${id}" android:enabled="true" android:icon="@mipmap/ic_launcher" android:shortcutShortLabel="@string/atajo_${id}" android:shortcutLongLabel="@string/atajo_${id}_largo">
    <intent android:action="android.intent.action.VIEW" android:targetPackage="com.neurocalma.app" android:targetClass="com.neurocalma.app.MainActivity" android:data="neurocalma://abrir/${url}" />
  </shortcut>`;
fs.writeFileSync(path.join(xml, 'shortcuts.xml'), `<?xml version="1.0" encoding="utf-8"?>
<shortcuts xmlns:android="http://schemas.android.com/apk/res/android">
${atajo('calma', 'Calma rápida', 'Calma rápida', 'calma.html')}
${atajo('registrar', 'Registrar', 'Registrar una situación', 'mi-espacio.html#registrar')}
${atajo('patrones', 'Mis patrones', 'Ver mis patrones', 'mi-espacio.html')}
</shortcuts>
`);
const strings = path.join(android, 'app/src/main/res/values/strings.xml');
if (fs.existsSync(strings)) {
  let s = fs.readFileSync(strings, 'utf8');
  const textos = { atajo_calma: 'Calma rápida', atajo_calma_largo: 'Calma rápida', atajo_registrar: 'Registrar', atajo_registrar_largo: 'Registrar una situación',
    atajo_patrones: 'Mis patrones', atajo_patrones_largo: 'Ver mis patrones' };
  for (const [k, v] of Object.entries(textos)) if (!s.includes(`name="${k}"`)) s = s.replace('</resources>', `    <string name="${k}">${v}</string>\n</resources>`);
  fs.writeFileSync(strings, s);
}
if (fs.existsSync(manifiesto)) {
  let m = fs.readFileSync(manifiesto, 'utf8');
  if (!m.includes('android.app.shortcuts')) {
    m = m.replace(/(<activity[^>]*MainActivity[^>]*>)/, `$1\n            <meta-data android:name="android.app.shortcuts" android:resource="@xml/shortcuts" />`);
  }
  // Enlaces neurocalma://abrir/... (los usan los accesos directos)
  if (!m.includes('android:scheme="neurocalma"')) {
    m = m.replace(/(<activity[^>]*MainActivity[^>]*>)/, `$1\n            <intent-filter>\n                <action android:name="android.intent.action.VIEW" />\n                <category android:name="android.intent.category.DEFAULT" />\n                <category android:name="android.intent.category.BROWSABLE" />\n                <data android:scheme="neurocalma" android:host="abrir" />\n            </intent-filter>`);
  }
  fs.writeFileSync(manifiesto, m);
  ok('Accesos directos: Calma rápida, Registrar y Mis patrones');
}
