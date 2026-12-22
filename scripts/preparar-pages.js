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

for (const file of fs.readdirSync(SITE_DIR).filter((f) => f.endsWith('.html'))) {
  const filePath = path.join(SITE_DIR, file);
  let html = fs.readFileSync(filePath, 'utf8')
    .replace(/((?:href|src)="\.\/(?:css|js)\/[\w-]+\.(?:css|js))"/g, `$1?v=${version}"`);
  // La 404 también se sirve en rutas anidadas inexistentes.
  if (file === '404.html') html = html.replace('<head>', '<head>\n  <base href="/">');
  fs.writeFileSync(filePath, html);
}
for (const file of fs.readdirSync(path.join(SITE_DIR, 'js'))) {
  const filePath = path.join(SITE_DIR, 'js', file);
  fs.writeFileSync(filePath, fs.readFileSync(filePath, 'utf8').replace(/(from '\.\/[\w-]+\.js)'/g, `$1?v=${version}'`));
}
console.log(`✓ Portal listo en _site/ (versión ${version})`);
