// Avenida a Escala: une el desplazamiento con la maqueta, el juego y el test.
// La página se lee completa sin este archivo.
import { preguntas, recomendar, formatoPrecio } from './test.js?v=99628a2381db';
import { MUESTRAS, enRuta, mezclar, limitar, tramo } from './avenida.js?v=99628a2381db';
import './vitrina.js?v=99628a2381db';
import { crearMaqueta } from './maqueta.js?v=99628a2381db';
import { OBSTACULOS } from './maqueta-malla.js?v=99628a2381db';
import { salida, avanzar, circular, moviles, volver, brujula, calificar, formatoTiempo } from './conducir.js?v=99628a2381db';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = document.documentElement;
const guardado = {
  leer(k) { try { return localStorage.getItem(k); } catch { return null; } },
  poner(k, v) { try { localStorage.setItem(k, v); } catch { /* Sin almacenamiento, solo dura la visita. */ } },
};

const lienzo = $('.maqueta__lienzo');
const caja = $('.maqueta');
let maqueta = null; let encendiendo = null;
function encender() {
  encendiendo ??= crearMaqueta(lienzo, { calidad: innerWidth < 800 ? 0.8 : 1 })
    .catch((e) => { console.warn('Maqueta 3D no disponible:', e.message); return null; })
    .then((m) => { maqueta = m; return m; });
  return encendiendo;
}

/* Si el equipo no llega, primero baja la resolución y luego deja de animar en reposo. */
const ritmo = {
  suma: 0, tiempos: [], perezoso: false,
  medir(ms) {
    // Más de un segundo no es lentitud: la pestaña estaba detrás.
    if (ms > 1000) return;
    this.suma += ms; this.tiempos.push(ms);
    // Un equipo muy lento no espera cuarenta cuadros: decide en segundo y medio.
    if (this.tiempos.length < 40 && (this.suma < 1500 || this.tiempos.length < 8)) return;
    // La mediana no se deja engañar por un tirón suelto al cargar.
    const media = this.tiempos.sort((a, b) => a - b)[this.tiempos.length >> 1]; this.suma = 0; this.tiempos = [];
    if (media <= 26) return;
    if (maqueta.escala > 0.52) { maqueta.bajar(); if (media > 100) maqueta.bajar(); } else if (media > 60) this.perezoso = true;
  },
};

