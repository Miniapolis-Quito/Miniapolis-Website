import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PRODUCTOS, preguntas, recomendar, formatoPrecio } from '../portal/js/test.js';
import { measurement } from '../portal/js/medicion-config.js';
import { generarMapa } from '../scripts/generar-mapa-portal.js';
import { calificar, salida, avanzar, volver, hueco, banderines, brujula, formatoTiempo } from '../portal/js/conducir.js';
import { MUESTRAS, enRuta, tramo, GUION, altura, relieve, cercania, ANCHO, TABLERO, TIENDA_RH, TIENDA_SR } from '../portal/js/avenida.js';
import { PIEZAS, GUION_REPISA } from '../portal/js/vitrina.js';
import { ciudad, enRocas, OBSTACULOS, RUEDA } from '../portal/js/maqueta-malla.js';

const leer = (f) => fs.readFileSync(f, 'utf8');
const guias = ['hobbies-quito', 'radio-control-o-simulador', 'precios', 'regalos-para-amantes-de-los-autos', 'marcas', 'guias', 'juego-de-autos-3d'];
const paginas = ['index.html', 'privacidad.html', '404.html', ...guias.map((g) => `${g}.html`)];

test('el portal ofrece las dos tiendas en la primera pantalla', () => {
  const portada = leer('portal/index.html').split('class="portada"')[1].split('</section>')[0];
  assert.match(portada, /href="https:\/\/racinghobbies\.net\/"/);
  assert.match(portada, /href="https:\/\/simracingec\.com\/"/);
});

