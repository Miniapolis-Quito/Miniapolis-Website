// Geometría de la repisa: el tablero en L, su calle y el terreno de cada pieza.
import { Malla } from './maqueta-malla.js?v=99628a2381db';
import { PIEZAS, REPISA, MESA, TALUD, TARIMA, CAJA, VIA, CIRCUITOS, enCircuito, enPieza } from './vitrina.js?v=99628a2381db';

const C = { pasto: 0x86ad55, pasto2: 0x749c4b, tierra: 0x9a6a48, tierra2: 0x7b5139, arena: 0xc49a68, roca: 0x8f8678, roca2: 0xb0a695, asfalto: 0x4a5058, acera: 0xcfd2cf, blanco: 0xf7f3ea, tinta: 0x14263d, amarillo: 0xffbf1f, madera: 0xd6a469, madera2: 0xb98349, rojo: 0xe4432d, azul: 0x2f6fa8, verde: 0x3f9f5f, piso: 0x2b3a5c, piso2: 0x334569 };

/** Suelo inclinado hacia la cámara, con los costados en caída. */
function cuesta(m, [z0, y0, z1, y1], x0, x1, cae, col, lado) {
  const [a, b, c, d] = [[x0, y0, z0], [x1, y0, z0], [x1 - cae * 0.4, y1, z1], [x0 + cae * 0.4, y1, z1]];
  const [e, f, g, h] = [[x0 - cae * 0.3, 0, z0 + cae * 0.4], [x1 + cae * 0.3, 0, z0 + cae * 0.4], [x1 + cae, 0, z1 - cae * 0.4], [x0 - cae, 0, z1 - cae * 0.4]];
  return m.cuad(a, b, c, d, col).cuad(e, f, b, a, lado).cuad(f, g, c, b, lado).cuad(h, e, a, d, lado).cuad(g, h, d, c, lado);
}

