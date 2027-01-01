// Constructor de geometría de la maqueta: cajas, tejados y cilindros con color por vértice.
import { MUESTRAS, enRuta, altura, relieve, cercania, PASO, limitar, TABLERO, ANCHO, TIENDA_RH, TIENDA_SR, mezclar } from './avenida.js';

/** Vértice de 24 bytes: posición (3 float), color y brillo nocturno (4 byte), textura (2 float). */
export class Malla {
  constructor() { this.n = 0; this.reservar(new ArrayBuffer(24 * 1024)); this.x = 0; this.y = 0; this.z = 0; this.c = 1; this.s = 0; this.e = 1; }

  en(x, y, z, giro = 0, escala = 1) { this.x = x; this.y = y; this.z = z; this.c = Math.cos(giro); this.s = Math.sin(giro); this.e = escala; return this; }

  reservar(buf) { this.buf = buf; this.f = new Float32Array(buf); this.b = new Uint8Array(buf); }

  // Se escribe directo en el búfer que va a la tarjeta: la ciudad tiene más de cien mil vértices.
  punto(p, col, luz, uv) {
    if ((this.n + 1) * 24 > this.buf.byteLength) { const antes = this.b; this.reservar(new ArrayBuffer(antes.length * 2)); this.b.set(antes); }
    const x = p[0] * this.e; const y = p[1] * this.e; const z = p[2] * this.e;
    const i = this.n * 6; const j = this.n * 24 + 12; const { f, b } = this; this.n += 1;
    f[i] = this.x + x * this.c + z * this.s; f[i + 1] = this.y + y; f[i + 2] = this.z - x * this.s + z * this.c;
    b[j] = (col >> 16) & 255; b[j + 1] = (col >> 8) & 255; b[j + 2] = col & 255; b[j + 3] = Math.round(luz * 255);
    f[i + 4] = uv ? uv[0] : -1; f[i + 5] = uv ? uv[1] : -1;
  }

  tri(a, b, c, col, luz = 0) { for (const p of [a, b, c]) this.punto(p, col, luz); return this; }

  cuad(a, b, c, d, col, luz = 0, uv) {
    const u = uv ? [[uv[0], uv[3]], [uv[2], uv[3]], [uv[2], uv[1]], [uv[0], uv[1]]] : [];
    [[a, 0], [b, 1], [c, 2], [a, 0], [c, 2], [d, 3]].forEach(([p, i]) => this.punto(p, col, luz, u[i]));
    return this;
  }

  /** Caja apoyada en y, centrada en x y z. */
  caja(x, y, z, w, h, d, col, luz = 0) {
    const [a, b, e, f, g, i] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    const P = [[a, e, g], [b, e, g], [b, e, i], [a, e, i], [a, f, g], [b, f, g], [b, f, i], [a, f, i]];
    for (const [q, r, s, t] of [[4, 5, 6, 7], [3, 2, 6, 7], [0, 1, 5, 4], [0, 3, 7, 4], [1, 2, 6, 5], [0, 1, 2, 3]]) this.cuad(P[q], P[r], P[s], P[t], col, luz);
    return this;
  }

  /** Tejado a dos aguas (hip = 0) o a cuatro aguas (hip > 0). */
  tejado(x, y, z, w, h, d, col, hip = 0) {
    const [a, b, g, i] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
    const p = [a + hip, y + h, z]; const q = [b - hip, y + h, z];
    this.cuad([a, y, i], [b, y, i], q, p, col).cuad([b, y, g], [a, y, g], p, q, col);
    return this.tri([a, y, g], [a, y, i], p, col).tri([b, y, i], [b, y, g], q, col);
  }

  /** Cilindro o cono; eje 'y' o 'x'. */
  cil(x, y, z, r0, r1, h, col, n = 8, luz = 0, eje = 'y') {
    const p = (r, k, t) => { const a = (k / n) * Math.PI * 2; const c = Math.cos(a) * r; const s = Math.sin(a) * r; return eje === 'y' ? [x + c, y + t, z + s] : [x + t, y + c, z + s]; };
    for (let k = 0; k < n; k += 1) {
      this.cuad(p(r0, k, 0), p(r0, k + 1, 0), p(r1, k + 1, h), p(r1, k, h), col, luz);
      if (r1) this.tri(p(r1, k, h), p(r1, k + 1, h), p(0, 0, h), col, luz);
      if (eje === 'x') this.tri(p(r0, k, 0), p(r0, k + 1, 0), p(0, 0, 0), col, luz);
    }
    return this;
  }

  /** Bola facetada, algo irregular: copas de árbol y rocas. */
  bola(x, y, z, r, col, sem = 0, alto = 1, tosco = 0.12) {
    const A = 7; const B = 4;
    const p = (i, j) => {
      const t = (j / B) * Math.PI; const a = ((i % A) / A) * Math.PI * 2 + j * 0.4;
      const k = r * (1 + (j && j < B ? Math.sin((i % A) * 12.9 + j * 78.2 + sem * 7.1) * tosco : 0));
      return [x + Math.sin(t) * Math.cos(a) * k, y + Math.cos(t) * k * alto, z + Math.sin(t) * Math.sin(a) * k];
    };
    for (let j = 0; j < B; j += 1) for (let i = 0; i < A; i += 1) this.cuad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), col);
    return this;
  }

  datos() { return { buf: this.b.subarray(0, this.n * 24), n: this.n }; }
}

// Recuadros del atlas de rótulos (lo dibuja maqueta.js): [u0, v0, u1, v1].
export const ATLAS = { rh: [0, 0, 0.5, 0.25], sr: [0.5, 0, 1, 0.25], calle: [0, 0.25, 0.5, 0.375], placa: [0, 0.375, 1, 0.5], nrh: [0, 0.5, 0.25, 0.625], nsr: [0.25, 0.5, 0.5, 0.625], pantalla: [2, 0, 3, 1] };

const C = {
  pasto: 0x86ad55, pasto2: 0x749c4b, roca: 0x8f8678, nieve: 0xf4f6f6, tierra: 0x9a6a48, tierra2: 0x7b5139, asfalto: 0x4a5058, acera: 0xcfd2cf,
  teja: 0xc9573a, teja2: 0xb84a33, blanco: 0xf7f3ea, tinta: 0x14263d, amarillo: 0xffbf1f, vidrio: 0x31485c, madera: 0xd6a469,
};
const MUROS = [0xf7f3ea, 0xf7f3ea, 0xf2c14e, 0xe98a6d, 0x8fc1d4, 0xf0d9b5, 0xd96c5f, 0xa8c9a0, 0xf7f3ea];