/* ---------- Recorrido ---------- */
function recorrido() {
  const ruta = $('.ruta');
  const capitulos = $$('[data-u]', ruta);
  let hitos = [];
  const medir = () => {
    hitos = capitulos.map((c) => { const r = c.getBoundingClientRect(); return { y: r.top + scrollY + r.height / 2, u: Number(c.dataset.u), lado: c.dataset.lado === 'der' ? -1 : c.dataset.lado === 'izq' ? 1 : 0 }; });
    hitos[0].y = innerHeight / 2;
  };
  const leer = () => {
    const y = scrollY + innerHeight / 2; let i = 0;
    while (i < hitos.length - 2 && hitos[i + 1].y <= y) i += 1;
    const [a, b] = [hitos[i], hitos[i + 1]]; const k = limitar((y - a.y) / (b.y - a.y)); const e = k * k * (3 - 2 * k);
    return { u: mezclar(a.u, b.u, k), lado: mezclar(a.lado, b.lado, e), abierto: mezclar(a.lado ? 0 : 1, b.lado ? 0 : 1, e) };
  };
  medir();
  new ResizeObserver(medir).observe(document.body);

  // Al girar el teléfono cambian todas las alturas: se guarda qué parada está en el
  // centro de la pantalla y, tras el giro, se vuelve a ella.
  const paradas = [...capitulos, ...$$('.ruta ~ *')];
  let ancho = innerWidth; let sitio = null;
  const guardarSitio = () => {
    if (innerWidth !== ancho) return;
    const centro = innerHeight / 2; let el = null; let c = null;
    for (const p of paradas) { const q = p.getBoundingClientRect(); if (q.top > centro) break; el = p; c = q; }
    sitio = el && scrollY > 0 ? { el, k: (centro - c.top) / c.height } : null;
  };
  const volverAlSitio = () => {
    const c = sitio?.el.getBoundingClientRect();
    if (c) scrollTo({ top: scrollY + c.top + c.height * sitio.k - innerHeight / 2, behavior: 'instant' });
    medir();
  };
  let espera = 0;
  addEventListener('scroll', () => { espera ||= requestAnimationFrame(() => { espera = 0; guardarSitio(); }); }, { passive: true });
  addEventListener('resize', () => {
    if (innerWidth === ancho) { medir(); return; }
    volverAlSitio();
    requestAnimationFrame(() => { volverAlSitio(); actual = leer(); ancho = innerWidth; guardarSitio(); });
  });

  // Plano del trazado: muestra por qué parte de la avenida va el auto.
  const plano = $('.plano');
  $('path', plano).setAttribute('d', `M${MUESTRAS.filter((_, i) => i % 6 === 0).map((m) => `${m[0].toFixed(1)} ${m[2].toFixed(1)}`).join('L')}Z`);
  const punto = $('.plano__auto', plano);
  const titulos = $$('.cierre h2', ruta);

  // Lo que sale por arriba se desvanece antes de chocar con la cabecera.
  const salientes = $$('.portada h1, .portada__pie, .letrero, .cierre h2, .cierre__pie', ruta);

  // Pausa: la maqueta se queda quieta, pero sigue respondiendo al desplazamiento.
  const pausa = $('.pausa');
  let parada = guardado.leer('maqueta-pausa') === '1'; let reloj = 0;
  const rotular = () => { pausa.setAttribute('aria-pressed', String(parada)); };
  rotular();
  pausa.addEventListener('click', () => { parada = !parada; guardado.poner('maqueta-pausa', parada ? '1' : '0'); rotular(); });

  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(ruta);
  let actual = leer(); let antes = 0; let ultimo = null; let pintado = ''; let sucio = true; let dibujado = 0;
  addEventListener('resize', () => { sucio = true; });

  function cuadro(ahora) {
    requestAnimationFrame(cuadro);
    const dt = limitar((ahora - antes) / 1000, 0, 0.1); const pasado = ahora - antes; antes = ahora;
    if (!visible || document.hidden || conduciendo || !raiz.classList.contains('viva')) return;
    const meta = leer(); const k = 1 - Math.exp(-7 * dt);
    actual = { u: mezclar(actual.u, meta.u, k), lado: mezclar(actual.lado, meta.lado, k), abierto: mezclar(actual.abierto, meta.abierto, k) };
    const quieto = Math.abs(actual.u - meta.u) < 0.0005;
    if (!parada) reloj += dt;
    // En reposo basta un cuadro por segundo: recoge las fotos que terminen de llegar.
    if ((parada || ritmo.perezoso) && quieto && !sucio && ahora - dibujado < 1000) return;
    sucio = false; dibujado = ahora;
    ritmo.medir(pasado);
    // Un letrero más alto que la pantalla (texto ampliado) se queda mientras se lee.
    const fuera = salientes.map((el) => { const c = el.getBoundingClientRect(); return c.top < 44 && c.bottom < innerHeight * 0.6; });
    salientes.forEach((el, i) => el.classList.toggle('sale', fuera[i]));
    // Un título de cierre solo se lee sobre el cielo: aparece cuando ya pasó los edificios.
    const tope = Math.max(innerHeight * 0.24, 130);
    for (const h of titulos) h.classList.toggle('espera', h.getBoundingClientRect().top > tope);
    const apaisado = innerWidth >= 900 || (innerHeight <= 520 && innerWidth > innerHeight);
    const r = maqueta.pintar({ u: actual.u, t: reloj, dx: apaisado ? actual.lado * 0.3 : 0, dy: apaisado ? -0.08 * actual.abierto : mezclar(0.3, -0.02, actual.abierto) });
    if (!r) return;
    caja.classList.add('lista');
    const noche = r.noche > 0.62;
    if (noche !== ultimo) { ultimo = noche; ruta.dataset.hora = noche ? 'noche' : 'dia'; }
    const cielo = `rgb(${r.fondo.map((v) => Math.round(v * 255)).join(' ')})`;
    if (cielo !== pintado) { pintado = cielo; raiz.style.setProperty('--fondo-escena', cielo); }
    plano.classList.toggle('oculto', actual.u < 0.4 || actual.u > 8.2);
    const { a, b, t } = tramo(actual.u); const { p } = enRuta(mezclar(a.s, b.s, t));
    punto.setAttribute('cx', p[0].toFixed(1)); punto.setAttribute('cy', p[2].toFixed(1));
  }
  requestAnimationFrame(cuadro);
}

