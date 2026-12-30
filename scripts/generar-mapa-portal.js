/** Mapa de las páginas canónicas y sus imágenes, incluidas las del test interactivo. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { measurement } from '../portal/js/medicion-config.js';
import { PRODUCTOS } from '../portal/js/test.js';

const portal = fileURLToPath(new URL('../portal/', import.meta.url));
const xml = (texto) => texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function entrada({ path: ruta, title }) {
  const html = fs.readFileSync(path.join(portal, ruta === '/' ? 'index.html' : ruta + '.html'), 'utf8');
  const url = new URL(ruta, measurement.url).href;
  const grafo = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const pagina = grafo.find((n) => ['WebPage', 'CollectionPage'].includes(n['@type']));
  if (pagina?.url !== url || pagina.name !== title || !html.includes(`rel="canonical" href="${url}"`) || /name="robots" content="[^"]*noindex/i.test(html)) {
    throw new Error(`Revisar dirección canónica, título o indexación de ${ruta}`);
  }
  const fotos = new Set();
  const incluir = (src) => {
    const imagen = new URL(src, url);
    if (imagen.origin !== new URL(measurement.url).origin || !fs.existsSync(path.join(portal, imagen.pathname))) {
      throw new Error(`${ruta} apunta a una imagen que falta en el portal: ${src}`);
    }
    fotos.add(imagen.href);
  };
  if (pagina.primaryImageOfPage) incluir(pagina.primaryImageOfPage.url);
  if (ruta === '/') {
    incluir(grafo.find((n) => n['@type'] === 'Organization').logo.url);
    for (const producto of Object.values(PRODUCTOS)) incluir(producto.foto);
  }
  // Las fotos decorativas (alt vacío) y los iconos de pestaña no describen el contenido.
  for (const [img] of html.matchAll(/<img\b[^>]+>/g)) {
    const src = img.match(/\ssrc="([^"]+)"/)?.[1];
    if (src && /\salt="[^"]+"/.test(img)) incluir(src);
  }
  const lineas = ['  <url>', `    <loc>${xml(url)}</loc>`];
  if (pagina.dateModified) lineas.push(`    <lastmod>${xml(pagina.dateModified)}</lastmod>`);
  for (const foto of fotos) lineas.push(`    <image:image><image:loc>${xml(foto)}</image:loc></image:image>`);
  return [...lineas, '  </url>'].join('\n');
}

export function generarMapa() {
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...measurement.pages.map(entrada), '</urlset>', '',
  ].join('\n');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const mapa = generarMapa();
  fs.writeFileSync(path.join(portal, 'sitemap.xml'), mapa);
  console.log(`Mapa del portal actualizado con ${measurement.pages.length} páginas y ${new Set(mapa.match(/<image:loc>[^<]+/g)).size} imágenes distintas.`);
}