/** Pinta y levanta el terreno de cada pieza, con el origen ya puesto en ella. */
const TERRENO = {
  tmaxx(m) {
    m.cil(0.5, 0.02, -1, 9.4, 9, 0.16, C.tierra, 14);
    // Talud de tierra en el que apoya las cuatro ruedas; a los lados, piedras.
    cuesta(m, TALUD, -8.4, 8.4, 1.8, C.tierra, C.tierra2);
    m.bola(10, 0, 1.6, 1.3, C.arena, 3, 0.6).bola(9.2, 0, 3.8, 0.7, C.tierra2, 5, 0.6).bola(-9.9, 0, 3.4, 0.9, C.arena, 9, 0.6).bola(-10.8, 0, 0.8, 1.4, C.roca2, 4, 0.7);
  },
  defender(m) {
    m.cil(0, 0, -0.6, 7, 6, 1.8, C.roca, 11).cil(0.4, 0, 1, 5.4, 4.6, 1.2, 0x9b9183, 9);
    [[-7.6, -2, 2.3], [7.4, -2.4, 2.7], [-6.4, 2.2, 1.2], [6.2, 2, 1.4], [8.6, 1.4, 0.8], [-8.8, 1, 0.9]].forEach(([x, z, r], i) => m.bola(x, r * 0.3, z, r, [C.roca2, 0x857b6d, C.roca][i % 3], i, 0.8, 0.22));
    for (const [x, z, h] of [[-9, -5.6, 5.4], [9.2, -5.8, 6.2], [7, -7.4, 4.6]]) m.cil(x, 0, z, 0.22, 0.18, 1.4, 0x86603f, 5).cil(x, 1.2, z, 1.7, 0, h * 0.55, 0x3f7a4c, 7).cil(x, 1.2 + h * 0.3, z, 1.2, 0, h * 0.5, 0x4f8a45, 7);
  },
  lancia(m) {
    m.caja(0, 0, -1.2, 18, 0.12, 8.6, C.asfalto);
    for (let i = 0; i < 12; i += 1) for (const z of [-5.7, 3.2]) m.caja(-8.25 + i * 1.5, 0, z, 1.5, 0.24, 0.7, i % 2 ? C.rojo : C.blanco);
    // Plataforma del chasis y volumen de la caja (el frente y la tapa los pone la foto).
    cuesta(m, TARIMA, -0.2, 6.6, 0.12, 0xe9e4da, C.rojo);
    const [c, s] = [Math.cos(CAJA.giro), Math.sin(CAJA.giro)]; const v = (x, y, z) => [CAJA.x + x * c + z * s, CAJA.y + y, CAJA.z - x * s + z * c];
    const [a, h, d] = [CAJA.w / 2 - 0.01, CAJA.h - 0.02, CAJA.d]; const T = 0x1d1d1f;
    for (const x of [-a, a]) m.cuad(v(x, 0, -0.02), v(x, 0, -d), v(x, h * 0.26, -d), v(x, h * 0.26, -0.02), T).cuad(v(x, h * 0.26, -0.02), v(x, h * 0.26, -d), v(x, h, -d), v(x, h, -0.02), 0xa92a18);
    m.cuad(v(-a, 0, -0.02), v(a, 0, -0.02), v(a, h, -0.02), v(-a, h, -0.02), T).cuad(v(-a, 0, -d), v(a, 0, -d), v(a, h, -d), v(-a, h, -d), T).cuad(v(-a, h, -0.02), v(a, h, -0.02), v(a, h, -d), v(-a, h, -d), T);
    for (let i = 0; i < 2; i += 1) for (let j = 0; j < 10; j += 1) m.caja(-7.6 + i * 0.75, 0.12, -4.9 + j * 0.75, 0.75, 0.02, 0.75, (i + j) % 2 ? C.tinta : C.blanco);
    for (const [x, z] of [[8.2, -3.4], [8.2, -1.8], [7.4, -4.7], [-8.2, -4.8]]) m.cil(x, 0.12, z, 0.75, 0.75, 0.55, 0x23272c, 10).cil(x, 0.67, z, 0.75, 0.75, 0.55, C.blanco, 10).cil(x, 1.22, z, 0.75, 0.75, 0.5, C.rojo, 10);
  },
  excavadora(m) {
    m.cil(0, 0.02, -1, 9.4, 9.2, 0.14, C.arena, 13);
    m.cil(-7.4, 0, -4, 3.2, 0, 3, C.tierra, 9).cil(7.8, 0, -4.6, 2.5, 0, 2.2, C.tierra2, 8).cil(-7.6, 0, 1.4, 1.5, 0, 1.1, C.tierra, 7);
    for (const [x, z] of [[6.8, 2], [8.4, 0.8], [-3.4, 2.6]]) m.caja(x, 0.1, z, 0.9, 0.1, 0.9, C.tinta).cil(x, 0.2, z, 0.36, 0.06, 1.2, 0xf0622d, 8).cil(x, 0.55, z, 0.29, 0.21, 0.24, C.blanco, 8);
  },
  camion(m) {
    m.caja(0, 0, -0.8, 19, 0.12, 8.4, C.asfalto);
    for (let i = 0; i < 7; i += 1) m.caja(-8.4 + i * 2.8, 0.12, 2.6, 1.5, 0.02, 0.22, C.blanco);
    [[-7.4, 0, C.rojo], [-7.4, 2.5, C.azul], [7.8, 0, C.verde], [7.8, 2.5, C.amarillo]].forEach(([x, y, col], k) => { m.caja(x, y + 0.12, -6.4, 5.6, 2.4, 2.4, col); for (let i = 0; i < 9; i += 1) m.caja(x - 2.4 + i * 0.6, y + 0.3, -5.16, 0.16, 2, 0.08, k % 2 ? C.tinta : C.blanco); });
  },
  jet(m) {
    m.caja(0, 0, -0.8, 20, 0.12, 7.6, 0x5a626c);
    for (let i = 0; i < 6; i += 1) m.caja(-8.2 + i * 3.3, 0.12, -0.8, 1.9, 0.02, 0.34, C.blanco);
    for (let i = 0; i < 9; i += 1) for (const z of [-4.3, 2.7]) m.cil(-9 + i * 2.25, 0.1, z, 0.14, 0.14, 0.3, 0x9fe3ff, 6, 1);
    m.cil(8.6, 0, -6.6, 0.9, 0.7, 5, C.blanco, 8).cil(8.6, 5, -6.6, 1, 1.5, 1.2, 0x31485c, 8).cil(8.6, 6.2, -6.6, 1.7, 1.5, 0.3, C.rojo, 8);
    m.cil(-6.4, 0, -5.6, 0.08, 0.08, 4.4, C.tinta, 6);
  },
  mcx2(m) {
    m.cil(0, 0, -1, 6.6, 6.4, 0.3, 0x5a626c, 22).cil(0, 0.3, -1, 5.7, 5.7, 0.03, C.amarillo, 22).cil(0, 0.33, -1, 5.1, 5.1, 0.03, 0x5a626c, 22);
    m.caja(-1.5, 0.36, -1, 0.8, 0.03, 4.4, C.blanco).caja(1.5, 0.36, -1, 0.8, 0.03, 4.4, C.blanco).caja(0, 0.36, -1, 2.4, 0.03, 0.8, C.blanco);
    for (let i = 0; i < 10; i += 1) { const a = (i / 10) * 6.283; m.cil(Math.cos(a) * 6.1, 0.3, -1 + Math.sin(a) * 6.1, 0.18, 0.14, 0.3, 0xffd27a, 6, 1); }
    for (const [x, z] of [[-9, -5], [9, -5.4], [8.8, 1.6]]) m.cil(x, 0, z, 0.2, 0.16, 1.5, 0x86603f, 5).bola(x, 2.6, z, 1.5, 0x4f8a45, x);
  },
};

