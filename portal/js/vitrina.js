// La repisa: un segundo tablero en L que rodea la maqueta. Aquí solo hay medidas y
// guion, sin navegador, para poder probarlo. Una unidad ≈ un metro de la ciudad.
import { GUION, mezclar, limitar, suave } from './avenida.js';

/** Altura de la repisa y centro de cada brazo. */
export const REPISA = { y: -1.5, zRC: 64, xSim: 92, x0: -74, x1: 102, z0: -56, z1: 74 };
// El cielo pasa de azul a naranja entre el camión y el jet, sin quedarse en gris.
const HORA_RC = [4, 4, 4.03, 4.06, 4.2, 4.8, 5.05];
export const PRIMERA_RC = 10;
export const PRIMERA_SIM = 18;

const rc = (id, palabra, w, extra = {}) => ({ id, palabra, w, fotos: [{ src: id, w }], ...extra });
/** w: ancho del producto; gesto: cómo llega; alza: altura a la que descansa. */
export const PIEZAS = [
  rc('tmaxx', 'T-MAXX', 9.6, { gesto: 'salta', alza: 2.6 }),
  rc('defender', 'DEFENDER', 9.6, { gesto: 'trepa', alza: 1.75 }),
  { id: 'lancia', palabra: 'TAMIYA', gesto: 'rueda', alza: 0, fotos: [{ src: 'lancia-caja', w: 7.4, x: -1.4, z: -2.2 }, { src: 'lancia-chasis', w: 6.6, x: 1.9, z: 0.6 }] },
  rc('excavadora', 'CAT', 10.4, { gesto: 'quieto', alza: 0 }),
  rc('camion', 'GRAND HAULER', 9.4, { gesto: 'rueda', alza: -0.1 }),
  rc('jet', 'PHANTOM', 11.4, { gesto: 'vuela', alza: 2.4 }),
  rc('mcx2', 'BLADE', 9, { gesto: 'flota', alza: 1.5 }),
  rc('tripode', 'TRÍPODE', 6.6, { alza: 0.35 }),
  rc('cockpit', 'COCKPIT', 7.2, { alza: 0.35 }),
  rc('g29', 'G29', 7.8, { alza: 1.9 }),
  rc('r3', 'MOZA R3', 8.2, { alza: 1.2 }),
  rc('r5', 'MOZA R5', 6.4, { alza: 1.9 }),
  rc('r9', 'MOZA R9', 6.8, { alza: 0.8 }),
  rc('r12', 'MOZA R12', 7, { alza: 0.8 }),
].map((p, i) => {
  const sim = i > 6; const j = i - 7;
  return { ...p, sim, u: sim ? PRIMERA_SIM + j : PRIMERA_RC + i, x: sim ? REPISA.xSim : -60 + 20 * i, z: sim ? 40 - 14 * j : REPISA.zRC, giro: sim ? Math.PI / 2 : 0 };
});

/** De coordenadas de una pieza (x: derecha, z: hacia el público) a la maqueta. */
export const enPieza = (p, x, y, z) => [p.x + x * Math.cos(p.giro) + z * Math.sin(p.giro), REPISA.y + y, p.z - x * Math.sin(p.giro) + z * Math.cos(p.giro)];

/* La calle de la repisa: recta, esquina y recta. */
const RECTA = 150; const R = 8; const ESQUINA = (R * Math.PI) / 2;
export function enCalleRepisa(d) {
  const y = REPISA.y + 0.14;
  if (d < RECTA) return { p: [-60 + d, y, 70], rumbo: Math.PI / 2 };
  if (d < RECTA + ESQUINA) { const a = (d - RECTA) / R; return { p: [90 + Math.sin(a) * R, y, 62 + Math.cos(a) * R], rumbo: Math.PI / 2 + a }; }
  return { p: [98, y, 62 - (d - RECTA - ESQUINA)], rumbo: Math.PI };
}
const HITOS = [[8, -16], [9, -10], ...PIEZAS.map((p) => [p.u, (p.sim ? RECTA + ESQUINA + 62 - p.z : p.x + 60) + 4.5]), [17, 146], [25, 274]].sort((a, b) => a[0] - b[0]);
/** Cuánto ha avanzado el autito por la repisa. */
export function avanceRepisa(u) {
  let i = 0; while (i < HITOS.length - 2 && HITOS[i + 1][0] <= u) i += 1;
  const [a, b] = [HITOS[i], HITOS[i + 1]];
  return mezclar(a[1], b[1], suave(a[0], b[0], u));
}

/** Postura de una pieza cuando la cámara va por u: { x, y, giro, e }, medida desde su sitio. */
export function gesto(p, u, t) {
  const d = limitar(u - p.u, -1, 1); const llega = suave(-0.95, -0.12, d);
  switch (p.gesto) {
    case 'salta': return { x: d * 7, y: p.alza - d * d * 11 + Math.sin(t * 1.3) * 0.12, giro: -d * 0.55 + 0.06, e: 1 };
    case 'trepa': return { x: 0, y: p.alza + Math.sin(t * 0.9) * 0.05, giro: Math.sin(t * 0.9) * 0.018 + (1 - llega) * 0.1, e: 1 };
    case 'rueda': return { x: (llega - 1) * 7, y: p.alza, giro: 0, e: 1 };
    case 'vuela': return { x: d * 13, y: p.alza + Math.abs(d) * 5 + Math.sin(t * 1.1) * 0.35, giro: Math.sin(t * 0.8) * 0.035 + d * 0.16, e: 1 };
    case 'flota': return { x: Math.sin(t * 0.7) * 0.5, y: p.alza + (1 - llega) * 5 + Math.sin(t * 1.6) * 0.3, giro: Math.sin(t * 0.7) * 0.05, e: 1 };
    default: { const k = llega; const rebote = p.sim ? mezclar(0.72, 1, k) + Math.sin(k * Math.PI) * 0.07 : 1; return { x: 0, y: p.alza, giro: 0, e: rebote }; }
  }
}

/** Planos de la repisa, a continuación de los de la avenida. La hora sigue: 3 amanece, 4 día, 6 noche. */
const de = (p) => {
  const lejos = p.sim ? 21.5 : 25;
  return { u: p.u, s: 1.125, hora: p.sim ? 6 : HORA_RC[p.u - PRIMERA_RC], ojo: enPieza(p, p.sim ? 1.2 : -1.6, p.sim ? 6.2 : 6.8, lejos), mira: enPieza(p, 0, 3.7, 0), campo: 34, borroso: 1.15, pieza: true };
};
export const GUION_REPISA = [
  { u: 9, s: 1.125, hora: 4, ojo: [-34, 17, 122], mira: [-22, 2, 58], campo: 38, borroso: 0.8 },
  ...PIEZAS.filter((p) => !p.sim).map(de),
  { u: 17, s: 1.125, hora: 5.7, ojo: [141, 19, 78], mira: [84, 0, 18], campo: 38, borroso: 0.8 },
  ...PIEZAS.filter((p) => p.sim).map(de),
  { u: 25, s: 1.125, hora: 8, ojo: [118, 74, 132], mira: [14, 0, 14], campo: 40, borroso: 0.8 },
];
GUION.push(...GUION_REPISA);
