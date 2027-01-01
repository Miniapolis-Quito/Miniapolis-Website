import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { measurement } from '../portal/js/medicion-config.js';

// El archivo que se publica, ejecutado de verdad sobre un navegador mínimo.
const codigo = fs.readFileSync('portal/js/medicion.js', 'utf8').replace(/^import .*;$/gm, '').replace(/export /g, '');
const CLAVE = 'portal-consentimiento-v1';

function visita({ url = measurement.url, guardado = null, sinAlmacen = false } = {}) {
  const oyentes = {}; const scripts = []; const cookies = []; const nodos = []; let aviso = null; let valor = guardado;
  const crear = (tag) => {
    const clases = new Set(); const nodo = {
      tag, hidden: false, hijos: [], atributos: {}, on: {},
      setAttribute(k, v) { this.atributos[k] = v; }, addEventListener(t, f) { this.on[t] = f; }, append(...h) { this.hijos.push(...h); },
      querySelector: () => nodos.find((n) => n.tag === 'button'), focus() {}, classList: { add: (c) => clases.add(c), remove: (c) => clases.delete(c) },
    };
    nodos.push(nodo); return nodo;
  };
  const window = { addEventListener: (t, f) => { oyentes[t] = f; } };
  const document = {
    readyState: 'complete', activeElement: null, referrer: 'https://ejemplo.org/ruta?correo=privado@ejemplo.org', createElement: crear,
    head: { append: (s) => scripts.push(s) }, body: { append() { throw new Error('el aviso va tras la cabecera'); } },
    querySelector: (s) => (s === 'header.barra' ? { after: (n) => { aviso = n; } } : null), addEventListener: (t, f) => { oyentes[t] = f; },
    get cookie() { return '_ga=1; _ga_ABC=1; sesion=propia'; }, set cookie(c) { cookies.push(c); },
  };
  const falla = () => { throw new Error('bloqueado'); };
  const localStorage = { getItem: () => (sinAlmacen ? falla() : valor), setItem: (_, v) => { if (sinAlmacen) falla(); valor = v; } };
  const contexto = vm.createContext({ window, document, location: new URL(url), localStorage, URL, Date, measurement });
  vm.runInContext(codigo, contexto);
  const pulsar = (texto) => nodos.find((n) => n.tag === 'button' && n.hijos.includes(texto)).on.click();
  return { scripts, cookies, oyentes, contexto, pulsar, aviso: () => aviso, valor: () => valor, eventos: () => [...(window.dataLayer || [])].filter((e) => e[0] === 'event').map((e) => e[1]), ordenes: () => window.dataLayer || [] };
}
const decision = (choice, dias = 0) => JSON.stringify({ choice, at: Date.now() - dias * 864e5 });

test('portal: sin permiso, o al rechazar, no se conecta con Google y se borran sus cookies', () => {
  const v = visita();
  assert.equal(v.aviso().hidden, false);
  assert.deepEqual([v.scripts.length, v.ordenes().length], [0, 0]);
  v.pulsar('Rechazar');
  assert.deepEqual([v.scripts.length, v.ordenes().length, v.aviso().hidden], [0, 0, true]);
  assert.equal(JSON.parse(v.valor()).choice, 'rejected');
  assert.ok(v.cookies.some((c) => c.startsWith('_ga=;')) && !v.cookies.some((c) => c.startsWith('sesion=')));
});

test('portal: al aceptar se mide una sola vez, sin publicidad ni datos del visitante', () => {
  const v = visita({ url: `${measurement.url}precios?utm_source=google&utm_term=ana&correo=a@b.c#x` });
  v.pulsar('Aceptar'); v.pulsar('Aceptar');
  assert.equal(v.scripts.length, 1);
  assert.deepEqual(v.eventos(), ['page_view']);
  assert.deepEqual({ ...v.ordenes()[0][2] }, { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  const config = v.ordenes().find((o) => o[0] === 'config')[2];
  assert.equal(config.page_location, `${measurement.url}precios?utm_source=google`);
  assert.equal(config.page_referrer, 'https://ejemplo.org/');
  assert.equal(config.allow_google_signals, false);
  v.pulsar('Rechazar');
  assert.equal(v.ordenes().length, 0, 'retirar el permiso vacía la cola');
});

test('portal: la decisión se recuerda 180 días y sin almacenamiento dura la visita', () => {
  assert.equal(visita({ guardado: decision('rejected', 179) }).aviso().hidden, true);
  assert.equal(visita({ guardado: decision('accepted', 179) }).scripts.length, 1);
  const vencida = visita({ guardado: decision('accepted', 181) });
  assert.deepEqual([vencida.aviso().hidden, vencida.scripts.length], [false, 0]);
  const v = visita({ sinAlmacen: true }); v.pulsar('Rechazar');
  assert.equal(v.aviso().hidden, true);
});

test('portal: fuera del dominio publicado nunca se mide, y otra pestaña puede retirar el permiso', () => {
  for (const url of ['http://localhost:4180/', 'https://copia.example/', `${measurement.url}no-existe`]) assert.equal(visita({ url, guardado: decision('accepted') }).scripts.length, 0, url);
  const v = visita({ guardado: decision('accepted') });
  v.oyentes.storage({ key: CLAVE, newValue: decision('rejected') });
  assert.equal(v.ordenes().length, 0);
});