/* ---------- Conducir ---------- */
let conduciendo = false;
function juego() {
  const dialogo = $('.conducir');
  const botones = $$('[data-conducir]');
  if (!window.WebGL2RenderingContext || !dialogo.showModal) return;
  for (const b of botones) b.hidden = false;
  const [reloj, cuenta, flecha, metros, final, aviso, record, marcha, trabado] = ['.conducir__reloj', '.conducir__cuenta', '.conducir__flecha', '.conducir__metros', '.conducir__final', '.conducir__aviso', '.conducir__record', '.conducir__marcha', '.conducir__trabado'].map((s) => $(s, dialogo));
  const teclas = new Set(); const toques = new Set();
  let estado = null; let antes = 0; let origen = null; let noche = false;
  const TECLAS = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'freno', KeyS: 'freno', ArrowLeft: 'izq', KeyA: 'izq', ArrowRight: 'der', KeyD: 'der' };
  const activo = (k) => teclas.has(k) || toques.has(k);

  const empezar = () => {
    estado = salida(); estado.hora = noche ? 2 : 0.2; final.hidden = true; trabado.hidden = true; aviso.textContent = '';
    const r = Number(guardado.leer('maqueta-record')) || 0; record.textContent = r ? `Tu mejor tiempo: ${formatoTiempo(r)}` : '';
  };
  function cuadro(ahora) {
    if (!conduciendo) return;
    requestAnimationFrame(cuadro);
    const pasado = ahora - antes; antes = ahora;
    if (document.hidden) return;
    const mando = { gas: (activo('gas') ? 1 : 0) - (activo('freno') ? 1 : 0), giro: (activo('der') ? 1 : 0) - (activo('izq') ? 1 : 0) };
    let dt = limitar(pasado / 1000, 0, 0.12);
    while (dt > 0) {
      const terminado = estado.fin;
      const paso = Math.min(dt, 1 / 60); circular(estado, paso);
      if (avanzar(estado, mando, paso, [...OBSTACULOS, ...moviles(estado)])) {
        const n = estado.banderines.filter((b) => b.listo).length;
        aviso.textContent = `Banderín ${n} de 8`;
        if (estado.fin && !terminado) terminar();
      }
      dt -= 1 / 60;
    }
    ritmo.medir(pasado);
    maqueta.pintar({ t: ahora / 1000, juego: estado });
    const letra = estado.atras ? 'R' : 'D'; if (marcha.textContent !== letra) { marcha.textContent = letra; marcha.classList.toggle('atras', estado.atras); }
    if (mando.gas) { const consejo = mando.gas > 0 ? '¿Atascado? Mantén la retro.' : '¿Atascado? Prueba hacia delante.'; const p = $('p', trabado); if (p.textContent !== consejo) p.textContent = consejo; }
    // Atascado: se ofrece la salida, y se retira cuando el auto ya se ha movido.
    if (trabado.hidden ? estado.trabado > 0.7 : estado.trabado < 0.05 || estado.fin) trabado.hidden = !trabado.hidden;
    reloj.textContent = formatoTiempo(estado.tiempo);
    cuenta.textContent = `${estado.banderines.filter((b) => b.listo).length}/8`;
    const b = brujula(estado); flecha.hidden = !b;
    if (b) { flecha.style.transform = `rotate(${b.angulo}rad)`; metros.textContent = `${b.metros} m`; } else metros.textContent = '';
  }
  const rescatar = () => { if (estado.fin) return; volver(estado); trabado.hidden = true; aviso.textContent = 'De vuelta en la avenida'; dialogo.focus(); };
  function terminar() {
    const s = Math.floor(estado.tiempo * 10) / 10; const previo = Number(guardado.leer('maqueta-record')) || 0;
    const nuevo = !previo || s < previo; if (nuevo) guardado.poner('maqueta-record', s);
    $('.conducir__tiempo', final).textContent = formatoTiempo(s);
    $('.conducir__nota', final).textContent = `${calificar(s)}${nuevo && previo ? ' Nueva mejor marca.' : ''}`;
    record.textContent = `Tu mejor tiempo: ${formatoTiempo(nuevo ? s : previo)}`;
    final.hidden = false; $('[data-repetir]', final).focus();
  }
  const abrir = async ({ currentTarget: boton }) => {
    if (!await encender()) { boton.textContent = 'Tu navegador no puede mostrar la maqueta'; return; }
    if (dialogo.open) return;
    origen = boton;
    dialogo.prepend(lienzo); dialogo.showModal(); raiz.classList.add('jugando');
    conduciendo = true; empezar(); antes = performance.now(); requestAnimationFrame(cuadro);
    dialogo.focus();
  };
  for (const b of botones) b.addEventListener('click', abrir);
  // «Jugar ahora» desde otra página llega con #conducir y abre el juego.
  if (location.hash === '#conducir') setTimeout(() => $('#conducir [data-conducir]').click());
  dialogo.addEventListener('close', () => { conduciendo = false; teclas.clear(); toques.clear(); caja.prepend(lienzo); raiz.classList.remove('jugando'); origen?.focus({ preventScroll: true }); });
  $('.conducir__salir', dialogo).addEventListener('click', () => dialogo.close());
  $$('[data-repetir]', dialogo).forEach((b) => b.addEventListener('click', () => { empezar(); dialogo.focus(); }));
  // Compartir: el menú del teléfono si lo hay; si no, se copia el reto.
  const compartir = $('[data-compartir]', dialogo); const rotulo = compartir.textContent;
  compartir.addEventListener('click', async () => {
    const text = `Junté los ocho banderines en ${formatoTiempo(Math.floor(estado.tiempo * 10) / 10)}. ¿Me ganas?`; const url = 'https://racinghobbiesec.com/juego-de-autos-3d';
    try {
      if (navigator.share) { await navigator.share({ text, url }); return; }
      await navigator.clipboard.writeText(`${text} ${url}`); compartir.textContent = 'Copiado: pégalo donde quieras';
    } catch (e) { if (e.name === 'AbortError') return; compartir.textContent = 'No se pudo compartir'; }
    setTimeout(() => { compartir.textContent = rotulo; }, 2600);
  });
  $('[data-volver]', dialogo).addEventListener('click', rescatar);
  $('[data-noche]', dialogo).addEventListener('click', (e) => { noche = !noche; estado.hora = noche ? 2 : 0.2; e.currentTarget.setAttribute('aria-pressed', String(noche)); });
  dialogo.addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'KeyR' && !e.repeat) rescatar(); const k = TECLAS[e.code]; if (k) { e.preventDefault(); teclas.add(k); } });
  addEventListener('keyup', (e) => { teclas.delete(TECLAS[e.code]); });
  addEventListener('blur', () => { teclas.clear(); toques.clear(); });
  for (const b of $$('[data-mando]', dialogo)) {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); toques.add(b.dataset.mando); });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => toques.delete(b.dataset.mando));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}