function azar(semilla) { let a = semilla; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; }

function ventana(m, x, y, z, w, h, luz, marco = C.blanco) {
  m.caja(x, y - 0.1, z, w + 0.24, h + 0.2, 0.08, marco);
  m.cuad([x - w / 2, y, z + 0.06], [x + w / 2, y, z + 0.06], [x + w / 2, y + h, z + 0.06], [x - w / 2, y + h, z + 0.06], luz ? 0xffb648 : C.vidrio, luz);
  if (luz) m.cuad([x - w / 2, y, z + 0.05], [x + w / 2, y, z + 0.05], [x + w / 2, y + h, z + 0.05], [x - w / 2, y + h, z + 0.05], C.vidrio);
}

function casa(m, x, z, giro, r) {
  const y = altura(x, z);
  const w = 5 + r() * 1.6; const d = 5 + r() * 1.2; const pisos = r() > 0.55 ? 2 : 1;
  const h = pisos * 2.7 + 0.4;
  const muro = MUROS[Math.floor(r() * MUROS.length)];
  const marco = muro === C.blanco ? [0x2f6fa8, 0x3f7f5f, 0x9b4a35][Math.floor(r() * 3)] : C.blanco;
  m.en(x, y - 0.8, z, giro);
  m.caja(0, 0, 0, w, h + 0.8, d, muro).caja(0, 0, 0, w + 0.08, 1.3, d + 0.08, 0x9aa09b);
  m.tejado(0, h + 0.8, 0, w + 1, 1.5 + r() * 0.5, d + 1, r() > 0.5 ? C.teja : C.teja2, r() > 0.45 ? 1.7 : 0);
  m.caja(w * 0.28, h + 1.2, -d * 0.2, 0.6, 1.5, 0.6, 0xe5ddd0);
  const f = d / 2;
  m.caja(-w * 0.26, 0.8, f, 1.05, 2, 0.14, marco);
  ventana(m, w * 0.2, 1.7, f, 1.3, 1.1, r() > 0.35 ? 1 : 0, marco);
  if (pisos === 2) {
    for (const k of [-0.26, 0.2]) ventana(m, w * k, 4.3, f, 1.1, 1.2, r() > 0.4 ? 1 : 0, marco);
    m.caja(0, 3.95, f + 0.35, w * 0.8, 0.14, 0.7, marco);
  }
  // Los costados también tienen ventanas: la maqueta se ve desde todos lados.
  for (const lado of [-1, 1]) m.caja((w / 2) * lado, 1.9, 0, 0.1, 1.1, 1.3, r() > 0.5 ? 0xffb648 : C.vidrio, 0);
}

function edificio(m, x, z, giro, r, pisos) {
  const y = altura(x, z); const w = 7; const d = 6.4;
  const muro = [0xe9e4da, 0xd9b99b, 0xb9cdd6, 0xe6c06a][Math.floor(r() * 4)];
  m.en(x, y - 0.5, z, giro).caja(0, 0, 0, w, pisos * 2.5 + 1.2, d, muro);
  for (let p = 0; p < pisos; p += 1) {
    m.caja(0, p * 2.5 + 0.9, 0, w + 0.35, 0.2, d + 0.35, C.blanco);
    for (const k of [-2.2, 0, 2.2]) {
      ventana(m, k, p * 2.5 + 1.45, d / 2, 1.5, 1.2, r() > 0.45 ? 1 : 0);
      m.caja(k, p * 2.5 + 1.45, -d / 2, 1.5, 1.2, 0.1, C.vidrio);
    }
    for (const l of [-1, 1]) m.caja((w / 2) * l, p * 2.5 + 1.45, 0, 0.1, 1.2, 3.6, C.vidrio);
  }
  const t = pisos * 2.5 + 1.2;
  m.caja(0, t, 0, w + 0.3, 0.5, d + 0.3, C.blanco).caja(1.6, t + 0.5, -1, 1.8, 1.2, 1.8, muro).cil(-1.8, t + 0.5, 0.6, 0.7, 0.7, 1.3, 0x2f6fa8, 10);
}

function arbol(m, x, z, r, tam = 1) {
  const y = altura(x, z);
  m.en(x, y - 0.1, z, r() * 6, tam * (0.8 + r() * 0.5));
  if (r() > 0.6) m.cil(0, 0, 0, 0.16, 0.1, 3.4, 0xb9a68c, 5).bola(0, 3.8, 0, 1.05, 0x5f8f5b, r() * 9, 1.9);
  else m.cil(0, 0, 0, 0.2, 0.16, 1.5, 0x86603f, 5).bola(0, 2.4, 0, 1.4, [0x4f8a45, 0x6a9e48, 0x3f7a4c][Math.floor(r() * 3)], r() * 9);
}

function tienda(m, { x, z }, w, d, h, muro, rotulo, numero, interior) {
  m.en(x, 0, z);
  const f = d / 2;
  m.caja(0, 0, -f + 0.15, w, h, 0.3, muro);
  for (const l of [-1, 1]) {
    m.caja((w / 2 - 0.15) * l, 0, 0, 0.3, h, d, muro);
    m.caja((w / 2 - 0.9) * l, 0, f - 0.15, 1.8, h, 0.32, muro);
  }
  m.caja(0, 5.6, f - 0.15, w, h - 5.6, 0.32, muro).caja(0, h, 0, w + 0.5, 0.45, d + 0.5, C.tinta);
  m.caja(0, 0, 0, w - 0.4, 0.12, d, interior);
  // Letrero: panel oscuro con el logotipo de la tienda.
  const [lw, lh] = [w * 0.62, w * 0.31];
  m.caja(0, h - 0.5, f + 0.1, lw + 0.5, lh + 0.5, 0.5, 0x0c1522);
  for (const l of [-1, 1]) m.caja(l * lw * 0.4, h - 0.6, f - 0.5, 0.2, lh, 0.2, C.tinta);
  m.cuad([-lw / 2, h - 0.25, f + 0.37], [lw / 2, h - 0.25, f + 0.37], [lw / 2, h - 0.25 + lh, f + 0.37], [-lw / 2, h - 0.25 + lh, f + 0.37], 0xffffff, 0.8, ATLAS[rotulo]);
  m.cuad([w / 2 - 1.65, 3, f + 0.04], [w / 2 - 0.15, 3, f + 0.04], [w / 2 - 0.15, 3.75, f + 0.04], [w / 2 - 1.65, 3.75, f + 0.04], 0xffffff, 0.5, ATLAS[numero]);
  // Toldo a rayas.
  const n = 10; const tw = (w - 3.4) / n;
  for (let i = 0; i < n; i += 1) {
    const a = -w / 2 + 1.7 + tw * i;
    m.cuad([a, 4.75, f + 1.7], [a + tw, 4.75, f + 1.7], [a + tw, 5.7, f], [a, 5.7, f], i % 2 ? C.blanco : C.amarillo);
    m.cuad([a, 4.4, f + 1.7], [a + tw, 4.4, f + 1.7], [a + tw, 4.75, f + 1.7], [a, 4.75, f + 1.7], i % 2 ? C.blanco : C.amarillo);
  }
}