/** Set de un simulador: tarima, pared de color encendida y marco de luz. */
const PAREDES = [0xffbf1f, 0x9ed4e6, 0xe98a6d, 0xa9ca72, 0xffbf1f, 0x9ed4e6, 0xe98a6d];
function set(m, i, p) {
  m.caja(0, 0, -1.4, 12.6, 0.35, 9.6, 0xe9e4da).caja(0, 0.35, -5.9, 12.6, 9.6, 0.4, PAREDES[i], 0.38);
  for (const x of [-6.4, 6.4]) m.caja(x, 0.3, -5.7, 0.22, 9.8, 0.5, 0xfff1cf, 1);
  m.caja(0, 9.95, -5.7, 13, 0.22, 0.5, 0xfff1cf, 1);
  // Circuito en relieve sobre la pared, un tono más oscuro que ella, con su línea de meta.
  const n = CIRCUITOS[i].puntos.length; const tono = PAREDES[i]; const via = [16, 8, 0].reduce((c, b) => c | (Math.round(((tono >> b) & 255) * 0.72) << b), 0);
  const franja = (a, b, o0, o1, z, col) => { const v = (k, o) => { const q = enCircuito(i, k / n, o); return [q.x, q.y, z]; }; m.cuad(v(a, o1), v(a, o0), v(b, o0), v(b, o1), col, 0.3); };
  for (let k = 0; k < n; k += 1) franja(k, k + 1, -VIA / 2, VIA / 2, -5.67, via);
  for (let k = 0; k < 4; k += 1) for (let j = 0; j < 2; j += 1) franja(j * 0.28, (j + 1) * 0.28, -VIA / 2 + (k * VIA) / 4, -VIA / 2 + ((k + 1) * VIA) / 4, -5.65, (k + j) % 2 ? C.tinta : C.blanco);
  m.cil(0, 0.35, 0.2, 5.6, 5.6, 0.04, 0xf3dcae, 30, 0.12);
  if (p.id === 'r5') m.cil(0, 0.39, -0.6, 3.6, 3.4, 1.22, C.blanco, 26);
  else if (!['tripode', 'cockpit'].includes(p.id)) {
    m.caja(0, MESA - 0.28, -1.3, 10, 0.28, 4.4, C.madera).caja(0, MESA - 0.7, -3.2, 9.4, 0.42, 0.2, C.madera2);
    for (const x of [-4.6, 4.6]) for (const z of [-3.2, 0.6]) m.caja(x, 0.35, z, 0.3, MESA - 0.63, 0.3, C.tinta);
    // Atril para que el volante suelto no quede en equilibrio.
    if (p.fotos.length === 3) m.caja(-2.4, MESA, -1.5, 2, 0.24, 0.9, 0x23272c).caja(-2.4, MESA, -1.75, 0.5, 1.7, 0.2, 0x23272c);
  }
  m.cil(5.2, 0.35, -4.2, 0.7, 0.55, 1, C.blanco, 9).bola(5.2, 2.2, -4.2, 1.15, 0x4f8a45, i, 1.2);
  if (i % 2) m.caja(-5, 0.35, -4.2, 1.2, 2.2, 1.6, C.tinta).caja(-5, 1.9, -3.36, 0.7, 0.1, 0.06, 0x7fd8ff, 1);
  else for (let k = 0; k < 3; k += 1) m.cil(-5, 0.35 + k * 0.6, -4.1, 0.85, 0.85, 0.55, k % 2 ? C.blanco : 0x23272c, 11);
}

/** Focos de los sets: solo cuentan cuando la cámara está en la repisa. */
export const FOCOS = PIEZAS.filter((p) => p.sim).flatMap((p) => [enPieza(p, -3.4, 8.4, 2.2), enPieza(p, 3.4, 8.4, 2.2)]);