/* ---------- Test de tres preguntas ---------- */
function cuestionario() {
  const zona = $('.cuestionario');
  if (!zona) return;
  zona.hidden = false;
  const [paso, titulo, opciones, atras, resultado] = ['.cuestionario__paso', '.cuestionario__pregunta', '.cuestionario__opciones', '.cuestionario__atras', '.cuestionario__resultado'].map((s) => $(s, zona));
  const respuestas = {};
  let n = 0;

  function mostrar(enfocar) {
    const q = preguntas(respuestas)[n];
    resultado.hidden = true;
    for (const el of [paso, titulo, opciones]) el.hidden = false;
    atras.hidden = n === 0;
    paso.textContent = `Pregunta ${n + 1} de 3`;
    titulo.textContent = q.texto;
    const desde = performance.now();
    opciones.replaceChildren(...q.opciones.map((o) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'flecha'; b.textContent = o.texto;
      b.addEventListener('click', (e) => {
        // El segundo toque de un doble toque no responde la pregunta siguiente.
        if (enfocar && e.detail && performance.now() - desde < 350) return;
        respuestas[q.clave] = o.valor;
        n += 1;
        if (n < 3) mostrar(true); else terminar();
      });
      return b;
    }));
    if (enfocar) titulo.focus({ preventScroll: true });
  }

  function terminar() {
    const r = recomendar(respuestas);
    for (const el of [paso, titulo, opciones, atras]) el.hidden = true;
    resultado.hidden = false;
    $('.cuestionario__marca', resultado).textContent = `Tu parada: ${r.marca}`;
    $('img', resultado).src = r.foto;
    const h = $('h3', resultado);
    h.textContent = r.nombre;
    $('.cuestionario__porque', resultado).textContent = r.sobrepasa ? `${r.porque} Se sale un poco de tu presupuesto, pero es lo que encaja con tu respuesta.` : r.porque;
    $('.cuestionario__precio', resultado).textContent = formatoPrecio(r.precio);
    $('.boton', resultado).href = r.url;
    h.focus({ preventScroll: true });
  }

  atras.addEventListener('click', () => { n -= 1; mostrar(true); });
  $('.cuestionario__repetir', zona).addEventListener('click', () => { n = 0; mostrar(true); });
  mostrar(false);
}

cuestionario();
juego();
if (raiz.classList.contains('viva')) {
  // El texto y el póster se pintan primero; la ciudad se construye justo después.
  requestAnimationFrame(() => setTimeout(async () => {
    if (!await encender()) { raiz.classList.remove('viva'); return; }
    lienzo.addEventListener('webglcontextlost', () => raiz.classList.remove('viva'));
    recorrido();
  }));
}
