import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { PRODUCTOS, preguntas, recomendar, formatoPrecio } from '../portal/js/test.js';
import { calificar } from '../portal/js/reaccion.js';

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
  assert.match(calificar(90), /adivinar/);
  assert.match(calificar(250), /Muy buena/);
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
