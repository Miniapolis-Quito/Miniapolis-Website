// Conducción libre por la maqueta: física de juguete y ocho banderines. Lógica pura.
import { altura, relieve, despeje, enRuta, cercania, limitar, mezclar, MUESTRAS, TABLERO, ANCHO, CARRIL, CONTRARIO } from './avenida.js?v=99628a2381db';

const enCalle = (s) => { const { p } = enRuta(s); return [p[0], p[1] + 0.1, p[2]]; };
const enCampo = (x, z) => [x, altura(x, z), z];
export const banderines = () => [enCalle(0.12), enCampo(-9, 17.6), enCalle(0.345), enCampo(62, 37), enCalle(0.5), enCalle(0.63), enCalle(0.83), enCampo(-60, 41)].map((p) => ({ p, listo: false }));

/* Los autos del barrio vienen de frente por su carril, a paso de ciudad. */
const PASEO = 7; const AIRE = 9;
const vecinos = () => [0.067, 0.12, 0.21, 0.33, 0.52, 0.72, 0.9].map((s) => ({ s, vel: PASEO }));
const sitio = (v) => { const r = enRuta(v.s); return { x: r.p[0] + r.dir[1] * CONTRARIO, z: r.p[2] - r.dir[0] * CONTRARIO, dx: -r.dir[0], dz: -r.dir[1] }; };

/** Mueve los autos del barrio: frenan si tienen al autito o a otro vecino justo delante. */
export function circular(e, dt) {
  const donde = e.vecinos.map(sitio); const todos = [{ x: e.p[0], z: e.p[2] }, ...donde];
  e.vecinos.forEach((v, i) => {
    const { x, z, dx, dz } = donde[i];
    const tapado = todos.some((o, j) => {
      if (j === i + 1) return false;
      const [a, b] = [o.x - x, o.z - z]; const largo = a * dx + b * dz;
      return largo > 0 && largo < AIRE && Math.abs(a * dz - b * dx) < 2.3;
    });
    v.vel = tapado ? Math.max(0, v.vel - 26 * dt) : Math.min(PASEO, v.vel + 5 * dt);
    v.s = (((v.s - (v.vel * dt) / MUESTRAS.total) % 1) + 1) % 1;
  });
}

/** Lo que ocupan ahora mismo: dos círculos por auto, para chocar con ellos. */
export const moviles = (e) => e.vecinos.flatMap((v) => { const { x, z, dx, dz } = sitio(v); return [-1, 1].map((d) => ({ x: x + dx * d, z: z + dz * d, r: 0.9, alto: 0 })); });

export function salida() {
  const r = enRuta(0.045);
  const p = [r.p[0] - r.dir[1] * CARRIL, 0.12, r.p[2] + r.dir[0] * CARRIL];
  const e = { p, rumbo: r.rumbo, vel: 0, giro: 0, cabeceo: 0, ladeo: 0, alabeo: 0, hundido: 0, rodado: 0, trabado: 0, atras: false, tiempo: 0, corriendo: false, fin: false, hora: 0.2, banderines: banderines(), vecinos: vecinos(), camara: null };
  avanzar(e, { gas: 0, giro: 0 }, 0);
  return e;
}

/** Rescate: devuelve el auto a la avenida, en el punto más cercano y sin perder banderines. */
export function volver(e) {
  const r = enRuta(cercania(e.p[0], e.p[2]).i / MUESTRAS.length);
  e.p = [r.p[0] - r.dir[1] * CARRIL, r.p[1] + 0.12, r.p[2] + r.dir[0] * CARRIL];
  Object.assign(e, { rumbo: r.rumbo, vel: 0, giro: 0, cabeceo: -Math.atan(r.cuesta), ladeo: 0, alabeo: 0, hundido: 0, trabado: 0, atras: false, camara: null });
  avanzar(e, { gas: 0, giro: 0 }, 0);
}

/** La calzada manda cerca del eje; fuera de ella, el suelo tal como se ve. */
const suelo = (x, z) => { const { d } = cercania(x, z); return d < ANCHO / 2 + 1.5 ? altura(x, z) : relieve(x, z); };

/** Metros libres desde p en la dirección d, hasta un máximo, antes de topar con un edificio. */
export function hueco([x, z], [dx, dz], tope, obstaculos) {
  let libre = tope;
  for (const o of obstaculos) {
    if (!o.alto) continue;
    const [a, b] = [o.x - x, o.z - z]; const a1 = a * dx + b * dz; const lado2 = a * a + b * b - a1 * a1;
    if (a1 > 0 && lado2 < o.r * o.r) libre = Math.min(libre, a1 - Math.sqrt(o.r * o.r - lado2) - 0.4);
  }
  return Math.max(1, libre);
}

