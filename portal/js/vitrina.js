// La repisa: un segundo tablero en L que rodea la maqueta. Aquí solo hay medidas y
// guion, sin navegador, para poder probarlo. Una unidad ≈ un metro de la ciudad.
import { GUION, mezclar, limitar, suave } from './avenida.js';

/** Altura de la repisa y centro de cada brazo. */
export const REPISA = { y: -1.5, zRC: 64, xSim: 92, x0: -74, x1: 102, z0: -56, z1: 74 };
// El cielo pasa de azul a naranja entre el camión y el jet, sin quedarse en gris.
const HORA_RC = [4, 4, 4.03, 4.06, 4.2, 4.8, 5.05];
export const PRIMERA_RC = 10;
export const PRIMERA_SIM = 18;

/** Altura de las mesas de los simuladores. */
export const MESA = 2.7;
/* Sombra de apoyo de un objeto ancho y bajo; sin ella, nada parece apoyado. */
const BASE = [[0.5, 0.03, 1.02, 0.3]];
/**
 * Cada pieza lleva sus fotos recortadas. De cada una: ancho, sitio (x, z) y altura (y) de la
 * superficie en que descansa. pies: sombras de contacto [x, alto en la foto, ancho, fondo] en
 * proporción al ancho; las fotos que no las llevan conservan la sombra del original.
 * aire: la misma foto sin sombra, para cuando no toca el suelo. gesto: cómo llega.
 */
