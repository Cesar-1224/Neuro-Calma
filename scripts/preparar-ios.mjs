// Prepara el proyecto iOS (después de "npx cap add ios"). Se puede ejecutar varias veces.
// 1) Copia nativo/ios/GoogleService-Info.plist (descárgalo de Firebase → app iOS)
// 2) Agrega el esquema de URL de Google (REVERSED_CLIENT_ID) a Info.plist
// 3) Declara que solo usa cifrado estándar (evita una pregunta en cada envío a Apple)
// 4) Crea App.entitlements con «Sign in with Apple»
// 5) Si hay Ruby + gema xcodeproj (Mac / Codemagic), registra el plist y los entitlements en el proyecto de Xcode
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const app = path.join(raiz, 'ios/App/App');
const ok = m => console.log('✔ ' + m), aviso = m => console.log('⚠ ' + m);
if (!fs.existsSync(app)) { console.error('✘ No existe ios/App/App. Ejecuta primero:  npx cap add ios'); process.exit(1); }

const leerClave = (plist, clave) => {
  const m = plist.match(new RegExp(`<key>${clave}</key>\\s*<string>([^<]+)</string>`));
  return m ? m[1] : null;
};

// 1. GoogleService-Info.plist
const origen = path.join(raiz, 'nativo/ios/GoogleService-Info.plist');
let reversed = null;
if (fs.existsSync(origen)) {
  const plist = fs.readFileSync(origen, 'utf8');
  reversed = leerClave(plist, 'REVERSED_CLIENT_ID');
  const bundle = leerClave(plist, 'BUNDLE_ID');
  if (bundle && bundle !== 'com.neurocalma.app') aviso(`GoogleService-Info.plist es para ${bundle}, no para com.neurocalma.app.`);
  if (!reversed) aviso('GoogleService-Info.plist no tiene REVERSED_CLIENT_ID: activa Google en Firebase Authentication y vuelve a descargarlo.');
  fs.copyFileSync(origen, path.join(app, 'GoogleService-Info.plist'));
  ok('GoogleService-Info.plist copiado');
} else {
  aviso('Falta nativo/ios/GoogleService-Info.plist → Google y Apple no funcionarán en iPhone hasta que lo agregues (ver guía).');
}

// 2 y 3. Info.plist
const infoRuta = path.join(app, 'Info.plist');
let info = fs.readFileSync(infoRuta, 'utf8');
const cierre = /<\/dict>\s*<\/plist>\s*$/;
if (reversed && !info.includes(reversed)) {
  if (info.includes('<key>CFBundleURLTypes</key>')) {
    info = info.replace(/(<key>CFBundleURLSchemes<\/key>\s*<array>)/, `$1\n\t\t\t\t<string>${reversed}</string>`);
  } else {
    info = info.replace(cierre, `\t<key>CFBundleURLTypes</key>\n\t<array>\n\t\t<dict>\n\t\t\t<key>CFBundleURLSchemes</key>\n\t\t\t<array>\n\t\t\t\t<string>${reversed}</string>\n\t\t\t</array>\n\t\t</dict>\n\t</array>\n</dict>\n</plist>\n`);
  }
  ok('Esquema de URL de Google agregado a Info.plist');
}
if (!info.includes('ITSAppUsesNonExemptEncryption')) {
  info = info.replace(cierre, `\t<key>ITSAppUsesNonExemptEncryption</key>\n\t<false/>\n</dict>\n</plist>\n`);
  ok('Declaración de cifrado agregada a Info.plist');
}
fs.writeFileSync(infoRuta, info);

// 4. Entitlements (Sign in with Apple)
const ent = path.join(app, 'App.entitlements');
if (!fs.existsSync(ent)) {
  fs.writeFileSync(ent, `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
\t<key>com.apple.developer.applesignin</key>
\t<array>
\t\t<string>Default</string>
\t</array>
</dict>
</plist>
`);
  ok('App.entitlements creado (Sign in with Apple)');
}

// 5. Registrar en el proyecto de Xcode
try {
  execFileSync('ruby', [path.join(raiz, 'scripts/ios-xcode.rb'), path.join(raiz, 'ios/App/App.xcodeproj')], { stdio: 'inherit' });
} catch (e) {
  aviso('No se pudo registrar automáticamente en Xcode (falta Ruby o la gema xcodeproj).');
  aviso('Hazlo en Xcode: arrastra GoogleService-Info.plist a la carpeta App (marca «Copy items» y el target App)');
  aviso('y en Signing & Capabilities → + Capability → Sign in with Apple.');
}