/** Avanza el auto dt segundos. mando: { gas: -1…1, giro: -1 (izquierda) … 1 (derecha) }. */
export function avanzar(e, mando, dt, obstaculos = []) {
  if (!e.corriendo && !e.fin && (mando.gas || mando.giro)) e.corriendo = true;
  if (e.corriendo) e.tiempo += dt;
  const calle = cercania(e.p[0], e.p[2]).d < ANCHO / 2 + 1;
  const tope = calle ? 27 : 17;
  const gas = e.fin ? 0 : mando.gas;
  const fuerza = gas > 0 ? 21 : e.vel > 0.5 ? 36 : 22;
  e.vel += gas * fuerza * dt - e.vel * (calle ? 0.5 : 1.1) * dt - (gas ? 0 : Math.sign(e.vel) * Math.min(Math.abs(e.vel), 5 * dt));
  e.vel = limitar(e.vel, -10, Math.max(tope, e.vel - 30 * dt));
  e.giro = mezclar(e.giro, e.fin ? 0 : mando.giro, 1 - Math.exp(-9 * dt));
  e.rumbo -= e.giro * dt * 2.5 * limitar(e.vel / 7, -1, 1) * (1 - 0.32 * limitar(e.vel / 27));
  const [f, g] = [Math.sin(e.rumbo), Math.cos(e.rumbo)];
  let x = e.p[0] + f * e.vel * dt; let z = e.p[2] + g * e.vel * dt;
  for (const o of obstaculos) {
    const d = Math.hypot(x - o.x, z - o.z); const r = o.r + 0.7;
    if (d < r && d > 0) { x = o.x + ((x - o.x) / d) * r; z = o.z + ((z - o.z) / d) * r; }
  }
  const [bx, bz] = [TABLERO.x - 2, TABLERO.z - 2];
  if (Math.abs(x) > bx || Math.abs(z) > bz) { x = limitar(x, -bx, bx); z = limitar(z, -bz, bz); }
  // Contra un filo o una pared la velocidad es la que de verdad lleva: así la retro responde al instante.
  const real = dt ? ((x - e.p[0]) * f + (z - e.p[2]) * g) / dt : e.vel;
  if (Math.abs(real - e.vel) > 0.01) e.vel = mezclar(e.vel, real, 1 - Math.exp(-14 * dt));
  const avance = Math.hypot(x - e.p[0], z - e.p[2]);
  e.trabado = !e.fin && gas && avance < 1.6 * dt ? e.trabado + dt : Math.max(0, e.trabado - avance * 0.25);
  e.atras = e.vel < -0.3;
  e.rodado += e.vel * dt;
  const y = suelo(x, z);
  const cuesta = (suelo(x + f * 1.4, z + g * 1.4) - suelo(x - f * 1.4, z - g * 1.4)) / 2.8;
  const lateral = (suelo(x + g * 1.1, z - f * 1.1) - suelo(x - g * 1.1, z + f * 1.1)) / 2.2;
  // El Pichincha frena, pero siempre menos de lo que empujan la primera y la retro.
  e.vel -= limitar(cuesta, -1.2, 1.2) * 13 * dt;
  e.p = [x, mezclar(e.p[1], y + 0.12, 1 - Math.exp(-22 * dt)), z];
  e.cabeceo = mezclar(e.cabeceo, -Math.atan(cuesta), 1 - Math.exp(-10 * dt));
  e.ladeo = mezclar(e.ladeo, Math.atan(lateral), 1 - Math.exp(-10 * dt));
  e.hundido = mezclar(e.hundido, -gas * 0.05, 1 - Math.exp(-7 * dt));
  // La carrocería se carga hacia fuera de la curva.
  e.alabeo = mezclar(e.alabeo, -e.giro * limitar(Math.abs(e.vel) / 27) * 0.13, 1 - Math.exp(-8 * dt));
  let nuevo = false;
  if (!e.fin) for (const b of e.banderines) if (!b.listo && Math.hypot(b.p[0] - x, b.p[2] - z) < 3.8) { b.listo = true; nuevo = true; }
  if (!e.fin && e.banderines.every((b) => b.listo)) { e.fin = true; e.corriendo = false; }

  // La cámara persigue con algo de retraso, para que se sienta el peso.
  // Si un edificio queda en medio se acerca y sube, para no perder nunca de vista el auto.
  const atras = hueco([x, z], [-f, -g], 11.5, obstaculos);
  const k = e.camara ? 1 - Math.exp(-(atras < 11 ? 8 : 4.2) * dt) : 1;
  const ojo = [x - f * atras, 0, z - g * atras]; ojo[1] = Math.max(y + 6.4 + (11.5 - atras) * 1.05, altura(limitar(ojo[0], -70, 70), limitar(ojo[2], -48, 48)) + 3); ojo[1] = despeje(ojo, obstaculos);
  const mira = [x + f * 5 * (atras / 11.5), y + 1.4, z + g * 5 * (atras / 11.5)];
  const previa = e.camara || { ojo, mira };
  e.camara = { ojo: ojo.map((v, i) => mezclar(previa.ojo[i], v, k)), mira: mira.map((v, i) => mezclar(previa.mira[i], v, Math.min(1, k * 2))), campo: 50 + limitar(e.vel / 27) * 9, borroso: 0.75 };
  return nuevo;
}

/** Rumbo hacia el banderín pendiente más cercano, relativo al morro (radianes, derecha positiva). */
export function brujula(e) {
  const faltan = e.banderines.filter((b) => !b.listo);
  if (!faltan.length) return null;
  const d = (b) => Math.hypot(b.p[0] - e.p[0], b.p[2] - e.p[2]);
  const b = faltan.reduce((a, c) => (d(c) < d(a) ? c : a));
  const a = e.rumbo - Math.atan2(b.p[0] - e.p[0], b.p[2] - e.p[2]);
  return { angulo: Math.atan2(Math.sin(a), Math.cos(a)), metros: Math.round(d(b)) };
}

export const formatoTiempo = (s) => `${Math.floor(s / 60)}:${(Math.floor((s % 60) * 10) / 10).toFixed(1).padStart(4, '0')}`;

export function calificar(s) {
  if (s < 38) return 'Vuelta de campeonato. Te conoces la avenida de memoria.';
  if (s < 55) return 'Muy buena mano. Queda tiempo por raspar en el cerro.';
  if (s < 90) return 'Completa. Prueba a cortar por el parque.';
  return 'Llegaste, que es lo que cuenta. Otra y bajas del minuto y medio.';
}
