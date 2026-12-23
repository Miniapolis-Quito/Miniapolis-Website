// Conducción libre por la maqueta: física de juguete y ocho banderines. Lógica pura.
import { altura, despeje, enRuta, cercania, limitar, mezclar, TABLERO, ANCHO, CARRIL } from './avenida.js';

const enCalle = (s) => { const { p } = enRuta(s); return [p[0], p[1] + 0.1, p[2]]; };
const enCampo = (x, z) => [x, altura(x, z), z];
export const banderines = () => [enCalle(0.12), enCampo(-9, 17.6), enCalle(0.345), enCampo(62, 37), enCalle(0.5), enCalle(0.63), enCalle(0.83), enCampo(-52, 41)].map((p) => ({ p, listo: false }));

export function salida() {
  const r = enRuta(0.045);
  const p = [r.p[0] - r.dir[1] * CARRIL, 0.12, r.p[2] + r.dir[0] * CARRIL];
  const e = { p, rumbo: r.rumbo, vel: 0, giro: 0, cabeceo: 0, alabeo: 0, baile: 0, tiempo: 0, corriendo: false, fin: false, hora: 0.2, banderines: banderines(), choque: 0, camara: null };
  avanzar(e, { gas: 0, giro: 0 }, 0);
  return e;
}

/** Avanza el auto dt segundos. mando: { gas: -1…1, giro: -1 (izquierda) … 1 (derecha) }. */
export function avanzar(e, mando, dt, obstaculos = []) {
  if (!e.corriendo && !e.fin && (mando.gas || mando.giro)) e.corriendo = true;
  if (e.corriendo) e.tiempo += dt;
  const calle = cercania(e.p[0], e.p[2]).d < ANCHO / 2 + 1;
  const tope = calle ? 27 : 17;
  const gas = e.fin ? 0 : mando.gas;
  const fuerza = gas > 0 ? 21 : e.vel > 0.5 ? 36 : 14;
  e.vel += gas * fuerza * dt - e.vel * (calle ? 0.5 : 1.1) * dt - (gas ? 0 : Math.sign(e.vel) * Math.min(Math.abs(e.vel), 5 * dt));
  e.vel = limitar(e.vel, -8, Math.max(tope, e.vel - 30 * dt));
  e.giro = mezclar(e.giro, e.fin ? 0 : mando.giro, 1 - Math.exp(-9 * dt));
  e.rumbo -= e.giro * dt * 2.5 * limitar(e.vel / 7, -1, 1) * (1 - 0.32 * limitar(e.vel / 27));
  const [f, g] = [Math.sin(e.rumbo), Math.cos(e.rumbo)];
  let x = e.p[0] + f * e.vel * dt; let z = e.p[2] + g * e.vel * dt;
  e.choque = 0;
  for (const o of obstaculos) {
    const d = Math.hypot(x - o.x, z - o.z); const r = o.r + 0.7;
    if (d < r && d > 0) { x = o.x + ((x - o.x) / d) * r; z = o.z + ((z - o.z) / d) * r; e.choque = Math.abs(e.vel); e.vel *= 1 - Math.min(1, 5 * dt); }
  }
  const [bx, bz] = [TABLERO.x - 2, TABLERO.z - 2];
  if (Math.abs(x) > bx || Math.abs(z) > bz) { x = limitar(x, -bx, bx); z = limitar(z, -bz, bz); e.vel *= 1 - Math.min(1, 4 * dt); }
  const y = altura(x, z);
  const cuesta = (altura(x + f * 1.4, z + g * 1.4) - altura(x - f * 1.4, z - g * 1.4)) / 2.8;
  // El Pichincha se puede intentar, pero no perdona.
  e.vel -= limitar(cuesta, -1.5, 1.5) * 13 * dt;
  e.p = [x, mezclar(e.p[1], y + 0.12, 1 - Math.exp(-22 * dt)), z];
  e.cabeceo = mezclar(e.cabeceo, -Math.atan(cuesta) - gas * 0.05, 1 - Math.exp(-10 * dt));
  e.alabeo = mezclar(e.alabeo, e.giro * limitar(e.vel / 27, -1, 1) * 0.16, 1 - Math.exp(-8 * dt));
  let nuevo = false;
  if (!e.fin) for (const b of e.banderines) if (!b.listo && Math.hypot(b.p[0] - x, b.p[2] - z) < 3.8) { b.listo = true; nuevo = true; }
  if (!e.fin && e.banderines.every((b) => b.listo)) { e.fin = true; e.corriendo = false; }

  // La cámara persigue con algo de retraso, para que se sienta el peso.
  const k = e.camara ? 1 - Math.exp(-4.2 * dt) : 1;
  const ojo = [x - f * 11.5, 0, z - g * 11.5]; ojo[1] = Math.max(y + 6.4, altura(limitar(ojo[0], -70, 70), limitar(ojo[2], -48, 48)) + 3); ojo[1] = despeje(ojo, obstaculos);
  const mira = [x + f * 5, y + 1.4, z + g * 5];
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
