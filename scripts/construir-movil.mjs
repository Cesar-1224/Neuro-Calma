// Construye la carpeta www/ para las apps Android e iOS (Capacitor).
//  1) Copia public/ → www/
//  2) Copia el SDK de Firebase desde node_modules (en lugar de descargarlo de internet):
//     así la app abre y funciona SIN CONEXIÓN desde el primer arranque.
//  3) Reescribe los import de https://www.gstatic.com/firebasejs/… para que apunten a www/vendor/firebase/
//  4) Escribe www/version.json
// La web (firebase deploy) sigue usando public/ tal cual, con el SDK desde el CDN.
// Uso:  node scripts/construir-movil.mjs      (lo llaman  npm run android / npm run ios / npm run sync)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = process.env.NC_RAIZ ? path.resolve(process.env.NC_RAIZ) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const origen = path.join(raiz, 'public');
const destino = path.join(raiz, 'www');
const vendor = path.join(destino, 'vendor', 'firebase');
const modulos = path.join(raiz, 'node_modules', 'firebase');
const CDN = /https:\/\/www\.gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z-]+\.js)/g;
const ok = m => console.log('✔ ' + m), aviso = m => console.log('⚠ ' + m);

if (!fs.existsSync(origen)) { console.error('✘ No encuentro public/'); process.exit(1); }

// 1. copiar public → www (limpio)
fs.rmSync(destino, { recursive: true, force: true });
fs.cpSync(origen, destino, { recursive: true });
ok('public/ copiado a www/');

// 2 y 3. Firebase local
const archivosJs = [];
const recorrer = dir => { for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
  const p = path.join(dir, f.name);
  if (f.isDirectory()) { if (p !== path.join(destino, 'vendor')) recorrer(p); } else if (/\.(m?js|html)$/.test(f.name)) archivosJs.push(p);
} };
recorrer(destino);

const necesarios = new Set();
for (const f of archivosJs) for (const m of fs.readFileSync(f, 'utf8').matchAll(CDN)) necesarios.add(m[1]);

const version = fs.existsSync(path.join(modulos, 'package.json')) ? JSON.parse(fs.readFileSync(path.join(modulos, 'package.json'), 'utf8')).version : null;
let local = !!version;
if (!version) aviso('No está instalado el paquete firebase (npm install). La app usará el SDK desde internet.');

if (local) {
  fs.mkdirSync(vendor, { recursive: true });
  const pendientes = [...necesarios];
  const copiados = new Set();
  while (pendientes.length) {
    const nombre = pendientes.shift();
    if (copiados.has(nombre)) continue;
    const fuente = path.join(modulos, nombre);
    if (!fs.existsSync(fuente)) { aviso(`No encontré node_modules/firebase/${nombre}. La app usará el SDK desde internet.`); local = false; break; }
    let codigo = fs.readFileSync(fuente, 'utf8');
    for (const m of codigo.matchAll(CDN)) if (!copiados.has(m[1])) pendientes.push(m[1]);   // p. ej. auth importa app
    codigo = codigo.replace(CDN, './$1').replace(/\/\/# sourceMappingURL=.*$/m, '');
    fs.writeFileSync(path.join(vendor, nombre), codigo);
    copiados.add(nombre);
  }
  if (local) {
    for (const f of archivosJs) {
      const texto = fs.readFileSync(f, 'utf8');
      if (!CDN.test(texto)) continue;
      CDN.lastIndex = 0;
      const rel = path.relative(path.dirname(f), vendor).split(path.sep).join('/');
      fs.writeFileSync(f, texto.replace(CDN, `${rel}/$1`));
    }
    ok(`Firebase ${version} incluido en la app (${[...copiados].join(', ')}): funciona sin conexión desde el primer arranque`);
  } else {
    fs.rmSync(path.join(destino, 'vendor'), { recursive: true, force: true });
  }
}

// 4. versión
const pkg = JSON.parse(fs.readFileSync(path.join(raiz, 'package.json'), 'utf8'));
fs.writeFileSync(path.join(destino, 'version.json'), JSON.stringify({ version: pkg.version, firebase: local ? version : 'cdn', construido: new Date().toISOString() }, null, 1));
ok(`www/ lista (NeuroCalma ${pkg.version})`);
