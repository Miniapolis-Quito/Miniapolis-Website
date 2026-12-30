#!/usr/bin/env node
/**
 * Publica el portal de Racing Hobbies y Sim Racing Ecuador: copia portal/ a
 * _site/. Las rutas del portal ya son relativas, así que sirve igual en la raíz
 * del dominio (Cloudflare Pages) que en un subdirectorio (GitHub Pages).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORTAL_DIR = path.join(ROOT_DIR, 'portal');
const SITE_DIR = path.join(ROOT_DIR, '_site');

fs.rmSync(SITE_DIR, { recursive: true, force: true });
fs.cpSync(PORTAL_DIR, SITE_DIR, { recursive: true, filter: (src) => path.basename(src) !== '.DS_Store' });
fs.writeFileSync(path.join(SITE_DIR, '.nojekyll'), '');

// Estilos y módulos cambian de URL con cada publicación: así una visita
// repetida nunca mezcla HTML nuevo con código viejo guardado en el navegador.
const hash = createHash('sha256');
for (const dir of ['css', 'js']) {
  for (const file of fs.readdirSync(path.join(PORTAL_DIR, dir)).sort()) {
    hash.update(file).update('\0').update(fs.readFileSync(path.join(PORTAL_DIR, dir, file))).update('\0');
  }
}
const version = hash.digest('hex').slice(0, 12);

// El navegador y los buscadores pueden conservar el icono por su ruta. Cada
// imagen tiene una URL propia mientras sus bytes no cambien. La copia inicial
// mantiene los nombres anteriores para marcadores y clientes ya instalados.
const huella = (datos) => createHash('sha256').update(datos).digest('hex').slice(0, 12);
const rutas = new Map();
function publicarImagen(origen, nombre) {
  const datos = fs.readFileSync(path.join(PORTAL_DIR, origen));
  const destino = `${nombre}-${huella(datos)}${path.extname(origen)}`;
  fs.writeFileSync(path.join(SITE_DIR, destino), datos);
  rutas.set(`/${origen}`, `/${destino}`);
}
for (const archivo of fs.readdirSync(PORTAL_DIR).filter((f) => f.endsWith('.png'))) {
  publicarImagen(archivo, `rh-simracing-${path.basename(archivo, '.png')}`);
}
publicarImagen('og.jpg', 'img/compartir/racing-hobbies-simracing');
for (const foto of fs.readdirSync(path.join(PORTAL_DIR, 'img/compartir')).filter((f) => f.endsWith('.jpg'))) {
  publicarImagen(`img/compartir/${foto}`, `img/compartir/${path.basename(foto, '.jpg')}`);
}
function actualizarRutas(texto) {
  for (const [original, nueva] of rutas) texto = texto.replaceAll(original, nueva);
  return texto;
}
const manifiesto = path.join(SITE_DIR, 'manifest.webmanifest');
const contenido = actualizarRutas(fs.readFileSync(manifiesto, 'utf8'));
fs.writeFileSync(manifiesto, contenido);
rutas.set('/manifest.webmanifest', `/manifest.webmanifest?v=${huella(contenido)}`);
const mapa = path.join(SITE_DIR, 'sitemap.xml');
fs.writeFileSync(mapa, actualizarRutas(fs.readFileSync(mapa, 'utf8')));

for (const file of fs.readdirSync(SITE_DIR).filter((f) => f.endsWith('.html'))) {
  const filePath = path.join(SITE_DIR, file);
  let html = actualizarRutas(fs.readFileSync(filePath, 'utf8'))
    .replace(/((?:href|src)="\.\/(?:css|js)\/[\w-]+\.(?:css|js))"/g, `$1?v=${version}"`);
  // La 404 también se sirve en rutas anidadas inexistentes.
  if (file === '404.html') html = html.replace('<head>', '<head>\n  <base href="/">');
  fs.writeFileSync(filePath, html);
}
for (const file of fs.readdirSync(path.join(SITE_DIR, 'js'))) {
  const filePath = path.join(SITE_DIR, 'js', file);
  fs.writeFileSync(filePath, fs.readFileSync(filePath, 'utf8').replace(/((?:from|import) '\.\/[\w-]+\.js)'/g, `$1?v=${version}'`));
}
console.log(`✓ Portal listo en _site/ (versión ${version})`);