/** Autito de juguete. Mira hacia +z, con las ruedas en y = 0. */
export function auto(m, col, { grande = false, techo = C.blanco, luces = true, taxi = false, ruedas = true } = {}) {
  const r = grande ? 0.62 : 0.42; const y = grande ? 0.75 : 0.35; const a = grande ? 1.05 : 0.86;
  if (ruedas) for (const [x, z] of [[-1, 1.05], [1, 1.05], [-1, -1.05], [1, -1.05]]) {
    m.cil(x * a - 0.25, r, z, r, r, 0.5, 0x23272c, 12, 0, 'x').cil(x * a - 0.29, r, z, r * 0.5, r * 0.5, 0.58, 0xe8eaea, 8, 0, 'x');
  }
  m.caja(0, y, 0, 1.7, 0.6, 3.5, col).caja(0, y + 0.6, -0.25, 1.45, 0.55, 1.7, C.vidrio).caja(0, y + 1.12, -0.25, 1.5, 0.12, 1.6, techo);
  for (const x of [-0.7, 0.7]) m.caja(x, y + 0.6, -0.25, 0.14, 0.55, 0.16, col);
  m.caja(0, y - 0.05, 1.72, 1.8, 0.25, 0.25, 0x2a2f36).caja(0, y - 0.05, -1.72, 1.8, 0.25, 0.25, 0x2a2f36);
  if (luces) for (const x of [-0.55, 0.55]) m.caja(x, y + 0.28, 1.74, 0.36, 0.22, 0.08, 0xfff3c4, 1).caja(x, y + 0.28, -1.74, 0.36, 0.2, 0.08, 0xe0301e, 1);
  if (taxi) m.caja(0, y + 1.24, -0.2, 0.7, 0.24, 0.3, C.blanco, 0.7);
  return m;
}

/** Medidas de los dos autos con ruedas sueltas: radio, media vía y media batalla. */
export const RUEDA = { r: 0.62, x: 1.05, z: 1.05 };
/** Rueda de tacos, centrada en su eje (x). Los radios del aro dejan ver que gira. */
export function rueda() {
  const m = new Malla(); const n = 28; const w = 0.27;
  const p = (k, x, e = 1) => { const a = (k / n) * Math.PI * 2; const r = (k % 4 < 2 ? RUEDA.r : RUEDA.r - 0.07) * e; return [x, Math.cos(a) * r, Math.sin(a) * r]; };
  for (let k = 0; k < n; k += 1) {
    m.cuad(p(k, -w), p(k + 1, -w), p(k + 1, w), p(k, w), k % 4 < 2 ? 0x2b3036 : 0x15181c);
    for (const l of [-1, 1]) m.tri(p(k, w * l), p(k + 1, w * l), [w * l, 0, 0], 0x23272c);
  }
  m.cil(-0.3, 0, 0, 0.36, 0.36, 0.6, 0x4a5058, 12, 0, 'x');
  return m.caja(0, -0.34, 0, 0.66, 0.68, 0.13, 0xe8eaea).caja(0, -0.065, 0, 0.66, 0.13, 0.68, 0xe8eaea).caja(0, -0.1, 0, 0.7, 0.2, 0.2, C.tinta);
}
/** Luces blancas que se encienden al meter retro. */
export const lucesRetro = () => new Malla().caja(-0.2, 0.98, -1.76, 0.24, 0.18, 0.08, C.blanco, 1).caja(0.2, 0.98, -1.76, 0.24, 0.18, 0.08, C.blanco, 1);

