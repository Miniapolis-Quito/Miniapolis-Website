// El trazado de la maqueta: matemáticas puras, sin navegador, para poder probarlas.
// Una unidad ≈ un metro de la ciudad. x: este, z: sur, y: arriba.

export const TABLERO = { x: 70, z: 48 };
// Las dos tiendas comparten local: un solo edificio, pared con pared.
export const TIENDA_RH = { x: -37, z: 14.5 };
export const TIENDA_SR = { x: -22, z: 14.5 };
const PUNTOS = [
  [-44, 26, 0], [-20, 28, 0], [4, 24, 0], [22, 29, 0], [42, 27, 0], [57, 12, 0], [46, -4, 1],
  [28, -3, 2.4], [14, -14, 4.6], [-4, -24, 7], [-26, -20, 6], [-36, -7, 3], [-54, -3, 1], [-62, 12, 0],
];

export const mezclar = (a, b, t) => a + (b - a) * t;
export const limitar = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const suave = (a, b, v) => { const t = limitar((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const catmull = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** Muestras equidistantes: así el avance del auto es uniforme en toda la vuelta. */
export const MUESTRAS = (() => {
  const n = PUNTOS.length;
  const crudo = [];
  for (let i = 0; i < n; i += 1) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => PUNTOS[(i + k + n) % n]);
    for (let j = 0; j < 40; j += 1) crudo.push([0, 1, 2].map((k) => catmull(a[k], b[k], c[k], d[k], j / 40)));
  }
  const largo = [0];
  for (let i = 1; i <= crudo.length; i += 1) {
    const p = crudo[i - 1]; const q = crudo[i % crudo.length];
    largo.push(largo[i - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  const total = largo[crudo.length];
  const N = 360;
  const salida = [];
  let k = 0;
  for (let i = 0; i < N; i += 1) {
    const meta = (total * i) / N;
    while (largo[k + 1] < meta) k += 1;
    const t = (meta - largo[k]) / (largo[k + 1] - largo[k]);
    const p = crudo[k]; const q = crudo[(k + 1) % crudo.length];
    salida.push([mezclar(p[0], q[0], t), mezclar(p[2], q[2], t), mezclar(p[1], q[1], t)]);
  }
  salida.total = total;
  return salida;
})();

/** Punto de la avenida en s (0–1 es una vuelta; se repite). Devuelve posición y rumbo. */
export function enRuta(s) {
  const N = MUESTRAS.length;
  const f = (((s % 1) + 1) % 1) * N;
  const i = Math.floor(f) % N;
  const t = f - Math.floor(f);
  const [m, a, b, d] = [-1, 0, 1, 2].map((k) => MUESTRAS[(i + k + N) % N]);
  const p = a.map((v, k) => mezclar(v, b[k], t));
  const dx = mezclar(b[0] - m[0], d[0] - a[0], t);
  const dz = mezclar(b[2] - m[2], d[2] - a[2], t);
  const l = Math.hypot(dx, dz) || 1;
  return { p, dir: [dx / l, dz / l], rumbo: Math.atan2(dx, dz), cuesta: mezclar(b[1] - m[1], d[1] - a[1], t) / l };
}

/** Distancia a la avenida y altura de la calzada más cercana. */
export function cercania(x, z) {
  let mejor = Infinity; let i = 0;
  for (let k = 0; k < MUESTRAS.length; k += 1) {
    const m = MUESTRAS[k];
    const d = (m[0] - x) ** 2 + (m[2] - z) ** 2;
    if (d < mejor) { mejor = d; i = k; }
  }
  return { d: Math.sqrt(mejor), y: MUESTRAS[i][1], i };
}

const loma = (x, z, cx, cz, r, h) => h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
const rugoso = (x, z) => Math.sin(x * 0.41 + z * 0.23) * 0.5 + Math.sin(x * 0.17 - z * 0.53 + 2) * 0.5 + Math.sin(x * 0.93 + 1) * Math.cos(z * 0.87) * 0.35;

/** Altura mínima de la cámara para pasar por encima de los edificios cercanos. */
export function despeje([x, y, z], obstaculos) {
  let piso = y;
  for (const o of obstaculos) if (o.alto) piso = Math.max(piso, mezclar(y, altura(o.x, o.z) + o.alto, 1 - suave(o.r + 0.5, o.r + 5, Math.hypot(x - o.x, z - o.z))));
  return piso;
}

/** Relieve: el Pichincha al fondo, la loma de rocas y un mirador al este. */
export function altura(x, z) {
  const { d, y } = cercania(x, z);
  let h = loma(x, z, -34, -44, 17, 27) + loma(x, z, -8, -46, 15, 19) + loma(x, z, -60, -38, 14, 17)
    + loma(x, z, 50, -33, 12, 13) + loma(x, z, 20, -44, 13, 10);
  h += rugoso(x, z) * limitar(h / 7, 0, 1) * 1.5;
  // El solar de cada tienda es plano: si no, el césped asoma por dentro.
  const solar = Math.min(...[TIENDA_RH, TIENDA_SR].map((t) => suave(9.5, 14, Math.hypot(x - t.x, z - t.z))));
  return mezclar(y, Math.max(h, 0), suave(5, 13, d)) * solar;
}

/** El suelo tal como se dibuja: triángulos de PASO metros. Lo que rueda se apoya aquí. */
export const PASO = 2;
let red = null;
export function relieve(x, z) {
  const [nx, nz] = [(2 * TABLERO.x) / PASO, (2 * TABLERO.z) / PASO];
  red ??= Array.from({ length: nx + 1 }, (_, i) => Float32Array.from({ length: nz + 1 }, (_, j) => altura(-TABLERO.x + i * PASO, -TABLERO.z + j * PASO)));
  const [a, b] = [limitar((x + TABLERO.x) / PASO, 0, nx - 1e-6), limitar((z + TABLERO.z) / PASO, 0, nz - 1e-6)];
  const [i, j] = [Math.floor(a), Math.floor(b)]; const [p, q] = [a - i, b - j];
  const [A, B, C, D] = [red[i][j], red[i + 1][j], red[i + 1][j + 1], red[i][j + 1]];
  return p > q ? A + (B - A) * p + (C - B) * q : A + (D - A) * q + (C - D) * p;
}

export const ANCHO = 7.4;
/** Se circula por la derecha: el auto va a esta distancia del eje. */
export const CARRIL = 1.55;
/** Distancia del eje de la avenida al carril contrario. */
export const CONTRARIO = ANCHO / 2 - 1.2;

/* ---------- Guion de la cámara ----------
   u: capítulo (0 = apertura). s: avance del auto. hora: 0 día, 1 ocaso, 2 noche.
   Los planos «junto» se miden desde el auto: [derecha, arriba, delante]. */
const SR = TIENDA_SR;
export const GUION = [
  { u: 0, s: 0.02, hora: 0, ojo: [10, 92, 150], mira: [0, 0, 0], campo: 40, borroso: 0.9 },
  { u: 1, s: 0.03, hora: 0.05, ojo: [-27, 8, 47], mira: [-35, 4, 20], campo: 38, borroso: 0.8 },
  { u: 1.35, s: 0.14, hora: 0.07, junto: [6, 15, -21], mirada: [0, 1, 9], campo: 44, borroso: 1 },
  { u: 1.75, s: 0.27, hora: 0.1, junto: [3, 5.5, -13], mirada: [0, 1, 7], campo: 46, borroso: 1.3 },
  { u: 2, s: 0.325, hora: 0.15, junto: [-7.5, 3.4, 10], mirada: [0, 1.2, -1], campo: 46, borroso: 1.1 },
  { u: 2.3, s: 0.42, hora: 0.22, junto: [-13, 8, 1], mirada: [0, 1, 2], campo: 46, borroso: 1.1 },
  { u: 2.6, s: 0.5, hora: 0.3, junto: [4, 7, -14], mirada: [0, 1, 8], campo: 46, borroso: 1.2 },
  { u: 3, s: 0.585, hora: 0.42, roca: true, campo: 40, borroso: 1.7 },
  // Primero el avión y, mientras se lee el letrero, una pasada rápida por el helicóptero.
  { u: 3.66, s: 0.7, hora: 0.68, avion: true, campo: 48, borroso: 0.9 },
  { u: 3.8, s: 0.725, hora: 0.73, avion: true, campo: 48, borroso: 0.9 },
  { u: 4, s: 0.76, hora: 0.8, heli: true, campo: 40, borroso: 0.9 },
  { u: 4.16, s: 0.8, hora: 0.9, heli: true, campo: 40, borroso: 0.9 },
  { u: 4.5, s: 0.96, hora: 1.3, junto: [5, 9, -20], mirada: [0, 2, 12], campo: 46, borroso: 1.1 },
  { u: 5, s: 1.115, hora: 1.95, ojo: [SR.x - 9, 6.5, SR.z + 31], mira: [SR.x, 3.4, SR.z], campo: 38, borroso: 1.3 },
  { u: 5.55, s: 1.12, hora: 2, ojo: [SR.x + 0.9, 4.2, SR.z + 6.5], mira: [SR.x, 3.6, SR.z - 4.5], campo: 46, borroso: 1.0 },
  { u: 6, s: 1.125, hora: 2, ojo: [SR.x, 3.9, SR.z - 1.6], mira: [SR.x, 3.9, SR.z - 5.3], campo: 46, borroso: 0 },
  { u: 7, s: 1.125, hora: 2, junto: [0, 3.6, -9.5], mirada: [0, 1.6, 9], campo: 52, borroso: 0.7 },
  { u: 8, s: 1.125, hora: 2, ojo: [-10, 92, 150], mira: [0, 0, 0], campo: 40, borroso: 0.9 },
];

/**
 * Tráfico del carril contrario: 14 autos a la misma velocidad, así nunca se alcanzan.
 * Devuelve la posición (s) de cada uno y su tamaño: en el plano del circuito, la pista
 * se despeja para que ninguno tape al Tamiya.
 */
export function trafico(t, u) {
  const despejada = suave(1.3, 1.55, u) * (1 - suave(2.6, 2.85, u));
  return Array.from({ length: 14 }, (_, i) => {
    const s = (((i + 0.32 * Math.sin(i * 2.4)) / 14 - (t * 6) / MUESTRAS.total) % 1 + 1) % 1;
    return { s, talla: 1 - despejada * suave(0.2, 0.25, s) * (1 - suave(0.46, 0.51, s)) };
  });
}

/** Tramo del guion para u, con entrada y salida suaves. */
export function tramo(u) {
  const v = limitar(u, 0, GUION[GUION.length - 1].u);
  let i = 0;
  while (i < GUION.length - 2 && GUION[i + 1].u <= v) i += 1;
  const a = GUION[i]; const b = GUION[i + 1];
  const t = limitar((v - a.u) / (b.u - a.u));
  return { a, b, t, e: t * t * (3 - 2 * t) };
}