test('las dos tiendas comparten local: una sola dirección y un solo punto en el mapa', () => {
  const html = leer('portal/index.html');
  const direcciones = [...html.matchAll(/"streetAddress":"([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(direcciones, Array(3).fill('Av. Eloy Alfaro N40-413 y Granados'), 'las dos tiendas y la marca que las reúne');
  const visibles = [...html.matchAll(/<dt>Dirección<\/dt><dd>([^<]+)</g)].map((m) => m[1]);
  const mapas = [...html.matchAll(/href="(https:\/\/maps[^"]+)"/g)].map((m) => m[1]);
  for (const lista of [visibles, mapas]) assert.equal(lista.length, 1, 'la dirección se dice una vez, debajo de las dos tiendas');
  assert.doesNotMatch(html, /class="numero">N40/, 'el número de la calle no es el titular de ninguna tienda');
  for (const f of ['index.html', 'privacidad.html', '404.html', 'js/maqueta.js']) assert.doesNotMatch(leer(`portal/${f}`), /40-348/, f);
  assert.ok(Math.abs(TIENDA_RH.x - TIENDA_SR.x) <= 15 && TIENDA_RH.z === TIENDA_SR.z, 'en la maqueta son un solo edificio');
});

test('las dos tiendas publican los mismos teléfonos, sin variantes', () => {
  const html = leer('portal/index.html');
  assert.equal(html.match(/<a href="tel:\+59323341561">02 334 1561<\/a>/g).length, 2);
  assert.equal(html.match(/"telephone":\["\+593989019836","\+59323341561"\]/g).length, 3);
  for (const p of paginas) {
    for (const [, tel] of leer(`portal/${p}`).matchAll(/href="tel:([^"]+)"/g)) assert.ok(['+593989019836', '+59323341561'].includes(tel), `${p}: ${tel}`);
  }
});

test('cada recurso local, ancla e identificador del portal existe', () => {
  for (const pagina of paginas) {
    const html = leer(`portal/${pagina}`);
    for (const [, ruta] of html.matchAll(/(?:src|href)="\.\/([^"#?]+)/g)) {
      assert.ok(fs.existsSync(`portal/${ruta}`) || fs.existsSync(`portal/${ruta}.html`), `${pagina}: falta ${ruta}`);
    }
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${pagina}: identificadores repetidos`);
    for (const [, ancla] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(ancla), `${pagina}: ancla #${ancla}`);
    assert.match(html, /<title>[^<]*Racing Hobbies X SimRacing Ecuador/, `${pagina}: falta el nombre del sitio`);
    assert.doesNotMatch(html, /Saira|Sora/, `${pagina}: tipografía de la identidad anterior`);
    const portada = leer('portal/index.html');
    for (const [, ancla] of html.matchAll(/href="\.\/#([^"]+)"/g)) assert.ok(portada.includes(` id="${ancla}"`), `${pagina}: la portada no tiene #${ancla}`);
    for (const [, id] of html.matchAll(/aria-labelledby="([^"]+)"/g)) assert.ok(ids.includes(id), `${pagina}: ${id}`);
    assert.doesNotMatch(html, /\sstyle="/, `${pagina}: la CSP no admite estilos en línea`);
    assert.doesNotMatch(html, /\son[a-z]+="/, `${pagina}: la CSP no admite manejadores en línea`);
    assert.doesNotMatch(html, /Mini[aá]polis/i, `${pagina}: la pista ya no existe`);
  }
  for (const [, url] of leer('portal/css/portal.css').matchAll(/url\('(\.\.\/[^']+)'\)/g)) {
    assert.ok(fs.existsSync(path.join('portal/css', url)), url);
  }
});

const enlacesIconos = (html) => html.match(/<link rel="(?:icon|apple-touch-icon|manifest)"[^>]*>/g);

test('todas las páginas ofrecen los mismos iconos de pestaña, de Apple y del manifiesto', () => {
  const enlaces = enlacesIconos(leer('portal/index.html'));
  for (const p of fs.readdirSync('portal').filter((f) => f.endsWith('.html'))) {
    assert.deepEqual(enlacesIconos(leer(`portal/${p}`)), enlaces, p);
  }
  assert.ok(enlaces.includes('<link rel="manifest" href="./manifest.webmanifest">'));
  const comprobarPng = (src, sizes) => {
    const png = fs.readFileSync(path.join('portal', src));
    assert.equal(png.toString('ascii', 1, 4), 'PNG', src);
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes, src);
  };
  const iconos = enlaces.filter((e) => e.includes('sizes='));
  assert.deepEqual(iconos.map((e) => e.match(/sizes="(.+?)"/)[1]), ['192x192', '64x64', '32x32', '16x16', '180x180']);
  assert.match(iconos.at(-1), /rel="apple-touch-icon"/);
  for (const e of iconos) comprobarPng(e.match(/href="(.+?)"/)[1], e.match(/sizes="(.+?)"/)[1]);
  const { icons } = JSON.parse(leer('portal/manifest.webmanifest'));
  assert.deepEqual(icons.map((i) => i.sizes), ['64x64', '192x192', '512x512']);
  for (const { src, sizes } of icons) comprobarPng(src, sizes);
});

test('los enlaces antiguos a la marca y a la foto de la pista llevan a imágenes del portal', () => {
  const reglas = leer('portal/_redirects');
  for (const url of ['/favicon.svg', '/images/miniapolis-icono-192.png', '/images/miniapolis-icono-512.png',
    '/images/miniapolis-logo-oficial-400.webp', '/images/miniapolis-logo-oficial.webp', '/images/pista/miniapolis-track-wide.webp']) {
    const regla = reglas.split('\n').find((r) => r.startsWith(`${url} `));
    assert.match(regla, / \/[\w/-]+\.(?:png|jpg) 301$/, url);
    assert.ok(fs.existsSync(`portal${regla.split(' ')[1]}`), regla);
  }
});

test('cada página pública tiene su propia ficha para buscadores y nadie queda huérfano', () => {
  const texto = (s) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  const mapa = leer('portal/sitemap.xml'); const vistos = new Set();
  const publicas = ['', ...guias, 'privacidad'];
  assert.deepEqual([...mapa.matchAll(/<loc>([^<]+)</g)].map((m) => m[1]), publicas.map((p) => `https://racinghobbiesec.com/${p}`));
  for (const [, foto] of mapa.matchAll(/<image:loc>https:\/\/racinghobbiesec\.com\/([^<]+)</g)) assert.ok(fs.existsSync(`portal/${foto}`), foto);
  assert.deepEqual(measurement.pages.map((p) => p.path.slice(1)), publicas);
  for (const p of publicas) {
    const html = leer(`portal/${p || 'index'}.html`);
    const titulo = html.match(/<title>([^<]+)/)[1]; const descripcion = html.match(/name="description" content="([^"]+)/)[1];
    for (const v of [titulo, descripcion]) { assert.ok(!vistos.has(v), `${p}: repetido «${v}»`); vistos.add(v); }
    assert.ok(titulo.length <= 70, `${p}: título de ${titulo.length}`);
    assert.ok(descripcion.length <= 160, `${p}: descripción de ${descripcion.length}`);
    assert.equal(measurement.pages.find((m) => m.path === `/${p}`).title, titulo);
    assert.ok(html.includes(`rel="canonical" href="https://racinghobbiesec.com/${p}"`), p);
    assert.equal(html.match(/<h1[\s>]/g).length, 1, p);
    for (const img of html.match(/<img [^>]+>/g) || []) assert.match(img, / alt="/, `${p}: ${img}`);
    if (p === 'privacidad') continue;
    if (p) {
      const foto = `img/compartir/${p}.jpg`; const jpg = fs.readFileSync(`portal/${foto}`);
      assert.ok(html.includes(`property="og:image" content="https://racinghobbiesec.com/${foto}"`), `${p}: imagen propia al compartir`);
      assert.ok(jpg.length < 300_000, `${foto}: WhatsApp no muestra imágenes pesadas`);
    }
    const { '@graph': grafo } = JSON.parse(html.match(/ld\+json">(.*?)<\/script>/)[1]);
    const preguntas = grafo.find((n) => n['@type'] === 'FAQPage').mainEntity.map((q) => [q.name, q.acceptedAnswer.text]);
    const visibles = [...html.matchAll(/<summary>(.*?)<\/summary><p>(.*?)<\/p>/g)].map((m) => [texto(m[1]), texto(m[2])]);
    assert.deepEqual(preguntas, visibles, `${p}: las preguntas marcadas son las que se ven`);
  }
  const portada = leer('portal/index.html');
  for (const g of guias) assert.ok(portada.includes(`href="./${g}"`) && leer('portal/llms.txt').includes(`/${g})`), `${g}: sin enlace`);
});

test('el mapa incluye las fotos de cada página y del test, sin duplicarlas dentro de la misma URL', () => {
  const mapa = leer('portal/sitemap.xml');
  assert.equal(mapa, generarMapa(), 'ejecuta npm run seo:generate al cambiar páginas o fotos');
  for (const [, url, contenido] of mapa.matchAll(/<url>\s*<loc>([^<]+)<\/loc>([\s\S]*?)<\/url>/g)) {
    const fotos = [...contenido.matchAll(/<image:loc>([^<]+)<\/image:loc>/g)].map((m) => m[1]);
    assert.equal(fotos.length, new Set(fotos).size, url);
    const ruta = new URL(url).pathname;
    const html = leer(`portal/${ruta === '/' ? 'index' : ruta.slice(1)}.html`);
    for (const [, src] of html.matchAll(/<img [^>]*src="([^"]+)"[^>]*alt="[^"]+"/g)) {
      assert.ok(fotos.includes(new URL(src, url).href), `${ruta} sin ${src}`);
    }
    if (ruta === '/') {
      for (const { foto } of Object.values(PRODUCTOS)) assert.ok(fotos.includes(new URL(foto, url).href), foto);
    }
    assert.ok(fotos.every((foto) => !foto.includes('favicon')), url);
  }
});

test('los enlaces de las guías llevan a secciones existentes y la pista antigua redirige con o sin barra', () => {
  for (const p of paginas) {
    for (const [, destino, id] of leer(`portal/${p}`).matchAll(/href="\.\/([\w-]+)#([\w-]+)"/g)) {
      assert.ok(leer(`portal/${destino}.html`).includes(`id="${id}"`), `${p}: ${destino}#${id}`);
    }
  }
  const reglas = leer('portal/_redirects').split('\n');
  for (const ruta of ['app', 'admin', 'scan', 'cartera', 'posiciones', 'recordatorios', 'restablecer', 'escanear']) {
    for (const sufijo of ['', '/', '.html']) assert.ok(reglas.includes(`/${ruta}${sufijo} / 301`), ruta + sufijo);
  }
});

test('cada página de guía aporta lo suyo: ni tarjetas, ni preguntas, ni titulares repetidos', () => {
  const visto = new Map();
  for (const g of guias) {
    const html = leer(`portal/${g}.html`);
    for (const [reja] of html.matchAll(/<ul class="fichas[^"]*">[\s\S]*?<\/ul>/g)) {
      const fotos = [...reja.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]);
      assert.equal(new Set(fotos).size, fotos.length, `${g} repite una foto en la misma reja`);
    }
    const textos = [
      ...[...html.matchAll(/<li><a href="[^"]+"><img[^>]*><strong>([^<]+)<\/strong><span>([^<]+)/g)].map((m) => `${m[1]}: ${m[2]}`),
      ...[...html.matchAll(/<summary>([^<]+)</g)].map((m) => m[1]),
      ...[...html.matchAll(/<h2>([^<]+)</g)].map((m) => m[1]).filter((t) => t !== 'Preguntas frecuentes'),
    ];
    for (const t of textos) {
      assert.ok(!visto.has(t), `${g} repite «${t}» de ${visto.get(t)}`);
      visto.set(t, g);
    }
  }
});

test('cada foto WebP declara su tamaño real y ninguna sale deformada', () => {
  const medida = (f) => {
    const b = fs.readFileSync(f);
    const tipo = b.toString('latin1', 12, 16);
    if (tipo === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (tipo === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >>> 14) & 0x3fff) + 1]; }
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  };
  for (const p of paginas) {
    for (const [, src, w, h] of leer(`portal/${p}`).matchAll(/src="\.\/(img\/[^"]+\.webp)" width="(\d+)" height="(\d+)"/g)) {
      const [a, b] = medida(`portal/${src}`);
      assert.ok(Math.abs(a / b - w / h) < 0.02, `${p}: ${src} mide ${a}×${b} y declara ${w}×${h}`);
    }
  }
});

test('todos los datos para buscadores hablan de Racing Hobbies y Sim Racing Ecuador', () => {
  const ids = ['https://racinghobbies.net/#store', 'https://simracingec.com/#organization'];
  const grafo = (p) => JSON.parse(leer(`portal/${p}.html`).match(/ld\+json">(.*?)<\/script>/)[1])['@graph'];
  const portada = grafo('index');
  const sitio = portada.find((n) => n['@type'] === 'WebSite');
  assert.equal(sitio.name, 'Racing Hobbies X SimRacing Ecuador');
  assert.deepEqual(sitio.alternateName, ['Racing Hobbies y Sim Racing Ecuador', 'RH X SimRacing', 'racinghobbiesec.com'], 'el dominio va al final');
  const marca = portada.find((n) => n['@id'] === 'https://racinghobbiesec.com/#organizacion');
  assert.equal(marca.name, sitio.name);
  assert.ok(fs.existsSync(`portal/${new URL(marca.logo.url).pathname.slice(1)}`), 'el logo para Google existe');
  assert.equal(marca.logo.width, marca.logo.height, 'el logo para Google es cuadrado');
  for (const p of ['index', ...guias]) {
    const nodos = grafo(p); const pagina = nodos.find((n) => ['WebPage', 'CollectionPage'].includes(n['@type']));
    const html = leer(`portal/${p}.html`); const descripcion = html.match(/name="description" content="([^"]+)/)[1];
    assert.deepEqual(pagina.about.map((n) => n['@id']), ids, p);
    assert.equal(pagina.publisher['@id'], 'https://racinghobbiesec.com/#organizacion', p);
    assert.equal(pagina.name, html.match(/<title>([^<]+)/)[1], p);
    assert.equal(pagina.description, descripcion, p);
    assert.ok(html.includes(`property="og:description" content="${descripcion}"`), p);
    if (p !== 'juego-de-autos-3d') assert.match(descripcion, /Racing Hobbies.*Sim Racing Ecuador/, p);
    for (const id of ids) {
      const tienda = nodos.find((n) => n['@id'] === id); const original = portada.find((n) => n['@id'] === id);
      for (const [clave, valor] of Object.entries(tienda)) assert.deepEqual(valor, original[clave], `${p}: ${id} ${clave}`);
      for (const clave of ['name', 'url', 'image', 'telephone', 'address']) assert.ok(tienda[clave], `${p}: ${id} sin ${clave}`);
    }
  }
  for (const f of ['llms.txt', 'manifest.webmanifest', 'robots.txt', 'sitemap.xml', 'js/medicion-config.js']) assert.doesNotMatch(leer(`portal/${f}`), /Mini[aá]polis/i, f);
});

test('las fotos ligeras existen, guardan la proporción y ninguna sobra', () => {
  const usadas = new Set();
  const medida = (f) => {
    const b = fs.readFileSync(f);
    const tipo = b.toString('latin1', 12, 16);
    if (tipo === 'VP8X') return [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1];
    if (tipo === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >>> 14) & 0x3fff) + 1]; }
    return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  };
  for (const p of paginas) {
    for (const [img] of leer(`portal/${p}`).matchAll(/<img [^>]*srcset=[^>]*>/g)) {
      const [, src] = img.match(/ src="\.\/([^"]+)"/);
      const opciones = [...img.match(/srcset="([^"]+)"/)[1].matchAll(/\.\/(\S+) (\d+)w/g)];
      assert.match(img, / sizes="/, `${p}: ${src} necesita sizes`);
      assert.equal(opciones.at(-1)[1], src, `${p}: la foto completa cierra la lista`);
      const [a, b] = medida(`portal/${src}`);
      for (const [, foto, ancho] of opciones) {
        const [w, h] = medida(`portal/${foto}`);
        assert.equal(w, Number(ancho), `${p}: ${foto} mide ${w}`);
        assert.ok(Math.abs(w / h - a / b) < 0.02, `${p}: ${foto} no guarda la proporción de ${src}`);
        usadas.add(path.basename(foto));
      }
    }
  }
  for (const f of fs.readdirSync('portal/img/min')) assert.ok(usadas.has(f), `img/min/${f} no se usa`);
});