/** Lo que se mueve en la pista del jet: la manga de viento y el radar de la torre. */
export const MANGA = [-6.4, 4.1, -5.6]; export const RADAR = [8.6, 6.5, -6.6];
export const manga = () => new Malla().cil(0, 0, 0, 0.42, 0.34, 0.8, C.rojo, 8, 0, 'x').cil(0.8, 0, 0, 0.34, 0.27, 0.8, C.blanco, 8, 0, 'x').cil(1.6, 0, 0, 0.27, 0.2, 0.8, C.rojo, 8, 0, 'x');
export const radar = () => new Malla().cil(0, 0, 0, 0.12, 0.12, 0.6, C.tinta, 6).caja(0, 0.5, 0, 2.4, 0.6, 0.14, C.blanco).caja(0, 0.62, 0.1, 2, 0.36, 0.08, C.rojo);

/** Autito de pared: se ve desde arriba, con el morro hacia +x. */
export const deParedes = () => [C.rojo, C.tinta].map((col) => {
  const m = new Malla(); m.caja(0, -0.13, 0.06, 0.66, 0.26, 0.12, col, 0.35).caja(-0.04, -0.1, 0.15, 0.26, 0.2, 0.08, C.blanco, 0.5);
  for (const x of [-0.2, 0.2]) for (const y of [-0.19, 0.13]) m.caja(x, y, 0.05, 0.16, 0.06, 0.1, 0x23272c);
  return m;
});

export function repisa() {
  const m = new Malla(); const { y, x0, x1, z0, z1 } = REPISA; const zi = REPISA.zRC - 9; const xi = REPISA.xSim - 9;
  let a = 11; const r = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  m.en(0, y, 0);
  // Suelo: césped junto a los autos y baldosa oscura junto a los simuladores.
  const suelo = (xa, xb, za, zb, colores) => { for (let x = xa; x < xb - 0.01; x += 2) for (let z = za; z < zb - 0.01; z += 2) { const [e, f] = [Math.min(x + 2, xb), Math.min(z + 2, zb)]; m.tri([x, 0, z], [e, 0, z], [e, 0, f], colores[r() > 0.5 ? 1 : 0]).tri([x, 0, z], [e, 0, f], [x, 0, f], colores[r() > 0.5 ? 1 : 0]); } };
  suelo(x0, 80, zi, z1, [C.pasto, C.pasto2]); suelo(80, x1, zi, z1, [C.piso, C.piso2]); suelo(xi, x1, z0, zi, [C.piso, C.piso2]);
  // Canto del tablero, con las mismas vetas y la misma madera que la maqueta.
  for (const [xa, xb, za, zb] of [[x0, x1, zi, z1], [xi, x1, z0, zi]]) {
    const [cx, cz, w, d] = [(xa + xb) / 2, (za + zb) / 2, xb - xa, zb - za];
    m.caja(cx, -0.72, cz, w, 0.7, d, 0x5f8540).caja(cx, -1.6, cz, w, 0.9, d, C.tierra).caja(cx, -2.6, cz, w, 1, d, C.tierra2);
    m.caja(cx, -5, cz, w + 2.4, 2.4, d + 2.4, C.madera).caja(cx, -5.6, cz, w + 3.2, 0.6, d + 3.2, C.madera2);
  }
  // La calle por la que va el autito.
  const A = 2.7; const tira = (o0, o1, h, col, paso, llena = paso) => {
    for (let x = x0; x < 90; x += paso) m.cuad([x, h, 70 + o0], [Math.min(x + llena, 90), h, 70 + o0], [Math.min(x + llena, 90), h, 70 + o1], [x, h, 70 + o1], col);
    for (let z = z0; z < 62; z += paso) m.cuad([98 + o0, h, z], [98 + o1, h, z], [98 + o1, h, Math.min(z + llena, 62)], [98 + o0, h, Math.min(z + llena, 62)], col);
    const q = (g, o) => [90 + Math.sin(g) * (8 + o), h, 62 + Math.cos(g) * (8 + o)]; const n = 10; const k = Math.PI / 2 / n;
    for (let i = 0; i < n; i += 1) if (llena === paso || i % 2) m.cuad(q(i * k, o0), q((i + 1) * k, o0), q((i + 1) * k, o1), q(i * k, o1), col);
  };
  tira(-A, A, 0.1, C.asfalto, 8); tira(-A - 0.5, -A, 0.2, C.acera, 8); tira(A, A + 0.5, 0.2, C.acera, 8); tira(-0.1, 0.1, 0.13, C.amarillo, 3, 1.6);
  PIEZAS.forEach((p, i) => {
    m.en(p.x, y, p.z, p.giro);
    if (p.sim) set(m, i - 7, p); else TERRENO[p.id](m);
  });
  return m;
}