const kit = (base, wBase) => [
  { src: base, w: wBase, x: 1.9, y: MESA, z: -1.2, pies: [[0.62, 0.05, 0.75, 0.3]] },
  { src: 'r9-volante', w: 3.6, x: -2.4, y: MESA + 0.12, z: -1.1, pies: [[0.5, 0.02, 0.62, 0.26]] },
  { src: 'r9-pedales', w: 4.3, x: -0.4, y: 0.37, z: 2.6, pies: [[0.5, 0.1, 1, 0.42]] },
];
export const PIEZAS = [
  { id: 'tmaxx', palabra: 'T-MAXX', gesto: 'salta', fotos: [{ src: 'tmaxx', aire: 'tmaxx-solo', w: 9.4, x: 0.6, y: 0.19, z: 1 }] },
  { id: 'defender', palabra: 'DEFENDER', gesto: 'trepa', fotos: [{ src: 'defender', w: 9.4, y: 1.82, z: 1.6 }] },
  { id: 'lancia', palabra: 'TAMIYA', gesto: 'rueda', fotos: [{ src: 'lancia-caja', w: 7, x: -2, y: 0.13, z: -2.6, pies: [[0.5, 0.02, 0.92, 0.2]], fijo: true }, { src: 'lancia-chasis', w: 6.4, x: 2, y: 0.13, z: 1.9 }] },
  { id: 'excavadora', palabra: 'CAT', gesto: 'quieto', fotos: [{ src: 'excavadora', w: 10.2, y: 0.17, z: 1 }] },
  { id: 'camion', palabra: 'GRAND HAULER', gesto: 'rueda', fotos: [{ src: 'camion', w: 9.2, y: 0.13, z: 1.8 }] },
  { id: 'jet', palabra: 'PHANTOM', gesto: 'aterriza', fotos: [{ src: 'jet', w: 11, y: 0.13, z: 1.6, pies: [[0.18, 0, 0.07, 0.03], [0.67, 0.07, 0.08, 0.03], [0.5, 0.08, 0.8, 0.2]] }] },
  { id: 'mcx2', palabra: 'BLADE', gesto: 'posa', fotos: [{ src: 'mcx2', w: 8.4, y: 0.37, z: 0.8, pies: [[0.43, 0.03, 0.3, 0.05], [0.6, 0, 0.28, 0.05], [0.5, 0.03, 0.62, 0.2]] }] },
  { id: 'tripode', palabra: 'TRÍPODE', fotos: [{ src: 'tripode', w: 5.7, y: 0.4, z: 0.6, pies: [[0.42, 0.33, 0.09, 0.05], [0.25, 0.18, 0.1, 0.05], [0.95, 0.19, 0.1, 0.05], [0.77, 0, 0.1, 0.05], [0.6, 0.15, 0.85, 0.3]] }] },
  { id: 'cockpit', palabra: 'COCKPIT', fotos: [{ src: 'cockpit', w: 6, y: 0.4, z: 0.8, pies: [[0.5, 0.05, 0.62, 0.12], [0.55, 0.07, 0.8, 0.32]] }] },
  { id: 'g29', palabra: 'G29', fotos: [{ src: 'g29-volante', w: 4.2, x: 0.9, y: MESA, z: -0.8, pies: [[0.62, 0.05, 0.8, 0.3]] }, { src: 'g29-pedales', w: 4, x: -1.9, y: 0.37, z: 2.6, pies: BASE }] },
  { id: 'r3', palabra: 'MOZA R3', fotos: [{ src: 'r3', w: 4.4, x: 1.1, y: MESA - 1.86, z: 1.5 }, { src: 'r3-pedales', w: 3.7, x: -2.5, y: 0.37, z: 2.5, pies: BASE }] },
  { id: 'r5', palabra: 'MOZA R5', fotos: [{ src: 'r5', w: 4.9, y: 1.62, z: -0.2, pies: [[0.56, 0.05, 0.85, 0.35]] }] },
  { id: 'r9', palabra: 'MOZA R9', fotos: kit('r9-base', 4) },
  { id: 'r12', palabra: 'MOZA R12', fotos: kit('r12-base', 4.4) },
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

/**
 * Postura de una pieza cuando la cámara va por u: { x, y, giro, e }, medida desde su sitio.
 * Todas llegan con su gesto y, delante de la cámara, ya están apoyadas en el suelo.
 */
export function gesto(p, u) {
  const d = limitar(u - p.u, -1, 1); const llega = suave(-0.9, -0.2, d); const va = suave(0.25, 1, d);
  const quieta = { x: 0, y: 0, giro: 0, e: 1 };
  switch (p.gesto) {
    // Sale de la rampa, vuela, cae y rebota una vez.
    case 'salta': {
      const v = limitar((d + 0.95) / 0.65); const bote = limitar((d + 0.3) / 0.14);
      return { ...quieta, x: (v - 1) * 7.5, y: 2.6 * (1 - v) + 13 * v * (1 - v) * (1 - v * 0.35) + (v < 1 ? 0 : 1.6 * bote * (1 - bote)), giro: (1 - v) * 0.3 - Math.sin(v * Math.PI) * 0.1 };
    }
    case 'trepa': return { ...quieta, x: (1 - llega) * 1.8, giro: Math.sin(llega * Math.PI * 2) * 0.03 };
    case 'rueda': return { ...quieta, x: (1 - llega) * 2.4 };
    case 'aterriza': return { ...quieta, x: (1 - llega) * 15 - va * 15, y: (1 - llega) * 6.5 + va * 6.5, giro: (1 - llega) * -0.1 - va * 0.2 };
    case 'posa': return { ...quieta, y: (1 - llega) * 6 + va * 5, giro: (Math.sin(llega * Math.PI) + Math.sin(va * Math.PI)) * 0.05 };
    default: return { ...quieta, e: p.sim ? mezclar(0.8, 1, llega) + Math.sin(llega * Math.PI) * 0.05 : 1 };
  }
}

/** Planos de la repisa, a continuación de los de la avenida. La hora sigue: 3 amanece, 4 día, 6 noche. */
const OJO = (p) => (p.sim ? 6 : 6.8); const LEJOS = (p) => (p.sim ? 19.8 : 24);
/** Cuánto suelo hacia el fondo cubre un metro de foto: depende de lo alta que esté la cámara. */
export const fuga = (p, y, z) => (LEJOS(p) - z) / Math.max(OJO(p) - y, 1);
const de = (p) => {
  const lejos = LEJOS(p);
  return { u: p.u, s: 1.125, hora: p.sim ? 6 : HORA_RC[p.u - PRIMERA_RC], ojo: enPieza(p, p.sim ? 1.2 : -1.6, OJO(p), lejos), mira: enPieza(p, 0, 3.7, 0), campo: 34, borroso: 1.15, pieza: true };
};
export const GUION_REPISA = [
  { u: 9, s: 1.125, hora: 4, ojo: [-34, 17, 122], mira: [-22, 2, 58], campo: 38, borroso: 0.8 },
  ...PIEZAS.filter((p) => !p.sim).map(de),
  { u: 17, s: 1.125, hora: 5.7, ojo: [141, 19, 78], mira: [84, 0, 18], campo: 38, borroso: 0.8 },
  ...PIEZAS.filter((p) => p.sim).map(de),
  { u: 25, s: 1.125, hora: 8, ojo: [118, 74, 132], mira: [14, 0, 14], campo: 40, borroso: 0.8 },
  { u: 26, s: 1.125, hora: 8.04, ojo: [0, 80, 134], mira: [0, 9, 0], campo: 40, borroso: 0.7 },
];
GUION.push(...GUION_REPISA);
