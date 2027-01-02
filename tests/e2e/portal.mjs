/**
 * El portal publicado, abierto en un navegador de verdad.
 *
 * Construye `_site/`, lo sirve con sus propias cabeceras (la política de
 * seguridad incluida) y comprueba en escritorio y en teléfono lo que ninguna
 * prueba estática ve: que no salte ningún error, que nada empuje la página de
 * lado, que la maqueta se dibuje y que se pueda conducir. Ver el README.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cargarNavegador } from './navegador.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const SITIO = join(RAIZ, '_site');
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

execFileSync(process.execPath, ['scripts/preparar-pages.js'], { cwd: RAIZ });
const csp = /^\s+Content-Security-Policy:\s*(.+)$/m.exec(readFileSync(join(SITIO, '_headers'), 'utf8'))[1].replace(/;?\s*upgrade-insecure-requests/, '');
const servidor = createServer((pet, res) => {
  const ruta = normalize(decodeURIComponent(new URL(pet.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let archivo = join(SITIO, ruta.endsWith('/') ? `${ruta}index.html` : ruta);
  if (!extname(archivo)) archivo += '.html';
  const esta = existsSync(archivo);
  if (!esta) archivo = join(SITIO, '404.html');
  res.writeHead(esta ? 200 : 404, { 'content-type': TIPOS[extname(archivo)] || 'text/plain', 'content-security-policy': csp });
  res.end(readFileSync(archivo));
});
await new Promise((listo) => { servidor.listen(0, '127.0.0.1', listo); });
const B = `http://127.0.0.1:${servidor.address().port}`;

const chromium = await cargarNavegador();
const navegador = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--enable-unsafe-swiftshader'] });
const paginas = readdirSync(SITIO).filter((f) => f.endsWith('.html')).map((f) => (f === 'index.html' ? '/' : `/${f.replace('.html', '')}`));
const FORMATOS = [
  ['escritorio', { viewport: { width: 1280, height: 720 } }],
  ['teléfono', { viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true }],
  ['teléfono pequeño', { viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true }],
];
let fallos = 0;
async function comprobar(nombre, prueba) {
  try { await prueba(); console.log(`  ✓ ${nombre}`); } catch (error) { fallos += 1; console.error(`  ✗ ${nombre}\n    ${error.message}`); }
}

try {
  for (const [formato, opciones] of FORMATOS) {
    console.log(formato);
    const contexto = await navegador.newContext(opciones);
    const pagina = await contexto.newPage(); const errores = [];
    pagina.on('pageerror', (e) => errores.push(e.message));
    pagina.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    pagina.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/404')) errores.push(`${r.status()} ${r.url()}`); });
    for (const ruta of paginas) {
      await comprobar(ruta, async () => {
        errores.length = 0;
        await pagina.goto(B + ruta, { waitUntil: 'load' });
        await pagina.waitForTimeout(250);
        const [ancho, visible, h1] = await pagina.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth, document.querySelectorAll('h1').length]);
        assert.ok(ancho <= visible, `se desborda de lado: ${ancho} px en ${visible}`);
        assert.equal(h1, 1, 'debe tener un solo h1');
        const tapado = await pagina.evaluate(() => {
          const [aviso, titulo] = ['.consentimiento', 'h1'].map((q) => document.querySelector(q)?.getBoundingClientRect());
          return Boolean(aviso?.height && aviso.top < titulo.bottom && aviso.bottom > titulo.top && aviso.left < titulo.right && aviso.right > titulo.left);
        });
        assert.equal(tapado, false, 'el aviso de cookies tapa el título');
        assert.deepEqual(errores, []);
      });
    }
    if (formato !== 'teléfono pequeño') {
      await comprobar('la maqueta se dibuja, avanza y se puede conducir', async () => {
        errores.length = 0;
        await pagina.goto(B, { waitUntil: 'load' });
        // El aviso de cookies espera al primer desplazamiento.
        await pagina.evaluate(() => window.scrollTo(0, window.innerHeight));
        await pagina.getByRole('button', { name: 'Rechazar' }).click();
        const conducir = pagina.getByRole('button', { name: /^Conducir/ }).first();
        await conducir.waitFor({ state: 'visible', timeout: 30_000 });
        await conducir.click();
        const reloj = pagina.getByText(/^\d:\d\d\.\d$/).first();
        await reloj.waitFor({ state: 'visible', timeout: 15_000 });
        await pagina.keyboard.down('ArrowUp');
        await pagina.waitForFunction(() => [...document.querySelectorAll('*')].some((e) => !e.children.length && /^\d:\d\d\.\d$/.test(e.textContent) && e.textContent !== '0:00.0'), null, { timeout: 15_000 });
        await pagina.keyboard.up('ArrowUp');
        await pagina.getByRole('button', { name: 'Salir' }).click();
        await reloj.waitFor({ state: 'hidden', timeout: 10_000 });
        assert.deepEqual(errores, []);
      });
    }
    await contexto.close();
  }
} finally {
  await navegador.close(); servidor.close();
}
if (fallos) { console.error(`\n${fallos} comprobaciones fallaron.`); process.exitCode = 1; } else console.log('\nEl portal funciona en el navegador.');
