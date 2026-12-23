import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const leer = (ruta) => fs.readFileSync(ruta, 'utf8');
const paginas = fs.readdirSync('public').filter((f) => f.endsWith('.html'));

/** Directivas de una política: { 'script-src': ["'self'", ...], ... }. */
function directivas(politica) {
  const mapa = {};
  for (const parte of politica.split(';').map((p) => p.trim()).filter(Boolean)) {
    const [nombre, ...fuentes] = parte.split(/\s+/);
    mapa[nombre] = fuentes;
  }
  return mapa;
}

/** ¿Alguna fuente de la lista admite este origen? Entiende «https://*.dominio». */
function admite(fuentes, origen) {
  const url = new URL(origen);
  return fuentes.some((fuente) => {
    if (fuente === `${url.protocol}//${url.host}`) return true;
    const comodin = fuente.match(/^https:\/\/\*\.(.+)$/);
    return Boolean(comodin) && url.protocol === 'https:' && url.hostname.endsWith(`.${comodin[1]}`);
  });
}

// La política del sitio estático (Cloudflare Pages) se lee de public/_headers;
// la del servidor Express, del middleware. Las dos protegen las mismas páginas.
const bloqueGeneral = leer('public/_headers').split(/\n(?=\S)/).find((b) => b.startsWith('/*\n'));
const cspEstatica = bloqueGeneral.match(/^\s+Content-Security-Policy:\s*(.+)$/m)?.[1];
const cspServidor = leer('src/middleware/security.js')
  .match(/const CSP = \[([\s\S]*?)\]\.join/)[1]
  .match(/(["'])(.*?)\1,/g)
  .map((linea) => linea.slice(1, -2))
  .join('; ');

test('el sitio estático publica una política de seguridad de contenido', () => {
  assert.ok(cspEstatica, 'public/_headers debe declarar Content-Security-Policy para todas las rutas');
  const estatica = directivas(cspEstatica);
  for (const nombre of ['script-src', 'style-src']) {
    assert.ok(!estatica[nombre].some((f) => /unsafe-(inline|eval)|^\*$|^https?:$/.test(f)), `${nombre} no admite código en línea ni cualquier origen`);
  }
  for (const nombre of ['object-src', 'frame-ancestors']) {
    assert.deepEqual(estatica[nombre], ["'none'"]);
  }
});

test('la política estática es la del servidor más lo que exige la medición con consentimiento', () => {
  const estatica = directivas(cspEstatica);
  const servidor = directivas(cspServidor);
  assert.deepEqual(Object.keys(estatica).sort(), Object.keys(servidor).sort(), 'las dos políticas cubren las mismas directivas');
  const permitidosDeMas = /^https:\/\/(\*\.google-analytics\.com|\*\.analytics\.google\.com|\*\.googletagmanager\.com|racinghobbiesec\.com)$/;
  for (const [nombre, fuentes] of Object.entries(estatica)) {
    for (const fuente of servidor[nombre]) assert.ok(fuentes.includes(fuente), `${nombre} perdió ${fuente}`);
    for (const fuente of fuentes.filter((f) => !servidor[nombre].includes(f))) {
      assert.match(fuente, permitidosDeMas, `${nombre} añade un origen no previsto: ${fuente}`);
    }
  }
  // El script de Google Analytics solo se carga tras aceptar las cookies, pero
  // entonces debe poder cargarse.
  const gtag = leer('public/js/medicion.js').match(/script\.src = `(https:\/\/[^/`]+)/)[1];
  assert.ok(admite(estatica['script-src'], gtag), `script-src debe admitir ${gtag}`);
  assert.ok(admite(estatica['connect-src'], 'https://region1.google-analytics.com'));
});

test('cada marco incrustado en una página pública está admitido por frame-src', () => {
  const fuentes = directivas(cspEstatica)['frame-src'];
  for (const pagina of paginas) {
    for (const [, src] of leer(`public/${pagina}`).matchAll(/<iframe\b[^>]*\ssrc="([^"]+)"/g)) {
      assert.ok(admite(fuentes, new URL(src.replaceAll('&amp;', '&')).origin), `${pagina}: frame-src no admite ${src}`);
    }
  }
});

test('la publicación estática convierte también las rutas de cada srcset', () => {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'miniapolis-pages-srcset-'));
  try {
    fs.mkdirSync(path.join(raiz, 'scripts'));
    for (const archivo of ['scripts/preparar-pages-miniapolis.js', 'scripts/generar-seo.js', 'site.config.js']) {
      fs.copyFileSync(archivo, path.join(raiz, archivo));
    }
    fs.writeFileSync(path.join(raiz, 'package.json'), '{"type":"module"}');
    // Las imágenes, fuentes y librerías no hacen falta para comprobar rutas.
    fs.cpSync('public', path.join(raiz, 'public'), {
      recursive: true,
      filter: (origen) => !/[/\\]public[/\\](images|fonts|vendor)([/\\]|$)/.test(origen),
    });
    execFileSync(process.execPath, ['scripts/preparar-pages-miniapolis.js'], { cwd: raiz, stdio: 'pipe' });
    assert.ok(fs.existsSync(path.join(raiz, '_site/_headers')), 'las cabeceras viajan con la publicación');
    for (const pagina of paginas) {
      const html = leer(path.join(raiz, '_site', pagina));
      for (const [, valor] of html.matchAll(/\b(?:srcset|imagesrcset)="([^"]*)"/g)) {
        for (const candidato of valor.split(',').map((c) => c.trim().split(/\s+/)[0])) {
          assert.doesNotMatch(candidato, /^\/(?!\/)/, `${pagina}: ${candidato} sigue siendo absoluto`);
        }
      }
    }
  } finally {
    fs.rmSync(raiz, { recursive: true, force: true });
  }
});

test('las imágenes con srcset declaran sizes y cada variante existe', () => {
  for (const pagina of paginas) {
    for (const [etiqueta] of leer(`public/${pagina}`).matchAll(/<img\b[^>]*>/g)) {
      const srcset = etiqueta.match(/\ssrcset="([^"]*)"/)?.[1];
      const tieneSizes = /\ssizes="[^"]+"/.test(etiqueta);
      if (!srcset) {
        // sizes sin srcset no elige nada: el navegador baja siempre la grande.
        assert.ok(!tieneSizes, `${pagina}: sizes sin srcset en ${etiqueta.slice(0, 90)}…`);
        continue;
      }
      assert.ok(tieneSizes, `${pagina}: falta sizes en ${etiqueta.slice(0, 90)}…`);
      for (const candidato of srcset.split(',').map((c) => c.trim().split(/\s+/)[0])) {
        const ruta = path.join('public', candidato.replace(/^\.?\//, ''));
        assert.ok(fs.existsSync(ruta), `${pagina}: no existe ${candidato}`);
      }
    }
  }
});