test('el avión del final lleva de una guía a la siguiente y la vuelta pasa por todas', () => {
  const vistas = [];
  let g = 'hobbies-quito';
  while (!vistas.includes(g)) {
    vistas.push(g);
    const cierre = leer(`portal/${g}.html`).match(/class="vuelo__letrero" href="\.\/([\w-]+)"/);
    assert.ok(cierre, `${g} no dice cómo seguir`);
    g = cierre[1];
  }
  assert.equal(g, 'hobbies-quito');
  assert.deepEqual([...vistas].sort(), [...guias].sort());
  const css = leer('portal/css/portal.css');
  assert.match(css, /prefers-reduced-motion: reduce\) \{ \*, \*::before, \*::after \{ transition: none !important; animation: none !important/);
});

test('un producto cuesta lo mismo en todo el portal y no se recomienda lo agotado', () => {
  const precios = { 'Logitech G29': 375, 'MOZA R3 Bundle': 580, 'Soporte trípode': 185, 'Cockpit con silla': 350, 'Kit MOZA R9': 1640, 'Kit MOZA R12': 1820, 'Base MOZA R5': 675 };
  for (const p of paginas) {
    const html = leer(`portal/${p}`);
    for (const [, nombre, precio] of html.matchAll(/<strong>([^<]+)<\/strong><span[^>]*>[^<]*<\/span><b>([^<]+)<\/b>/g)) if (precios[nombre]) assert.equal(precio, formatoPrecio(precios[nombre]), `${p}: ${nombre}`);
    for (const [, nombre, resto] of html.matchAll(/<tr><th scope="row"><a [^>]+>([^<]+)<\/a><\/th>(.*?)<\/tr>/g)) assert.ok(resto.includes(`>${formatoPrecio(precios[nombre])}</td>`), `${p}: ${nombre}`);
    assert.doesNotMatch(html, /Blade 150 FX|K5 Blazer|LC80|190E|Impreza|Ranger V2/, `${p}: modelo agotado`);
  }
});

test('cada combinación del test recomienda un producto con foto y enlace a su tienda', () => {
  for (const d of preguntas({})[0].opciones) {
    const [, presupuesto, estilo] = preguntas({ donde: d.valor });
    for (const p of presupuesto.opciones) {
      for (const e of estilo.opciones) {
        const r = recomendar({ donde: d.valor, presupuesto: p.valor, estilo: e.valor });
        assert.ok(fs.existsSync(path.join('portal', r.foto)), r.foto);
        const host = new URL(r.url).hostname;
        assert.equal(host, d.valor === 'pantalla' ? 'simracingec.com' : 'racinghobbies.net', `${d.valor}/${e.valor}`);
        assert.equal(r.sobrepasa, r.precio > p.valor);
      }
    }
  }
  assert.equal(Object.values(PRODUCTOS).every((p) => p.precio > 0), true);
  assert.equal(formatoPrecio(1640), '$1.640');
});

test('la avenida es una vuelta cerrada y uniforme, y el guion avanza en orden', () => {
  const pasos = MUESTRAS.map((p, i) => { const q = MUESTRAS[(i + 1) % MUESTRAS.length]; return Math.hypot(p[0] - q[0], p[2] - q[2]); });
  assert.ok(Math.max(...pasos) / Math.min(...pasos) < 1.05);
  enRuta(0.25).p.forEach((v, i) => assert.ok(Math.abs(v - enRuta(1.25).p[i]) < 1e-6));
  for (let i = 1; i < GUION.length; i += 1) {
    assert.ok(GUION[i].u > GUION[i - 1].u && GUION[i].s >= GUION[i - 1].s && GUION[i].hora >= GUION[i - 1].hora);
  }
  assert.equal(tramo(-1).a, GUION[0]);
  assert.equal(tramo(99).b, GUION.at(-1));
  for (const [, u] of leer('portal/index.html').matchAll(/data-u="([^"]+)"/g)) assert.ok(Number(u) <= GUION.at(-1).u);
});

test('la maqueta se puede conducir: ningún banderín queda encerrado y la vuelta termina', () => {
  assert.ok(ciudad().datos().n > 10000);
  for (const { p: [x, , z] } of banderines()) {
    assert.ok(altura(x, z) < 9, `${x},${z}: demasiado alto`);
    for (const o of OBSTACULOS) assert.ok(Math.hypot(o.x - x, o.z - z) > o.r + 1.4, `${x},${z}: pegado o dentro de un obstáculo`);
  }
  // Y a todos se llega rodando desde la salida, sin atravesar nada.
  const libre = (x, z) => Math.abs(x) < TABLERO.x - 2 && Math.abs(z) < TABLERO.z - 2 && altura(x, z) < 9 && OBSTACULOS.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + 1.2);
  const cola = [salida().p].map((p) => [Math.round(p[0]), Math.round(p[2])]); const visto = new Set([cola[0].join()]);
  for (const [x, z] of cola) for (const [a, b] of [[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]) if (!visto.has(`${a},${b}`) && libre(a, b)) { visto.add(`${a},${b}`); cola.push([a, b]); }
  for (const { p: [x, , z] } of banderines()) assert.ok(cola.some(([a, b]) => Math.hypot(a - x, b - z) < 2), `${x},${z}: no se puede llegar`);
  const e = salida();
  assert.ok(e.camara, 'hay cámara desde el primer cuadro');
  // Un piloto que solo pisa a fondo por la avenida recoge los banderines de la calzada.
  let s = 0.045;
  for (let t = 0; t < 60; t += 1 / 60) {
    while (Math.hypot(enRuta(s).p[0] - e.p[0], enRuta(s).p[2] - e.p[2]) < 7) s += 0.002;
    const { p } = enRuta(s);
    const a = e.rumbo - Math.atan2(p[0] - e.p[0], p[2] - e.p[2]);
    avanzar(e, { gas: e.vel < 16 ? 1 : 0, giro: Math.max(-1, Math.min(1, Math.atan2(Math.sin(a), Math.cos(a)) * 3)) }, 1 / 60, OBSTACULOS);
  }
  assert.ok(e.banderines.filter((b) => b.listo).length >= 5, `solo ${e.banderines.filter((b) => b.listo).length}`);
  for (const b of e.banderines.filter((x) => !x.listo)) { e.p = [b.p[0], b.p[1], b.p[2]]; e.vel = 0; avanzar(e, { gas: 0, giro: 0 }, 1 / 60, OBSTACULOS); }
  assert.equal(e.fin, true);
  assert.equal(brujula(e), null);
  const tope = e.tiempo; avanzar(e, { gas: 1, giro: 0 }, 1, OBSTACULOS);
  assert.equal(e.tiempo, tope, 'el reloj se detiene al terminar');
  assert.equal(formatoTiempo(65.27), '1:05.2');
  assert.match(calificar(30), /campeonato/);
});

test('la retro saca al auto de cualquier filo de la maqueta', () => {
  if (!OBSTACULOS.length) ciudad();
  const [bx, bz] = [TABLERO.x - 2, TABLERO.z - 2];
  const filos = [[-bx, -bz], [bx, -bz], [bx, bz], [-bx, bz]];
  for (let x = -54; x <= 54; x += 18) filos.push([x, -bz], [x, bz]);
  for (let z = -30; z <= 30; z += 15) filos.push([-bx, z], [bx, z]);
  for (const [x, z] of filos) {
    const e = salida();
    // De frente contra el filo, con el gas a fondo.
    e.p = [x, altura(x, z), z]; e.camara = null;
    e.rumbo = Math.atan2(Math.abs(x) === bx ? Math.sign(x) : 0, Math.abs(z) === bz ? Math.sign(z) : 0);
    for (let i = 0; i < 90; i += 1) avanzar(e, { gas: 1, giro: 0 }, 1 / 60, OBSTACULOS);
    assert.ok(e.trabado > 0.7, `${x},${z}: no detecta el atasco`);
    const desde = [...e.p]; let lejos = 0; let atras = false;
    for (const giro of [0, 1, -1]) {
      const c = structuredClone(e);
      for (let i = 0; i < 240 && lejos < 2.5; i += 1) { avanzar(c, { gas: -1, giro }, 1 / 60, OBSTACULOS); atras ||= c.atras; lejos = Math.max(lejos, Math.hypot(c.p[0] - desde[0], c.p[2] - desde[2])); }
    }
    assert.ok(atras && lejos >= 2.5, `${x},${z}: solo retrocede ${lejos.toFixed(1)} m`);
    volver(e);
    assert.ok(cercania(e.p[0], e.p[2]).d < ANCHO / 2, 'el rescate deja el auto en la avenida');
    assert.equal(e.vel, 0);
  }
  assert.equal(hueco([0, 0], [1, 0], 11.5, [{ x: 8, z: 0, r: 2, alto: 9 }]).toFixed(1), '5.6');
});

test('el trepador sube de frente y con las cuatro ruedas en la roca', () => {
  const paso = 0.01;
  for (let t = 0; t < 1; t += paso) {
    const [a, b] = [enRocas(t), enRocas(t + paso)];
    const [dx, dy, dz] = b.p.map((v, i) => v - a.p[i]); const l = Math.hypot(dx, dz);
    const morro = (Math.sin(a.rumbo) * dx + Math.cos(a.rumbo) * dz) / l;
    assert.ok(morro > 0.97, `t=${t.toFixed(2)}: avanza de lado`);
    assert.ok(a.cabeceo < -0.2 && a.cabeceo > -0.8, `t=${t.toFixed(2)}: cabeceo ${a.cabeceo.toFixed(2)}`);
    assert.ok(Math.abs(a.alabeo) < 0.2, `t=${t.toFixed(2)}: vuelca`);
    assert.ok(Math.abs(Math.atan2(dy, l) + a.cabeceo) < 0.35, `t=${t.toFixed(2)}: no sigue la pendiente`);
    assert.ok(Math.max(...a.saltos.map(Math.abs)) < 0.2);
    assert.ok(a.p[1] - RUEDA.r > relieve(a.p[0], a.p[2]), `t=${t.toFixed(2)}: hundido en el cerro`);
  }
});

function conPortalTemporal(fn) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-'));
  try {
    fs.cpSync('portal', path.join(tmp, 'portal'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'scripts'));
    fs.copyFileSync('scripts/preparar-pages.js', path.join(tmp, 'scripts/preparar-pages.js'));
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    const publicar = () => execFileSync(process.execPath, ['scripts/preparar-pages.js'], { cwd: tmp, stdio: 'pipe' });
    publicar();
    fn(tmp, publicar);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

test('la publicación versiona estilos y módulos y conserva rutas relativas', () => {
  conPortalTemporal((tmp) => {
    const html = leer(path.join(tmp, '_site/index.html'));
    assert.match(html, /css\/portal\.css\?v=[0-9a-f]{12}"/);
    assert.match(html, /js\/portal\.js\?v=[0-9a-f]{12}"/);
    assert.match(leer(path.join(tmp, '_site/js/portal.js')), /from '\.\/test\.js\?v=/);
    // Un módulo pedido con y sin versión se descarga y se ejecuta dos veces.
    const modulos = new Set();
    for (const f of fs.readdirSync(path.join(tmp, '_site/js'))) {
      for (const [, ruta] of leer(path.join(tmp, '_site/js', f)).matchAll(/^import (?:[^']* from )?'\.\/([^']+)'/gm)) {
        assert.match(ruta, /\.js\?v=[0-9a-f]{12}$/, `${f} importa ${ruta} sin versión`);
        if (!f.startsWith('medicion')) modulos.add(ruta);
      }
    }
    const adelantados = [...html.matchAll(/rel="modulepreload" href="\.\/js\/([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(adelantados.sort(), [...modulos].sort(), 'la portada adelanta justo los módulos que usa');
    assert.ok(fs.existsSync(path.join(tmp, '_site/_headers')));
    assert.ok(fs.existsSync(path.join(tmp, '_site/_redirects')));
  });
});

test('los iconos publicados cambian de ruta solo al cambiar la imagen, también en el manifiesto', () => {
  conPortalTemporal((tmp, publicar) => {
    const sitio = (f) => path.join(tmp, '_site', f);
    const enlaces = () => enlacesIconos(leer(sitio('index.html')));
    const manifiesto = () => JSON.parse(leer(sitio('manifest.webmanifest'))).icons;
    const iniciales = enlaces();
    const iconos = manifiesto();
    assert.match(iniciales[0], /manifest\.webmanifest\?v=[a-f0-9]{12}"/);
    for (const p of paginas) assert.deepEqual(enlacesIconos(leer(sitio(p))), iniciales, p);
    for (const src of [...iniciales.slice(1).map((e) => e.match(/href="(.+?)"/)[1]), ...iconos.map((i) => i.src)]) {
      const original = src.match(/^\.\/rh-simracing-(.+)-[a-f0-9]{12}\.png$/)?.[1];
      assert.ok(original, src);
      assert.deepEqual(fs.readFileSync(sitio(src)), fs.readFileSync(sitio(`${original}.png`)), src);
    }
    assert.ok(iniciales[1].includes(iconos.find((i) => i.sizes === '192x192').src));
    fs.appendFileSync(path.join(tmp, 'portal/css/portal.css'), '\n');
    publicar();
    assert.deepEqual(enlaces(), iniciales);
    fs.appendFileSync(path.join(tmp, 'portal/icono-192.png'), 'cambio');
    publicar();
    assert.notEqual(enlaces()[0], iniciales[0], 'se renueva el manifiesto');
    assert.notEqual(enlaces()[1], iniciales[1], 'se renueva el icono de 192');
    assert.deepEqual(enlaces().slice(2), iniciales.slice(2));
    assert.ok(enlaces()[1].includes(manifiesto().find((i) => i.sizes === '192x192').src));
  });
});

test('las vistas previas publicadas coinciden en redes, datos estructurados y mapa de imágenes', () => {
  conPortalTemporal((tmp) => {
    const mapa = leer(path.join(tmp, '_site/sitemap.xml'));
    for (const p of ['index', ...guias, 'privacidad']) {
      const html = leer(path.join(tmp, '_site', `${p}.html`));
      const foto = html.match(/property="og:image" content="([^"]+)"/)[1];
      assert.match(foto, /-[a-f0-9]{12}\.jpg$/);
      assert.ok(html.includes(`name="twitter:image" content="${foto}"`), p);
      assert.ok(fs.existsSync(path.join(tmp, '_site', new URL(foto).pathname)), foto);
      if (p === 'privacidad') continue;
      assert.ok(mapa.includes(`<image:loc>${foto}</image:loc>`), p);
      const nodos = JSON.parse(html.match(/ld\+json">(.*?)<\/script>/)[1])['@graph'];
      assert.equal(nodos.find((n) => ['WebPage', 'CollectionPage'].includes(n['@type'])).image.url, foto, p);
    }
  });
});

test('la repisa muestra cada producto en su sitio, con foto, ficha e imagen quieta', () => {
  const html = leer('portal/index.html');
  const fichas = [...html.matchAll(/id="pieza-([^"]+)" data-u="([^"]+)"/g)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(fichas, PIEZAS.map((p) => [p.id, p.u]));
  const precios = { tripode: 185, cockpit: 350, g29: 375, r3: 580, r5: 675, r9: 1640, r12: 1820 };
  for (const p of PIEZAS) {
    const ficha = html.split(`id="pieza-${p.id}"`)[1].split('</li>')[0];
    assert.ok(GUION_REPISA.some((g) => g.u === p.u && g.pieza), p.id);
    assert.ok(html.includes(`href="#pieza-${p.id}"`), `${p.id}: sin atajo`);
    for (const f of p.fotos) assert.ok(fs.existsSync(`portal/img/vitrina/${f.src}.webp`), f.src);
    assert.ok(ficha.includes(`href="https://${p.sim ? 'simracingec.com' : 'racinghobbies.net'}/`), p.id);
    if (p.sim) assert.ok(ficha.includes(`<p class="ficha__precio">${formatoPrecio(precios[p.id])}</p>`), p.id);
  }
});

test('delante de la cámara ningún producto se mueve, y el T-Maxx no se mueve nunca', async () => {
  const { PIEZAS, gesto } = await import('../portal/js/vitrina.js');
  const quieto = (p, u) => { const g = gesto(p, u); for (const v of [g.x, g.y, g.giro, g.e - 1]) assert.ok(Math.abs(v) < 1e-9, `${p.id} se mueve en ${u.toFixed(2)}`); };
  for (const p of PIEZAS) for (let d = -0.2; d <= 0.25; d += 0.05) quieto(p, p.u + d);
  const tmaxx = PIEZAS.find((p) => p.id === 'tmaxx');
  for (let d = -1; d <= 1; d += 0.05) quieto(tmaxx, tmaxx.u + d);
});

test('la ciudad se construye por partes y cada malla llega a la tarjeta con su tamaño exacto', async () => {
  const { ciudadPorPartes, rotorCola } = await import('../portal/js/maqueta-malla.js');
  const obra = ciudadPorPartes(); let pausas = 0; let parte = obra.next();
  while (!parte.done) { pausas += 1; parte = obra.next(); }
  assert.ok(pausas >= 5, 'cede el hilo varias veces para no bloquear el celular');
  for (const malla of [parte.value, rotorCola()]) { const { buf, n } = malla.datos(); assert.equal(buf.byteLength, n * 24); }
});

test('la cabecera se encoge con el tamaño de letra del visitante, no solo con el ancho', () => {
  const css = leer('portal/css/portal.css');
  assert.doesNotMatch(css, /@media \(max-width: \d+px\) \{ \.(?:senal|barra)/);
});

test('al girar el teléfono, el recorrido vuelve a la parada que se estaba viendo', () => {
  const js = leer('portal/js/portal.js');
  assert.match(js, /if \(innerWidth === ancho\) \{ medir\(\); return; \}\s+volverAlSitio\(\);/);
});

test('el tráfico circula sin chocar, lejos del autito, y despeja la pista para el Tamiya', async () => {
  const { trafico, MUESTRAS, CARRIL, CONTRARIO } = await import('../portal/js/avenida.js');
  assert.ok(CONTRARIO + CARRIL > 3.5, 'cada sentido va por su carril');
  for (const t of [0, 7, 40, 333]) {
    const s = trafico(t, 0).map((v) => v.s).sort((a, b) => a - b);
    s.forEach((v, i) => assert.ok((i ? v - s[i - 1] : v + 1 - s.at(-1)) * MUESTRAS.total > 8, 'guardan distancia'));
    for (const v of trafico(t, 2)) if (v.s > 0.26 && v.s < 0.45) assert.ok(v.talla < 0.01);
  }
  assert.notEqual(trafico(0, 0)[0].s, trafico(1, 0)[0].s);
});

test('la animación continua se puede pausar', () => {
  assert.match(leer('portal/index.html'), /<button class="pausa" type="button" aria-label="Pausar la animación" aria-pressed="false">/);
  assert.match(leer('portal/js/portal.js'), /if \(!parada\) reloj \+= dt;/);
});

test('cada vehículo de la maqueta es una malla sana, centrada y del tamaño de un juguete', async () => {
  const M = await import('../portal/js/maqueta-malla.js');
  const caja = (malla) => {
    const { buf, n } = malla.datos(); const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
    const min = [Infinity, Infinity, Infinity]; const max = min.map((x) => -x);
    for (let i = 0; i < n; i += 1) for (let k = 0; k < 3; k += 1) { const x = v.getFloat32(i * 24 + k * 4, true); min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x); }
    return { n, min, max };
  };
  const mallas = { auto: M.protagonista(), trepador: M.trepador(), rueda: M.rueda(), retro: M.lucesRetro(), avion: M.avion(), helice: M.helice(), heli: M.heli(), rotor: M.rotor(), cola: M.rotorCola(), banderin: M.banderin() };
  M.VECINOS.forEach((v, i) => { mallas[`vecino ${i}`] = M.vecino(v); });
  for (const [nombre, malla] of Object.entries(mallas)) {
    const { n, min, max } = caja(malla);
    assert.ok(n > 0 && n % 3 === 0, `${nombre}: triángulos completos`);
    assert.ok([...min, ...max].every((x) => Number.isFinite(x) && Math.abs(x) < 9), `${nombre}: medidas sanas`);
  }
  for (const k of ['rueda', 'helice', 'rotor']) { const { min, max } = caja(mallas[k]); assert.ok(Math.abs(min[1] + max[1]) < 0.3, `${k}: gira sobre su eje`); }
  M.VECINOS.forEach((_, i) => assert.ok(Math.abs(caja(mallas[`vecino ${i}`]).min[1]) < 0.02, 'las ruedas tocan la calle'));
});

test('el autito recorre la repisa sin saltos ni marcha atrás, también en la esquina', async () => {
  const { enCalleRepisa, avanceRepisa } = await import('../portal/js/vitrina.js');
  let antes = avanceRepisa(8);
  for (let u = 8; u <= 25; u += 0.01) { const d = avanceRepisa(u); assert.ok(d >= antes - 1e-9, `retrocede en u = ${u.toFixed(2)}`); antes = d; }
  for (let d = -16; d < 274; d += 0.25) {
    const [a, b] = [enCalleRepisa(d), enCalleRepisa(d + 0.25)];
    assert.ok(Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]) < 0.27 && Math.abs(b.rumbo - a.rumbo) < 0.05, `salta en ${d}`);
  }
});

test('la brújula señala el banderín más cercano y cada tiempo recibe su nota', () => {
  const e = salida(); const b = brujula(e);
  const cerca = Math.min(...e.banderines.map((x) => Math.hypot(x.p[0] - e.p[0], x.p[2] - e.p[2])));
  assert.equal(b.metros, Math.round(cerca));
  e.banderines = [{ p: [e.p[0] + Math.sin(e.rumbo) * 10, 0, e.p[2] + Math.cos(e.rumbo) * 10], listo: false }];
  assert.ok(Math.abs(brujula(e).angulo) < 1e-9, 'de frente, la flecha apunta recto');
  assert.equal(new Set([20, 45, 70, 200].map(calificar)).size, 4);
});

test('nada se mueve solo sin fin en las páginas: el vaivén sigue al desplazamiento', () => {
  assert.doesNotMatch(leer('portal/css/portal.css'), /animation[^;{}]*\binfinite\b/);
});

test('al conducir, el barrio circula: cede el paso, no se amontona y se choca con él', async () => {
  const { circular, moviles } = await import('../portal/js/conducir.js');
  if (!OBSTACULOS.length) ciudad();
  const quieto = salida(); const inicio = quieto.vecinos.map((v) => v.s);
  const junta = () => { const p = moviles(quieto); let d = Infinity; for (let i = 0; i < p.length; i += 1) for (let j = i + 1; j < p.length; j += 1) if (i >> 1 !== j >> 1) d = Math.min(d, Math.hypot(p[i].x - p[j].x, p[i].z - p[j].z)); return d; };
  // Parado en mitad del carril contrario: los autos esperan en vez de atropellarlo.
  const { CONTRARIO } = await import('../portal/js/avenida.js');
  const r = enRuta(0.03); quieto.p = [r.p[0] + r.dir[1] * CONTRARIO, 0.1, r.p[2] - r.dir[0] * CONTRARIO];
  for (let t = 0; t < 120; t += 1 / 60) {
    circular(quieto, 1 / 60);
    assert.ok(junta() > 1.8, `dos autos encimados a los ${t.toFixed(1)} s`);
    for (const o of moviles(quieto)) assert.ok(Math.hypot(o.x - quieto.p[0], o.z - quieto.p[2]) > o.r + 0.7, 'atropella al autito');
  }
  assert.ok(quieto.vecinos.every((v, i) => v.s !== inicio[i]) && quieto.vecinos.some((v) => v.vel === 0));
  // Al apartarse, el tráfico se reanuda.
  quieto.p = [0, 0, 44]; for (let t = 0; t < 10; t += 1 / 60) circular(quieto, 1 / 60);
  assert.ok(quieto.vecinos.every((v) => v.vel > 5));
  // De frente contra uno: no lo atraviesa.
  const e = salida(); const [a, b] = moviles(e); e.p = [a.x + (a.x - b.x) * 2, 0.1, a.z + (a.z - b.z) * 2]; e.rumbo = Math.atan2(b.x - a.x, b.z - a.z);
  for (let t = 0; t < 2; t += 1 / 60) { circular(e, 1 / 60); const o = moviles(e); avanzar(e, { gas: 1, giro: 0 }, 1 / 60, o); assert.ok(o.every((q) => Math.hypot(q.x - e.p[0], q.z - e.p[2]) > q.r + 0.5)); }
});

test('cada simulador tiene su circuito de pared: cabe, no se pisa y los autitos no saltan', async () => {
  const { CIRCUITOS, VIA, enCircuito, carrera, PIEZAS } = await import('../portal/js/vitrina.js');
  assert.equal(CIRCUITOS.length, PIEZAS.filter((p) => p.sim).length);
  assert.equal(new Set(CIRCUITOS.map((c) => c.puntos.join())).size, CIRCUITOS.length, 'no se repite ninguno');
  CIRCUITOS.forEach(({ puntos, total }, i) => {
    const paso = total / puntos.length;
    puntos.forEach(([x, y], a) => {
      assert.ok(Math.abs(x) + VIA / 2 < 6.2 && y - VIA / 2 > 0.4 && y + VIA / 2 < 7, `circuito ${i}: se sale de la pared en ${x.toFixed(1)},${y.toFixed(1)}`);
      puntos.forEach((q, b) => { const arco = Math.min(Math.abs(a - b), puntos.length - Math.abs(a - b)) * paso; if (arco > VIA * 2.5) assert.ok(Math.hypot(q[0] - x, q[1] - y) > VIA * 0.95, `circuito ${i}: dos tramos encimados en ${x.toFixed(1)},${y.toFixed(1)}`); });
    });
    const [p, q] = [enCircuito(i, 0.9999), enCircuito(i, 0.0001)]; assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 0.02, 'la vuelta cierra');
    let antes = carrera(i, 0); const delante = new Set();
    for (let t = 1 / 30; t < 60; t += 1 / 30) {
      const ahora = carrera(i, t); ahora.forEach((c, k) => assert.ok(Math.hypot(c.x - antes[k].x, c.y - antes[k].y) < 0.25, `circuito ${i}: salto a los ${t.toFixed(1)} s`));
      delante.add(Math.sin(t * 0.23 + i) > 0); antes = ahora;
    }
    assert.equal(delante.size, 2, 'se adelantan');
  });
});