/** El protagonista: camioneta RC amarilla con antena y banderín. */
export function protagonista() {
  const m = auto(new Malla(), C.amarillo, { grande: true, techo: C.tinta, ruedas: false });
  m.caja(0, 1.352, 1.05, 0.5, 0.012, 1.36, C.tinta).caja(0, 1.36, -1.42, 1.5, 0.5, 0.14, C.tinta);
  m.caja(0, 2.02, 0.35, 1.2, 0.18, 0.2, 0xfff3c4, 1);
  m.cil(0.62, 1.35, -1.3, 0.03, 0.02, 2.7, 0x23272c, 4).tri([0.62, 4.05, -1.3], [0.62, 3.45, -1.3], [0.62, 3.75, -2.3], 0xe4432d);
  return m;
}
export const trepador = () => {
  const m = auto(new Malla(), 0xe4432d, { grande: true, ruedas: false });
  return m.caja(0, 2.0, -0.25, 1.4, 0.14, 1.5, 0x23272c).caja(0, 1.4, -1.85, 0.7, 0.7, 0.3, 0x23272c);
};
export function avion() {
  const m = new Malla(); const R = 0xe4432d;
  m.cil(0, 0, 2.2, 0.34, 0.5, 0.01, R, 8);
  m.caja(0, -0.45, 0.1, 0.9, 0.95, 4.2, R).caja(0, -0.3, -2.7, 0.5, 0.6, 1.6, R).caja(0, 0.5, 0.3, 0.7, 0.35, 1.1, C.vidrio);
  m.caja(0, -0.5, 0.75, 9, 0.14, 1.5, C.blanco).caja(0, 1.25, 0.95, 9, 0.14, 1.5, C.blanco);
  for (const x of [-3.2, 3.2]) { m.caja(x, -0.4, 0.4, 0.1, 1.7, 0.1, C.tinta).caja(x, -0.4, 1.4, 0.1, 1.7, 0.1, C.tinta); m.caja(x * 1.28, 1.4, 0.95, 0.9, 0.02, 1.5, R).caja(x * 1.28, -0.36, 0.75, 0.9, 0.02, 1.5, R); }
  m.caja(0, -0.05, -3.2, 3.2, 0.12, 0.9, C.blanco).caja(0, 0, -3.25, 0.12, 1.5, 0.9, C.amarillo);
  for (const x of [-0.7, 0.7]) m.cil(x - 0.1, -1.1, 1.2, 0.32, 0.32, 0.2, 0x23272c, 10, 0, 'x').caja(x * 0.8, -1.1, 1.2, 0.1, 0.8, 0.1, C.tinta);
  return m.cil(0, 0, 2.2, 0.2, 0.05, 0.02, C.amarillo, 6).caja(0, -0.18, 2.2, 0.36, 0.36, 0.35, C.amarillo);
}
export const helice = () => new Malla().caja(0, -0.06, 0, 0.2, 0.12, 0.08, C.tinta).caja(0, -1.3, 0, 0.18, 2.6, 0.06, C.tinta);
/** Helicóptero ligero: burbuja de cristal, botalón fino, deriva en flecha y patines curvos. Mira a +z. */
export function heli() {
  const m = new Malla(); const A = 0x2f7fc4; const B = 0x1f5c99; const T = C.tinta;
  // Fuselaje por secciones: [z, altura del centro, medio ancho, medio alto].
  const S = [[2.1, -0.24, 0.05, 0.05], [1.95, -0.2, 0.42, 0.36], [1.5, -0.08, 0.8, 0.72], [0.75, 0.06, 1.02, 0.98], [0.6, 0.07, 1.03, 1], [-0.45, 0.12, 1, 0.98], [-0.6, 0.14, 0.97, 0.95], [-1.25, 0.3, 0.68, 0.66], [-1.95, 0.46, 0.3, 0.32], [-4.7, 0.78, 0.13, 0.14], [-4.8, 0.79, 0.03, 0.03]];
  const N = 14; const p = ([z, y, w, h], i) => { const a = ((i + 0.5) / N) * Math.PI * 2; return [Math.sin(a) * w, y + Math.cos(a) * h, z]; };
  for (let k = 0; k < S.length - 1; k += 1) for (let i = 0; i < N; i += 1) {
    const alto = Math.cos(((i + 1) / N) * Math.PI * 2); // 1 arriba, -1 abajo
    const cristal = (k < 3 && alto > -0.35) || (k === 4 && alto > -0.1 && alto < 0.85);
    m.cuad(p(S[k], i), p(S[k + 1], i), p(S[k + 1], i + 1), p(S[k], i + 1), cristal ? C.vidrio : k > 7 ? A : alto < -0.7 ? B : alto < -0.3 ? C.blanco : A);
  }
  // Motor y mástil.
  m.caja(0, 0.95, -0.35, 0.72, 0.36, 1.5, B).caja(0, 1.02, -1.12, 0.46, 0.22, 0.1, T).cil(0, 1.2, 0.1, 0.13, 0.08, 0.5, T, 8);
  // Deriva en flecha, con canto, y estabilizador con placas.
  const placa = (q, g, col) => { const [a, b] = [-g / 2, g / 2].map((d) => q.map(([y, z]) => [d, y, z])); m.cuad(...a, col).cuad(...b, col); q.forEach((_, i) => { const n = (i + 1) % 4; m.cuad(a[i], a[n], b[n], b[i], col); }); };
  placa([[0.7, -4], [0.7, -4.75], [2.05, -5.25], [2.05, -4.8]], 0.12, C.amarillo);
  placa([[0.72, -4.25], [0.72, -4.8], [0.05, -5], [0.05, -4.75]], 0.1, A);
  m.caja(0, 0.62, -3.5, 1.9, 0.07, 0.5, A);
  for (const x of [-0.95, 0.95]) m.caja(x, 0.4, -3.55, 0.07, 0.55, 0.62, C.amarillo);
  // Patines: tubo con la punta curvada y dos travesaños abiertos.
  const tubo = (a, b, r) => { const e = (q) => [[-r, 0], [0, r], [r, 0], [0, -r]].map(([x, y]) => (Math.abs(a[2] - b[2]) > 0.2 ? [q[0] + x, q[1] + y, q[2]] : [q[0], q[1] + y, q[2] + x])); const [c, d] = [e(a), e(b)]; c.forEach((_, i) => { const n = (i + 1) % 4; m.cuad(c[i], c[n], d[n], d[i], T); }); };
  for (const x of [-1, 1]) {
    tubo([x, -1.45, -1.3], [x, -1.45, 1.35], 0.075); tubo([x, -1.45, 1.35], [x, -1.3, 1.75], 0.075); tubo([x, -1.3, 1.75], [x, -1.02, 2], 0.075);
    for (const z of [-0.75, 0.85]) tubo([x, -1.45, z], [x * 0.5, -0.72, z], 0.065);
  }
  return m;
}
const palas = (n, largo, ancho, punta, eje) => {
  const m = new Malla();
  for (let i = 0; i < n; i += 1) { m.en(0, 0, 0, (i / n) * Math.PI * 2); m.caja(0, 0, largo / 2, ancho, 0.05, largo, C.tinta).caja(0, -0.005, largo - punta / 2, ancho + 0.01, 0.06, punta, C.amarillo); }
  m.en(0, 0, 0).cil(0, -0.08, 0, ancho * 0.8, ancho * 0.55, 0.22, C.tinta, 8);
  if (eje === 'x') for (let i = 0; i < m.n * 6; i += 6) [m.f[i], m.f[i + 1]] = [m.f[i + 1], m.f[i]];
  return m;
};
export const rotor = () => palas(4, 3.7, 0.24, 0.45);
export const rotorCola = () => palas(4, 0.72, 0.13, 0.16, 'x');
/** Banderín que se recoge al conducir. */
export const banderin = () => new Malla().cil(0, 0, 0, 0.7, 0.55, 0.25, C.blanco, 10).cil(0, 0, 0, 0.09, 0.07, 3.4, C.blanco, 6).tri([0, 3.4, 0], [0, 2.1, 0], [2, 2.75, 0], C.amarillo, 1);

/* ---------- La senda del trepador ----------
   Una repisa de roca que sube al cerro en diagonal. La malla y las ruedas leen
   las mismas alturas, así que el auto pisa la roca: ni flota ni se hunde. */
