import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PRODUCTOS, preguntas, recomendar, formatoPrecio } from '../portal/js/test.js';
import { calificar, salida, avanzar, banderines, brujula, formatoTiempo } from '../portal/js/conducir.js';
import { MUESTRAS, enRuta, tramo, GUION, altura } from '../portal/js/avenida.js';
import { ciudad, OBSTACULOS } from '../portal/js/maqueta-malla.js';

const leer = (f) => fs.readFileSync(f, 'utf8');
const paginas = ['index.html', 'privacidad.html', '404.html'];

test('el portal ofrece las dos tiendas en la primera pantalla', () => {
  const portada = leer('portal/index.html').split('class="portada"')[1].split('</section>')[0];
  assert.match(portada, /href="https:\/\/racinghobbies\.net\/"/);
  assert.match(portada, /href="https:\/\/simracingec\.com\/"/);
});

test('cada recurso local, ancla e identificador del portal existe', () => {
  for (const pagina of paginas) {
    const html = leer(`portal/${pagina}`);
    for (const [, ruta] of html.matchAll(/(?:src|href)="\.\/([^"#?]+)/g)) {
      assert.ok(fs.existsSync(`portal/${ruta}`), `${pagina}: falta ${ruta}`);
    }
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${pagina}: identificadores repetidos`);
    for (const [, ancla] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(ancla), `${pagina}: ancla #${ancla}`);
    assert.match(html, /<title>[^<]*Avenida a Escala/, `${pagina}: falta el nombre del sitio`);
    assert.doesNotMatch(html, /Saira|Sora/, `${pagina}: tipografía de la identidad anterior`);
    for (const [, id] of html.matchAll(/aria-labelledby="([^"]+)"/g)) assert.ok(ids.includes(id), `${pagina}: ${id}`);
    assert.doesNotMatch(html, /\sstyle="/, `${pagina}: la CSP no admite estilos en línea`);
    assert.doesNotMatch(html, /\son[a-z]+="/, `${pagina}: la CSP no admite manejadores en línea`);
    assert.doesNotMatch(html, /Mini[aá]polis/i, `${pagina}: la pista ya no existe`);
  }
  for (const [, url] of leer('portal/css/portal.css').matchAll(/url\('(\.\.\/[^']+)'\)/g)) {
    assert.ok(fs.existsSync(path.join('portal/css', url)), url);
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
    for (const o of OBSTACULOS) assert.ok(Math.hypot(o.x - x, o.z - z) > o.r - 1.5, `${x},${z}: dentro de un edificio`);
  }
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

test('la publicación versiona estilos y módulos y conserva rutas relativas', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-'));
  try {
    fs.cpSync('portal', path.join(tmp, 'portal'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'scripts'));
    fs.copyFileSync('scripts/preparar-pages.js', path.join(tmp, 'scripts/preparar-pages.js'));
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    execFileSync(process.execPath, ['scripts/preparar-pages.js'], { cwd: tmp, stdio: 'pipe' });
    const html = leer(path.join(tmp, '_site/index.html'));
    assert.match(html, /css\/portal\.css\?v=[0-9a-f]{12}"/);
    assert.match(html, /js\/portal\.js\?v=[0-9a-f]{12}"/);
    assert.match(leer(path.join(tmp, '_site/js/portal.js')), /from '\.\/test\.js\?v=/);
    assert.ok(fs.existsSync(path.join(tmp, '_site/_headers')));
    assert.ok(fs.existsSync(path.join(tmp, '_site/_redirects')));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
