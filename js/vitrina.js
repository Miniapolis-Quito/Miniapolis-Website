// La repisa: un segundo tablero en L que rodea la maqueta. Aquí solo hay medidas y
// guion, sin navegador, para poder probarlo. Una unidad ≈ un metro de la ciudad.
import { GUION, mezclar, limitar, suave } from './avenida.js?v=7faae167772d';

/** Altura de la repisa y centro de cada brazo. */
export const REPISA = { y: -1.5, zRC: 64, xSim: 92, x0: -74, x1: 102, z0: -56, z1: 74 };
// El cielo pasa de azul a naranja entre el camión y el jet, sin quedarse en gris.
const HORA_RC = [4, 4, 4.03, 4.06, 4.2, 4.8, 5.05];
export const PRIMERA_RC = 10;
export const PRIMERA_SIM = 18;

/** Altura de las mesas de los simuladores. */
export const MESA = 2.7;
/** Tarima clara de los sets. */
const PISO = 0.4;
/**
 * Cada pieza lleva sus fotos recortadas. De cada una: ancho, sitio (x, z) y altura (y) de la
 * superficie en que descansa. La sombra del suelo va dentro de cada foto, salvo en las que vuelan:
 * esas llevan pies, sombras aparte [x, alto en la foto, ancho, fondo] en proporción al ancho.
 * gesto: cómo llega.
 */
const kit = (base, wBase) => [
  { src: base, w: wBase, x: 1.9, y: MESA + 0.01, z: -0.6 },
  { src: 'r9-volante', w: 4.04, x: -2.4, y: MESA + 0.01, z: -0.7 },
  { src: 'r9-pedales', w: 4.76, x: -0.4, y: PISO, z: 3 },
];
/**
 * Las fotos tomadas desde arriba necesitan un suelo con esa misma inclinación; en uno plano,
 * las ruedas de atrás parecen en el aire. [z de delante, su altura, z de detrás, su altura].
 */
export const TALUD = [4.8, 0.2, -5.9, 3.1];
export const TARIMA = [3, 0.2, -2, 1.95];
const suelo = ([z0, y0, z1, y1], z) => y0 + ((y1 - y0) * (z0 - z)) / (z0 - z1) + 0.03;
/** Caja de Tamiya: volumen de verdad, con el frente y la tapa de la foto ya enderezados. */
export const CAJA = { x: -2.7, y: 0.12, z: -1.75, w: 7.2, h: 3.08, d: 2.4, giro: 0.1 };
const CARAS = [{ src: 'lancia-frente', cara: 'frente', w: CAJA.w }, { src: 'lancia-techo', cara: 'techo', w: CAJA.w }];
export const PIEZAS = [
  { id: 'tmaxx', palabra: 'T-MAXX', gesto: 'quieto', fotos: [{ src: 'tmaxx', w: 10, x: 0.7, y: suelo(TALUD, 2.6), z: 2.6 }] },
  { id: 'defender', palabra: 'DEFENDER', gesto: 'trepa', fotos: [{ src: 'defender', w: 9.4, y: 1.82, z: 1.6 }] },
  { id: 'lancia', palabra: 'TAMIYA', gesto: 'quieto', fotos: [...CARAS, { src: 'lancia-chasis', w: 6, x: 3.1, y: suelo(TARIMA, 2.4), z: 2.4 }] },
  { id: 'excavadora', palabra: 'CAT', gesto: 'quieto', fotos: [{ src: 'excavadora', w: 10.2, y: 0.17, z: 1 }] },
  { id: 'camion', palabra: 'GRAND HAULER', gesto: 'rueda', fotos: [{ src: 'camion', w: 9.2, y: 0.13, z: 1.8 }] },
  { id: 'jet', palabra: 'PHANTOM', gesto: 'aterriza', fotos: [{ src: 'jet', w: 11, y: 0.13, z: 1.6, pies: [[0.18, 0, 0.07, 0.03], [0.67, 0.07, 0.08, 0.03], [0.5, 0.08, 0.8, 0.2]] }] },
  { id: 'mcx2', palabra: 'BLADE', gesto: 'posa', fotos: [{ src: 'mcx2', w: 8.4, y: 0.37, z: 0.8, pies: [[0.43, 0.03, 0.3, 0.05], [0.6, 0, 0.28, 0.05], [0.5, 0.03, 0.62, 0.2]] }] },
  { id: 'tripode', palabra: 'TRÍPODE', fotos: [{ src: 'tripode', w: 6.27, y: PISO, z: 1.4 }] },
  { id: 'cockpit', palabra: 'COCKPIT', fotos: [{ src: 'cockpit', w: 6.47, y: PISO, z: 1.4 }] },
  { id: 'g29', palabra: 'G29', fotos: [{ src: 'g29-volante', w: 4.65, x: 0.9, y: MESA + 0.01, z: -0.3 }, { src: 'g29-pedales', w: 4.63, x: -1.9, y: PISO, z: 3 }] },
  { id: 'r3', palabra: 'MOZA R3', fotos: [{ src: 'r3', w: 4.4, x: 1.1, y: MESA - 1.86, z: 1.5 }, { src: 'r3-pedales', w: 4.15, x: -2.5, y: PISO, z: 2.9 }] },
  { id: 'r5', palabra: 'MOZA R5', fotos: [{ src: 'r5', w: 5.38, y: 1.62, z: 0.6 }] },
  { id: 'r9', palabra: 'MOZA R9', fotos: kit('r9-base', 4.43) },
  { id: 'r12', palabra: 'MOZA R12', fotos: kit('r12-base', 4.88) },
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