const TRAZO = [[-11, -32], [-15.5, -33.6], [-20, -34], [-25, -34.6], [-29.5, -36.6]];
const senda = (() => {
  const crudo = [];
  const c = (a, b, d, e, t) => 0.5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t);
  const P = [TRAZO[0].map((v, k) => 2 * v - TRAZO[1][k]), ...TRAZO, TRAZO.at(-1).map((v, k) => 2 * v - TRAZO.at(-2)[k])];
  for (let i = 0; i < TRAZO.length - 1; i += 1) for (let j = 0; j < 20; j += 1) crudo.push([0, 1].map((k) => c(P[i][k], P[i + 1][k], P[i + 2][k], P[i + 3][k], j / 20)));
  crudo.push(TRAZO.at(-1));
  const largo = [0]; for (let i = 1; i < crudo.length; i += 1) largo.push(largo[i - 1] + Math.hypot(crudo[i][0] - crudo[i - 1][0], crudo[i][1] - crudo[i - 1][1]));
  return { crudo, largo, total: largo.at(-1) };
})();
/** Punto y dirección de la senda a s metros del arranque (en planta). */
export function enSenda(s) {
  const { crudo, largo } = senda; let i = 0;
  while (i < crudo.length - 2 && largo[i + 1] < s) i += 1;
  const [a, b] = [crudo[i], crudo[i + 1]]; const l = largo[i + 1] - largo[i]; const t = (s - largo[i]) / l;
  return { x: mezclar(a[0], b[0], t), z: mezclar(a[1], b[1], t), dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
}
const LOSA = 0.9; const LOSAS = Math.ceil(senda.total / LOSA);
// Alturas de cada rodada (izquierda y derecha) en el borde de cada losa.
const RODADAS = (() => {
  const crudas = [1, -1].map((l) => Array.from({ length: LOSAS + 1 }, (_, i) => {
    const { x, z, dir } = enSenda(i * LOSA);
    return Math.max(...[0.2, 1.05, 1.9].flatMap((o) => [-0.45, 0, 0.45].map((d) => relieve(x + dir[1] * o * l + dir[0] * d, z - dir[0] * o * l + dir[1] * d)))) + 0.12;
  }));
  // La repisa se talla casi a nivel: el lado del valle se rellena hasta el del cerro.
  const h = crudas[0].map((v, i) => Math.max(v, crudas[1][i]));
  // Un trepador sube unos 35°: donde el cerro aprieta más, la repisa arranca antes.
  for (let i = LOSAS - 1; i >= 0; i -= 1) h[i] = Math.max(h[i], h[i + 1] - LOSA * 0.7);
  // Se suaviza por encima del terreno y luego se le devuelven los escalones.
  const liso = h.map((_, i) => { let [t, w] = [0, 0]; for (let k = -5; k <= 5; k += 1) { t += h[limitar(i + k, 0, LOSAS)] * (6 - Math.abs(k)); w += 6 - Math.abs(k); } return t / w; });
  return [1, -1].map((l) => liso.map((v, i) => Math.max(v, h[i]) - (l > 0 ? 0.14 : 0) + (Math.sin(i * 2.4 + l * 1.3) * 0.5 + 0.5) * 0.3));
})();
const pisada = (l, s) => { const f = limitar(s / LOSA, 0, LOSAS - 1e-6); const i = Math.floor(f); return mezclar(RODADAS[l][i], RODADAS[l][i + 1], f - i); };
/** Altura del eje de una rueda que descansa sobre la rodada: un círculo apoyado, no un punto. */
const eje = (l, s) => { let y = -Infinity; for (let d = -0.5; d <= 0.501; d += 0.1) y = Math.max(y, pisada(l, s + d) + Math.sqrt(RUEDA.r ** 2 - d * d)); return y; };

/**
 * Postura del trepador en t (0–1): apoya las cuatro ruedas y de ahí salen el rumbo,
 * el cabeceo y el alabeo. saltos: recorrido de cada rueda [izq. del., der. del., izq. tras., der. tras.].
 */
export function enRocas(t) {
  const s = mezclar(1.8, senda.total - 1.8, limitar(t)); const { x, z, dir } = enSenda(s);
  let cab = 0; let y;
  for (let k = 0; k < 3; k += 1) {
    const b = RUEDA.z * Math.cos(cab); y = [eje(0, s + b), eje(1, s + b), eje(0, s - b), eje(1, s - b)];
    cab = -Math.asin(limitar((y[0] + y[1] - y[2] - y[3]) / (4 * RUEDA.z), -0.9, 0.9));
  }
  const alabeo = Math.asin(limitar((y[0] + y[2] - y[1] - y[3]) / (4 * RUEDA.x), -0.6, 0.6));
  const [medio, cruce] = [(y[0] + y[1] + y[2] + y[3]) / 4, (y[0] - y[1] - y[2] + y[3]) / 4];
  // El recorrido de la suspensión absorbe lo que un plano no puede: las ruedas cruzadas.
  return { p: [x, medio, z], rumbo: Math.atan2(dir[0], dir[1]), cabeceo: cab, alabeo, saltos: [cruce, -cruce, -cruce, cruce], s, ejes: y };
}

const cercaDeSenda = (x, z) => Math.min(...senda.crudo.map(([a, b]) => Math.hypot(a - x, b - z)));

/** Plano del televisor de la tienda de simuladores. */
export const PANTALLA_Z = TIENDA_SR.z - 4.92;
export const FAROLAS = [TIENDA_RH, TIENDA_SR].flatMap((t) => [-3.5, 3.5].flatMap((x) => [[t.x + x, 6.2, t.z + 1], [t.x + x, 6.6, t.z + 9]]));
export const OBSTACULOS = [];
/** Los autos del barrio: dónde se estacionan al conducir (muestra de la avenida), color y si es taxi. */
export const VECINOS = [[24, C.amarillo, true], [33, 0xf7f3ea], [45, 0x2f6fa8], [54, C.amarillo, true], [330, 0xe98a6d], [345, C.amarillo, true], [276, 0x3f9f5f]];
export const vecino = ([, col, taxi]) => auto(new Malla(), col, { taxi, techo: col });
/** Distancia del eje de la avenida al carril contrario. */
export const CONTRARIO = ANCHO / 2 - 1.2;

/** Toda la ciudad en una sola malla fija. Se detiene en cada `yield` para no bloquear la página. */
export function* ciudadPorPartes() {
  const m = new Malla(); const r = azar(7);
  const { x: X, z: Z } = TABLERO;
  // Terreno
  const paso = PASO; const nx = (2 * X) / paso; const nz = (2 * Z) / paso;
  const H = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => altura(-X + i * paso, -Z + j * paso)));
  m.en(0, 0, 0);
  const colorDe = (h, inc) => h > 20.5 ? C.nieve : inc > 1.7 || h > 16 ? C.roca : h > 9 ? 0x9aa160 : r() > 0.5 ? C.pasto : C.pasto2;
  for (let i = 0; i < nx; i += 1) for (let j = 0; j < nz; j += 1) {
    const x = -X + i * paso; const z = -Z + j * paso;
    const [a, b, c, d] = [H[i][j], H[i + 1][j], H[i + 1][j + 1], H[i][j + 1]];
    const inc = Math.max(a, b, c, d) - Math.min(a, b, c, d);
    const P = [[x, a, z], [x + paso, b, z], [x + paso, c, z + paso], [x, d, z + paso]];
    m.tri(P[0], P[1], P[2], colorDe(a, inc)).tri(P[0], P[2], P[3], colorDe(c, inc));
  }
  yield;
  // Corte de la maqueta: vetas de tierra y base de madera con su placa.
  const borde = (x0, z0, x1, z1, n) => {
    for (let k = 0; k < n; k += 1) {
      const p = (t) => [mezclar(x0, x1, t / n), mezclar(z0, z1, t / n)];
      const [a, b] = [p(k), p(k + 1)]; const [ha, hb] = [altura(...a), altura(...b)];
      const capa = (y0, y1, z0b, z1b, col) => m.cuad([a[0], y0, a[1]], [b[0], y1, b[1]], [b[0], z1b, b[1]], [a[0], z0b, a[1]], col);
      capa(ha - 0.7, hb - 0.7, ha, hb, 0x5f8540); capa(-1.6, -1.6, ha - 0.7, hb - 0.7, C.tierra); capa(-3, -3, -1.6, -1.6, C.tierra2);
    }
  };
  borde(-X, Z, X, Z, 70); borde(-X, -Z, X, -Z, 70); borde(-X, -Z, -X, Z, 48); borde(X, -Z, X, Z, 48);
  m.caja(0, -6, 0, 2 * X + 4, 3, 2 * Z + 4, C.madera).caja(0, -6.6, 0, 2 * X + 5, 0.6, 2 * Z + 5, 0xb98349);
  m.cuad([-13, -5.75, Z + 2.06], [13, -5.75, Z + 2.06], [13, -3.25, Z + 2.06], [-13, -3.25, Z + 2.06], 0xffffff, 0.35, ATLAS.placa);

  // Calzada
  const N = MUESTRAS.length;
  const lado = (i, o, y) => { const { p, dir } = enRuta(i / N); return [p[0] - dir[1] * o, p[1] + y, p[2] + dir[0] * o]; };
  const franja = (i, a, b, y, col, luz = 0) => m.cuad(lado(i, a, y), lado(i, b, y), lado(i + 1, b, y), lado(i + 1, a, y), col, luz);
  const A = ANCHO / 2;
  for (let i = 0; i < N; i += 1) {
    const pista = i / N > 0.27 && i / N < 0.42; const cerro = i / N > 0.46 && i / N < 0.8;
    franja(i, -A, A, 0.1, C.asfalto);
    if (pista) for (const l of [-1, 1]) franja(i, l * (A - 0.1), l * (A + 0.9), 0.17, i % 2 ? 0xe4432d : C.blanco);
    else {
      for (const l of [-1, 1]) {
        if (!cerro) { franja(i, l * A, l * (A + 1.7), 0.26, C.acera); m.cuad(lado(i, l * A, 0.1), lado(i + 1, l * A, 0.1), lado(i + 1, l * A, 0.26), lado(i, l * A, 0.26), C.amarillo); }
        else franja(i, l * (A - 0.45), l * (A - 0.25), 0.13, C.blanco);
      }
      if (i % 4 < 2) { franja(i, -0.24, -0.09, 0.13, C.amarillo); franja(i, 0.09, 0.24, 0.13, C.amarillo); }
    }
  }
  // Paso cebra frente al local y meta a cuadros en la pista.
  for (const i of [20]) for (let k = 0; k < 7; k += 1) { const o = -A + 0.35 + k * 1.03; m.cuad(lado(i, o, 0.14), lado(i, o + 0.55, 0.14), lado(i + 2, o + 0.55, 0.14), lado(i + 2, o, 0.14), C.blanco); }
  for (let k = 0; k < 10; k += 1) for (let j = 0; j < 2; j += 1) {
    const o = -A + k * (ANCHO / 10);
    m.cuad(lado(105 + j * 0.7, o, 0.15), lado(105 + j * 0.7, o + ANCHO / 10, 0.15), lado(105.7 + j * 0.7, o + ANCHO / 10, 0.15), lado(105.7 + j * 0.7, o, 0.15), (k + j) % 2 ? C.tinta : C.blanco);
  }

  yield;
  // Tiendas
  tienda(m, TIENDA_RH, 15, 11, 7, 0xf7f3ea, 'rh', 'nrh', 0xb9bfc0);
  m.en(TIENDA_RH.x, 0, TIENDA_RH.z);
  [[-4.6, 0xe4432d], [-1.6, 0x2f6fa8], [1.4, 0x3f9f5f]].forEach(([x, col], i) => {
    m.en(TIENDA_RH.x, 0, TIENDA_RH.z).caja(x + 0.2, 0.1, 1.6, 2.4, 0.9, 4, C.madera);
    m.en(TIENDA_RH.x + x + 0.2, 1, TIENDA_RH.z + 1.6, 0.35 * (i - 1), 0.85); auto(m, col, { grande: i !== 1 });
  });
  m.en(TIENDA_RH.x, 0, TIENDA_RH.z);
  for (let y = 1.4; y < 5; y += 1.5) { m.caja(0, y, -4.9, 13, 0.14, 1, C.madera); for (let k = 0; k < 9; k += 1) m.caja(-5.6 + k * 1.4, y + 0.14, -4.9, 0.95, 0.6 + (k % 3) * 0.18, 0.7, [0xe4432d, 0x2f6fa8, 0xffbf1f, 0x3f9f5f][(k + Math.round(y)) % 4]); }
  m.caja(0, 6.4, 0, 11, 0.12, 0.5, 0xfff1cf, 1);

  tienda(m, TIENDA_SR, 15, 11, 7, 0x2d4a73, 'sr', 'nsr', 0x3a4358);
  // Puesto de simulador: butaca, volante y pantalla grande.
  m.en(TIENDA_SR.x, 0, TIENDA_SR.z);
  m.caja(0, 0, -5.18, 14.4, 7, 0.05, 0x24344f).caja(0, 1.9, -5.05, 7.5, 4.2, 0.2, 0x0b111b);
  m.cuad([-3.56, 2, -4.92], [3.56, 2, -4.92], [3.56, 6, -4.92], [-3.56, 6, -4.92], 0xffffff, 1, ATLAS.pantalla);
  m.caja(0, 0.12, -1.4, 2, 0.2, 4.4, 0x1b2230).caja(0, 0.6, -0.4, 1.5, 0.4, 1.5, 0xe4432d).caja(0, 0.9, 0.45, 1.5, 1.7, 0.4, 0xe4432d).caja(0, 2.5, 0.5, 0.8, 0.6, 0.34, 0x1b2230);
  for (const x of [-0.85, 0.85]) m.caja(x, 0.7, -0.4, 0.2, 0.6, 1.5, 0x1b2230).caja(x, 0.2, -2.2, 0.16, 1.5, 0.16, 0xffbf1f);
  m.caja(0, 1.6, -2.2, 1.9, 0.16, 0.8, 0x1b2230);
  for (let k = 0; k < 14; k += 1) { const a = (k / 14) * Math.PI * 2; m.caja(Math.cos(a) * 0.52, 2.12 + Math.sin(a) * 0.52, -1.75, 0.24, 0.24, 0.14, 0x0e131b); }
  m.caja(0, 2.06, -1.8, 0.9, 0.14, 0.1, 0xc9ced4).caja(0, 1.95, -1.76, 0.3, 0.34, 0.12, 0xffbf1f, 0.6);
  for (const x of [-5.6, 5.6]) m.caja(x, 0.2, -3, 1.8, 1, 1.4, C.madera).caja(x, 1.2, -3, 1, 0.8, 0.8, 0x0e131b).caja(x, 6.2, -1, 0.3, 0.12, 7, 0x7fd8ff, 1);

  // Zonas que se quedan libres de casas.
  const libre = (x, z, rad) => Math.abs(x) < X - 4 && Math.abs(z) < Z - 4 && altura(x, z) < 6.5
    && !OBSTACULOS.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + rad);
  const tapa = (x, z, rad, alto = 0) => OBSTACULOS.push({ x, z, r: rad, alto });
  for (const t of [TIENDA_RH, TIENDA_SR]) { tapa(t.x - 4, t.z, 6, 13); tapa(t.x + 4, t.z, 6, 13); }
  const reservado = [[-28, 41, 14], [31, 41, 13], [62, 30, 15], [60, -4, 11], [45, 8, 10], [-9, 8, 10]];
  const puesto = (x, z, rad) => libre(x, z, rad) && !reservado.some(([a, b, c]) => Math.hypot(a - x, b - z) < c) && cercania(x, z).d > rad + ANCHO / 2 + 1.6;

  // Basílica de dos torres, en el centro.
  m.en(13, altura(13, 8), 8).caja(0, 0, -3, 7, 6.5, 11, 0xddd8cc);
  m.cuad([-3.8, 6.3, 2.6], [0, 9.6, 2.6], [0, 9.6, -8.6], [-3.8, 6.3, -8.6], C.teja).cuad([3.8, 6.3, 2.6], [0, 9.6, 2.6], [0, 9.6, -8.6], [3.8, 6.3, -8.6], C.teja);
  for (const x of [-3, 3]) {
    m.caja(x, 0, 3.2, 2.6, 11, 2.6, 0xe9e4da).caja(x, 11, 3.2, 2.9, 0.4, 2.9, C.blanco).cil(x, 11.4, 3.2, 1.5, 0, 4.6, 0x8fa3a5, 8);
    for (const y of [4.4, 7.8]) ventana(m, x, y, 4.5, 0.9, 1.7, 1);
  }
  m.caja(0, 0, 2.8, 4, 7.4, 1.6, 0xddd8cc).caja(0, 0, 3.62, 1.7, 3, 0.1, 0x7b5139);
  m.cuad([-0.9, 4.4, 3.66], [0.9, 4.4, 3.66], [0.9, 6.2, 3.66], [-0.9, 6.2, 3.66], 0xffb648, 1);
  tapa(13, 5, 8, 17);
  // Parque con laguna.
  m.en(-9, 0, 8).cil(0, 0.02, 0, 5.4, 5.2, 0.12, C.acera, 18).cil(0, 0.1, 0, 4.5, 4.5, 0.1, 0x58b4cf, 18);
  tapa(-9, 8, 5.5);
  for (let k = 0; k < 14; k += 1) { const a = (k / 14) * 6.28; const [x, z] = [-9 + Math.cos(a) * 7.6, 8 + Math.sin(a) * 6.6]; if (Math.abs(x - TIENDA_SR.x) > 9.5 || Math.abs(z - TIENDA_SR.z) > 8) arbol(m, x, z, r, 0.9); }
  // El Panecillo y su figura alada.
  const py = altura(50, -33);
  m.en(50, py - 0.4, -33, 0.25).cil(0, 0, 0, 2.4, 2, 2, C.acera, 10).cil(0, 2, 0, 1.4, 0.55, 4.2, 0xc3cbd0, 8).bola(0, 6.9, 0, 0.62, 0xc3cbd0, 0, 1.1, 0);
  for (const l of [-1, 1]) m.tri([l * 0.4, 5.9, -0.2], [l * 2.8, 8.6, -0.6], [l * 1.1, 4.4, -0.3], 0xdfe5e8).tri([l * 0.4, 5.9, -0.2], [l * 1.1, 4.4, -0.3], [l * 0.5, 4.2, 0.2], 0xc3cbd0);

  yield;
  // Casas a los lados de la avenida y rellenando manzanas.
  for (const o of [8.6, 16]) for (let i = 0; i < N; i += 5) for (const l of [-1, 1]) {
    const [x, , z] = lado(i, l * (o + r() * 0.6), 0);
    if (!puesto(x, z, 3.6)) continue;
    const { dir } = enRuta(i / N);
    const giro = Math.atan2(dir[1] * l, -dir[0] * l);
    const pisos = r() > 0.83 && altura(x, z) < 1 ? 3 + Math.floor(r() * 3) : 0;
    if (pisos) edificio(m, x, z, giro, r, pisos); else casa(m, x, z, giro, r);
    tapa(x, z, 3.5, pisos ? pisos * 2.5 + 4.5 : 13);
  }
  // Grada y neumáticos en la curva de la pista.
  m.en(63.5, 0, 9, -Math.PI / 2);
  for (let k = 0; k < 4; k += 1) { m.caja(0, k * 0.7, -1.2 * k, 13, 0.7, 1.2, k % 2 ? 0x2f6fa8 : C.blanco); for (let j = 0; j < 11; j += 1) if (r() > 0.3) m.caja(-5.6 + j * 1.1, 0.7 + k * 0.7, -1.2 * k, 0.45, 0.95, 0.4, MUROS[2 + Math.floor(r() * 6)]); }
  for (let i = 96; i < 146; i += 2) { const [x, , z] = lado(i, -A - 1.9, 0); m.en(x, altura(x, z), z).cil(0, 0, 0, 0.62, 0.62, 0.55, i % 4 ? 0x23272c : 0xe4432d, 9).cil(0, 0.55, 0, 0.62, 0.62, 0.5, i % 4 ? C.blanco : 0x23272c, 9); }
  yield;
  // Rocas del trepador
  for (let k = 0; k < 44; k += 1) {
    const t = r(); const x = mezclar(-13, -24, t) + (r() - 0.5) * 9; const z = mezclar(-30, -42, t) + (r() - 0.5) * 6;
    if (cercania(x, z).d < 5.5) continue;
    const s = 0.5 + r() * 1.3; const giro = r() * 6;
    if (cercaDeSenda(x, z) < 2.3 + s) continue;
    m.en(x, altura(x, z), z, giro).bola(0, -s * 0.2, 0, s, [0x9b9183, 0x857b6d, 0xb0a695][k % 3], k, 0.75, 0.22);
  }
  m.en(0, 0, 0);
  const corte = (i) => {
    const { x, z, dir } = enSenda(i * LOSA); const [a, b] = [RODADAS[0][i], RODADAS[1][i]];
    const en = (o, y) => [x + dir[1] * o, y, z - dir[0] * o]; const azaroso = (n) => Math.sin(i * n) * 0.5 + 0.5;
    // Del valle al cerro: pie, dos hileras de peñascos, orilla, las dos rodadas y la orilla interior.
    const pie = 1.95 + limitar((a - relieve(...en(4, 0).filter((_, k) => k !== 1))) * 0.55, 0.9, 3.6);
    const q = en(pie, 0); const abajo = relieve(q[0], q[2]) - 0.7; const w = en(-2.9, 0);
    const media = (t, n) => en(mezclar(1.95, pie, t) + azaroso(n) * 0.9 - 0.25, mezclar(a - 0.12, abajo, t * 0.92 + azaroso(n + 1.7) * 0.16));
    return [[q[0], abajo, q[2]], media(0.68, 2.3), media(0.3, 3.9), en(1.95 + azaroso(3.7) * 0.3, a - 0.12), en(1.05, a), en(-1.05, b), en(-1.95, b - 0.12), [w[0], relieve(w[0], w[2]) - 0.7, w[2]]];
  };
  for (let i = 0; i < LOSAS; i += 1) {
    const [a, b] = [corte(i), corte(i + 1)];
    for (let k = 0; k < 7; k += 1) {
      const col = k < 3 || k === 6 ? [0x8f8678, 0x857b6d, 0x9b9183, 0x7d7467][(i * 3 + k * 2 + (i >> 2)) % 4] : [0xb0a695, 0xa59a8a, 0xbab09f][(i * 2 + k) % 3];
      if ((i + k) % 2) m.tri(a[k], a[k + 1], b[k + 1], col).tri(a[k], b[k + 1], b[k], col); else m.tri(a[k], a[k + 1], b[k], col).tri(a[k + 1], b[k + 1], b[k], col);
    }
  }
  // Las dos puntas de la senda se cierran con roca.
  for (const i of [0, LOSAS]) { const c = corte(i); for (let k = 1; k < 7; k += 1) m.tri(c[0], c[k], c[k + 1], 0x857b6d); }
  yield;
  // Arboledas
  const troncos = [];
  for (let k = 0; k < 430; k += 1) {
    const x = (r() * 2 - 1) * (X - 2); const z = (r() * 2 - 1) * (Z - 2); const h = altura(x, z);
    if (h > 13 || cercania(x, z).d < 7 || OBSTACULOS.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.9)) continue;
    if (Math.hypot(x + 18, z + 35) < 8 || (Math.abs(x + 29) < 16 && z > 32 && z < 46) || (Math.abs(x - 30) < 13 && z > 32)) continue;
    if (h < 0.5 && r() > 0.5) continue;
    arbol(m, x, z, r); troncos.push([x, z, 0.3]);
  }
  yield;
  // Farolas y la señal de la avenida. Los autos van aparte, porque circulan.
  for (let i = 4; i < N; i += 24) {
    const [x, y, z] = lado(i, A + 1.2, 0.2); const { dir } = enRuta(i / N);
    m.en(x, y, z, Math.atan2(-dir[0], -dir[1])).cil(0, 0, 0, 0.12, 0.08, 5.4, C.tinta, 6).caja(-0.9, 5.3, 0, 2, 0.12, 0.14, C.tinta).caja(-1.7, 5.12, 0, 0.8, 0.2, 0.36, 0xffc765, 1);
    const [lx, ly, lz] = lado(i, A - 0.6, 5); FAROLAS.push([lx, ly, lz]);
  }
  for (const [i] of VECINOS) {
    const [x, , z] = lado(i, -CONTRARIO, 0);
    const { dir } = enRuta(i / N); for (const d of [-1, 1]) troncos.push([x + dir[0] * d, z + dir[1] * d, 0.9]);
  }
  m.en(-12.6, 0.2, 21.6, 0.15).cil(0, 0, 0, 0.1, 0.1, 4.6, C.tinta, 6).caja(0, 3.7, 0.06, 5, 1.35, 0.12, C.tinta);
  m.cuad([-2.4, 3.78, 0.14], [2.4, 3.78, 0.14], [2.4, 4.97, 0.14], [-2.4, 4.97, 0.14], 0xffffff, 0.45, ATLAS.calle);
  // Troncos, autos parados y la senda también se sienten al conducir.
  for (const [x, z, rad] of troncos) OBSTACULOS.push({ x, z, r: rad, alto: 0 });
  for (let s = 1; s < senda.total; s += 1.6) { const { x, z } = enSenda(s); OBSTACULOS.push({ x, z, r: 1.9, alto: 0 }); }
  return m;
}

/** La ciudad de una sola vez. */
export function ciudad() {
  const obra = ciudadPorPartes(); let parte = obra.next();
  while (!parte.done) parte = obra.next();
  return parte.value;
}
