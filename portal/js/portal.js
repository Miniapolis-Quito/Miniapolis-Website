// «Dos formas de correr»: interacción y escenas.
// La página funciona sin este archivo; aquí solo se añade movimiento y juego.
import { preguntas, recomendar, formatoPrecio } from './test.js';
import { calificar } from './reaccion.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const raiz = document.documentElement;
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fino = matchMedia('(hover: hover) and (pointer: fine)').matches;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const guardado = {
  leer(k) { try { return localStorage.getItem(k); } catch { return null; } },
  poner(k, v) { try { localStorage.setItem(k, v); } catch { /* Sin almacenamiento, solo dura la visita. */ } },
};

/* ---------- Apertura: el semáforo de salida ---------- */
async function apertura() {
  const luces = $$('.semaforo span');
  const semaforo = $('.semaforo');
  if (!raiz.classList.contains('intro')) { semaforo.classList.add('fuera'); return; }
  for (const luz of luces) { luz.classList.add('on'); await espera(140); }
  await espera(260);
  for (const luz of luces) luz.classList.remove('on');
  semaforo.classList.add('fuera');
  const { gsap } = window;
  if (!gsap) { raiz.classList.remove('intro'); return; }
  const lineas = $$('.linea > span');
  const puertas = $$('.puerta');
  const resto = $$('.portada .kicker, .portada__lead, .portada__guia');
  // Primero se quita la clase: si GSAP leyera el desplazamiento del CSS lo
  // sumaría al suyo y el titular se quedaría fuera de su ventana.
  raiz.classList.remove('intro');
  gsap.set(lineas, { yPercent: 110 });
  gsap.set([...puertas, ...resto], { opacity: 0 });
  gsap.timeline({ defaults: { ease: 'expo.out' } })
    .to(lineas, { yPercent: 0, duration: .9, stagger: .09 })
    .fromTo(puertas, { x: (i) => (i ? 90 : -90), opacity: 0 }, { x: 0, opacity: 1, duration: 1, clearProps: 'transform,opacity' }, .15)
    .to(resto, { opacity: 1, duration: .6, clearProps: 'opacity' }, .45);
}

/* ---------- Luz que sigue al puntero en las puertas ---------- */
function puertasVivas() {
  if (!fino) return;
  for (const puerta of $$('.puerta')) {
    puerta.addEventListener('pointermove', (e) => {
      const r = puerta.getBoundingClientRect();
      puerta.style.setProperty('--x', `${e.clientX - r.left}px`);
      puerta.style.setProperty('--y', `${e.clientY - r.top}px`);
    });
  }
}

/* ---------- Escenas ligadas al desplazamiento ---------- */
function escenas() {
  const { gsap, ScrollTrigger, Lenis } = window;
  if (quieto || !gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  raiz.classList.add('anim');

  // Desplazamiento suave con rueda; en táctil manda el propio teléfono.
  let lenis;
  if (Lenis && fino) {
    lenis = new Lenis({ lerp: .11 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented) return;
      const destino = document.getElementById(a.getAttribute('href').slice(1));
      if (!destino) return;
      e.preventDefault();
      history.pushState(null, '', a.hash);
      // Lenis ya descuenta la cabecera (scroll-padding-top del documento).
      lenis.scrollTo(destino);
      destino.setAttribute('tabindex', '-1');
      destino.focus({ preventScroll: true });
    });
  }

  for (const fila of $$('.cinta__fila')) fila.append(...[...fila.children].map((n) => n.cloneNode(true)));

  gsap.to('.vueltas i', { scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: .2 } });

  // Titulares y bloques que entran.
  for (const el of $$('.cabecera, .bestia__texto, .setups__cabeza, .portal, .box, .cuestionario, .arrancada')) {
    gsap.from(el, { y: 50, opacity: 0, duration: .9, ease: 'expo.out', clearProps: 'transform,opacity', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
  }
  gsap.set('.setup', { y: 60, opacity: 0 });
  ScrollTrigger.batch('.setup', { start: 'top 92%', once: true, onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, stagger: .07, duration: .8, ease: 'expo.out', clearProps: 'transform,opacity' }) });

  for (const n of $$('[data-contar]')) {
    const meta = Number(n.dataset.contar);
    const v = { x: 0 };
    ScrollTrigger.create({ trigger: n, start: 'top 90%', once: true, onEnter: () => gsap.to(v, { x: meta, duration: 1.4, ease: 'power3.out', onUpdate: () => { n.textContent = Math.round(v.x); } }) });
  }

  // La bestia rueda hasta su sitio.
  gsap.fromTo('.bestia__foto img', { xPercent: 45, rotate: 8, scale: .8 }, { xPercent: 0, rotate: 0, scale: 1, ease: 'power2.out', scrollTrigger: { trigger: '.bestia', start: 'top 90%', end: 'center 55%', scrub: .6 } });
  gsap.fromTo('.bestia__fantasma', { xPercent: -30 }, { xPercent: -70, ease: 'none', scrollTrigger: { trigger: '.bestia', start: 'top bottom', end: 'bottom top', scrub: true } });

  // Cambio de carril.
  gsap.fromTo('.cambio__frase span', { xPercent: -40, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: '.cambio', start: 'top 85%', end: 'center 55%', scrub: .5 } });
  gsap.fromTo('.cambio__frase em', { xPercent: 40, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: '.cambio', start: 'top 85%', end: 'center 55%', scrub: .5 } });
  gsap.to('.cambio__bandera', { xPercent: 6, ease: 'none', scrollTrigger: { trigger: '.cambio', start: 'top bottom', end: 'bottom top', scrub: true } });

  riel(gsap, ScrollTrigger);
  pelicula(ScrollTrigger);
  armado(gsap);

  // Las imágenes diferidas cambian alturas: se recalcula al terminar de cargar.
  addEventListener('load', () => ScrollTrigger.refresh());
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

/* El riel de categorías avanza en horizontal mientras se baja. */
function riel(gsap, ScrollTrigger) {
  const caja = $('.riel');
  const lista = $('.riel__lista');
  const mm = gsap.matchMedia();
  mm.add('(min-width: 900px) and (min-height: 640px)', () => {
    caja.classList.add('riel--fijo');
    lista.scrollLeft = 0;
    const tramo = () => Math.max(0, lista.scrollWidth - raiz.clientWidth);
    const medir = () => { caja.style.height = `${innerHeight + tramo()}px`; };
    medir();
    ScrollTrigger.addEventListener('refreshInit', medir);
    const linea = gsap.timeline({ scrollTrigger: { trigger: caja, start: 'top top', end: 'bottom bottom', scrub: .4, invalidateOnRefresh: true } });
    linea.to(lista, { x: () => -tramo(), ease: 'none' }, 0).to('.riel__avance i', { scaleX: 1, ease: 'none' }, 0);
    // Con teclado, la tarjeta enfocada tiene que verse: se desplaza la página hasta ella.
    const alEnfocar = (e) => {
      const li = e.target.closest('li');
      if (!li || !e.target.matches(':focus-visible')) return;
      lista.parentElement.scrollLeft = 0;
      const x = Math.min(tramo(), Math.max(0, li.offsetLeft - (raiz.clientWidth - li.offsetWidth) / 2));
      scrollTo({ top: caja.getBoundingClientRect().top + scrollY + x, behavior: 'instant' });
    };
    lista.addEventListener('focusin', alEnfocar);
    return () => {
      caja.classList.remove('riel--fijo');
      caja.style.height = '';
      ScrollTrigger.removeEventListener('refreshInit', medir);
      lista.removeEventListener('focusin', alEnfocar);
    };
  });
}

/* 121 fotogramas: del cockpit de casa al monoplaza en pista. */
function pelicula(ScrollTrigger) {
  const caja = $('.pelicula');
  const lienzo = $('canvas', caja);
  const ctx = lienzo.getContext('2d');
  if (!ctx) return;
  const TOTAL = 121;
  // En pantallas pequeñas o con ahorro de datos bastan la mitad de cuadros.
  const paso = innerWidth < 700 || navigator.connection?.saveData ? 2 : 1;
  const cuadros = [];
  let pedido = false;
  let actual = 0;
  const pintar = () => {
    let i = actual - (actual % paso);
    while (i > 0 && !cuadros[i]?.listo) i -= paso;
    const img = cuadros[i];
    if (!img?.listo) return;
    ctx.drawImage(img, 0, 0, lienzo.width, lienzo.height);
    lienzo.classList.add('lista');
  };
  const cargar = () => {
    if (pedido) return;
    pedido = true;
    for (let i = 0; i < TOTAL; i += paso) {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => { img.listo = true; if (i <= actual) pintar(); };
      img.src = `./img/seq/f${String(i + 1).padStart(3, '0')}.webp`;
      cuadros[i] = img;
    }
  };
  ScrollTrigger.create({ trigger: caja, start: 'top 300%', once: true, onEnter: cargar });

  const pasos = $$('.pelicula__pasos li', caja);
  const kmh = $('.hud__kmh', caja);
  const marcha = $('.hud__marcha', caja);
  const rpm = $('.hud__rpm b', caja);
  ScrollTrigger.create({
    trigger: caja,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: ({ progress: p }) => {
      actual = Math.round(p * (TOTAL - 1));
      pintar();
      const fase = p < .3 ? 0 : p < .66 ? 1 : 2;
      pasos.forEach((li, i) => li.classList.toggle('activo', i === fase));
      const v = Math.round(Math.max(0, (p - .12) / .88) * 312);
      const g = v === 0 ? 0 : Math.min(8, 1 + Math.floor(v / 42));
      kmh.textContent = String(v).padStart(3, '0');
      marcha.textContent = g || 'N';
      const giro = v === 0 ? 0 : v >= 312 ? 1 : .35 + ((v % 42) / 42) * .65;
      rpm.style.clipPath = `inset(0 ${(1 - giro) * 100}% 0 0)`;
    },
  });
}

/* Base, volante y pedales llegan desde fuera y forman el paquete. */
function armado(gsap) {
  const caja = $('.armado');
  const items = $$('.armado__lista li', caja);
  const linea = gsap.timeline({
    defaults: { ease: 'power3.out' },
    scrollTrigger: {
      trigger: caja,
      start: 'top 55%',
      end: 'bottom bottom',
      scrub: .5,
      onUpdate: ({ progress: p }) => {
        items.forEach((li, i) => li.classList.toggle('activo', p > .72 || (p >= i * .22 && p < (i + 1) * .22)));
      },
    },
  });
  items[0].classList.add('activo');
  linea
    .from('.pieza--base', { xPercent: 90, yPercent: -30, rotate: 25, opacity: 0, duration: 1 }, 0)
    .from('.pieza--volante', { xPercent: -90, yPercent: -20, rotate: -90, opacity: 0, duration: 1 }, 1)
    .from('.pieza--pedales', { yPercent: 90, scale: .6, opacity: 0, duration: 1 }, 2)
    .to('.pieza--base, .pieza--volante, .pieza--pedales', { opacity: 0, scale: .86, duration: .5 }, 3.3)
    .fromTo('.pieza--todo', { opacity: 0, scale: .8 }, { opacity: 1, scale: 1.04, duration: .7 }, 3.45)
    .to({}, { duration: .4 });
}

/* ---------- Juego: semáforo de salida ---------- */
function chispas() {
  const lienzo = $('.chispas');
  const ctx = lienzo.getContext('2d');
  if (quieto || !ctx) return () => {};
  let trozos = [];
  let marco = 0;
  const colores = ['#3dff3f', '#19b7f1', '#ffd400', '#ffffff'];
  const pintar = () => {
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    for (const t of trozos) {
      t.vy += .28; t.x += t.vx; t.y += t.vy; t.a += t.va; t.vida -= 1;
      ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.a);
      ctx.globalAlpha = Math.max(0, Math.min(1, t.vida / 30));
      ctx.fillStyle = t.c; ctx.fillRect(-t.s / 2, -t.s / 3, t.s, t.s * .66);
      ctx.restore();
    }
    trozos = trozos.filter((t) => t.vida > 0 && t.y < lienzo.height + 20);
    if (trozos.length) marco = requestAnimationFrame(pintar);
    else { ctx.clearRect(0, 0, lienzo.width, lienzo.height); marco = 0; }
  };
  return (x, y) => {
    lienzo.width = lienzo.clientWidth;
    lienzo.height = lienzo.clientHeight;
    for (let i = 0; i < 130; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const f = 3 + Math.random() * 11;
      trozos.push({ x, y, vx: Math.cos(ang) * f, vy: Math.sin(ang) * f - 6, a: ang, va: (Math.random() - .5) * .4, s: 6 + Math.random() * 9, c: colores[i % colores.length], vida: 70 + Math.random() * 40 });
    }
    if (!marco) marco = requestAnimationFrame(pintar);
  };
}

function juego() {
  const caja = $('.arrancada');
  if (!caja) return;
  caja.hidden = false;
  const boton = $('.arrancada__boton', caja);
  const grande = $('.arrancada__grande', caja);
  const chico = $('.arrancada__chico', caja);
  const aviso = $('.arrancada__aviso', caja);
  const salidas = $('.arrancada__salidas', caja);
  const marca = $('.arrancada__record b', caja);
  const luces = $$('.arrancada__luces span', caja);
  const celebrar = chispas();
  let estado = 'listo';
  let relojes = [];
  let inicio = 0;
  let bloqueado = 0;
  let record = Number(guardado.leer('salida-record')) || 0;
  if (record) marca.textContent = `${record} ms`;

  const poner = (e, g, c, a = '') => {
    estado = e; caja.dataset.estado = e; grande.textContent = g; chico.textContent = c; aviso.textContent = a;
  };
  const limpiar = () => { relojes.forEach(clearTimeout); relojes = []; luces.forEach((l) => l.classList.remove('on')); };

  function pulsar() {
    const ahora = performance.now();
    if (ahora < bloqueado) return;
    if (estado === 'listo' || estado === 'nulo' || estado === 'fin') {
      limpiar();
      salidas.hidden = true;
      poner('armando', 'Atención…', 'toca cuando se apaguen', 'Encendiendo las luces');
      luces.forEach((l, i) => relojes.push(setTimeout(() => l.classList.add('on'), 600 * (i + 1))));
      relojes.push(setTimeout(() => {
        luces.forEach((l) => l.classList.remove('on'));
        requestAnimationFrame(() => { inicio = performance.now(); });
        inicio = performance.now();
        poner('ya', '¡Ya!', 'toca', '¡Luces fuera!');
      }, 3000 + 400 + Math.random() * 2200));
    } else if (estado === 'armando') {
      limpiar();
      bloqueado = ahora + 500;
      poner('nulo', 'Salida en falso', 'toca para repetir', 'Te adelantaste.');
    } else if (estado === 'ya') {
      const ms = Math.round(ahora - inicio);
      bloqueado = ahora + 500;
      const nuevo = ms >= 100 && (!record || ms < record);
      if (nuevo) { record = ms; guardado.poner('salida-record', ms); marca.textContent = `${ms} ms`; }
      poner('fin', `${ms} ms`, 'toca para repetir', `${calificar(ms)}${nuevo ? ' ¡Nueva mejor marca!' : ''}`);
      salidas.hidden = false;
      if (ms >= 100 && ms < 420) {
        const c = $('.chispas').getBoundingClientRect();
        const b = boton.getBoundingClientRect();
        celebrar(b.left - c.left + b.width / 2, b.top - c.top + b.height / 2);
      }
      window.ScrollTrigger?.refresh();
    }
  }

  // En juego se mide con pointerdown; para empezar hace falta un click completo,
  // así deslizar el dedo por encima no arranca una ronda.
  let porPuntero = false;
  boton.addEventListener('pointerdown', (e) => {
    porPuntero = e.button === 0 && (estado === 'armando' || estado === 'ya');
    if (porPuntero) pulsar();
  });
  boton.addEventListener('pointercancel', () => { porPuntero = false; });
  boton.addEventListener('click', () => {
    if (porPuntero) porPuntero = false; else pulsar();
  });
  boton.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); pulsar(); }
  });
  boton.addEventListener('keyup', (e) => { if (e.key === ' ') e.preventDefault(); });
  // Barra espaciadora sin foco: solo cuando ya se está jugando y el juego se ve.
  addEventListener('keydown', (e) => {
    if (e.code !== 'Space' || e.repeat || e.target.closest('a, button, input, textarea, select')) return;
    if (estado !== 'armando' && estado !== 'ya') return;
    e.preventDefault();
    pulsar();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (estado === 'armando' || estado === 'ya')) { limpiar(); poner('listo', 'Empezar', 'o pulsa la barra espaciadora'); }
  });
}

/* ---------- Test de tres preguntas ---------- */
function cuestionario() {
  const caja = $('.cuestionario');
  if (!caja) return;
  caja.hidden = false;
  const paso = $('.cuestionario__paso', caja);
  const titulo = $('.cuestionario__pregunta', caja);
  const opciones = $('.cuestionario__opciones', caja);
  const atras = $('.cuestionario__atras', caja);
  const resultado = $('.cuestionario__resultado', caja);
  const barras = $$('.cuestionario__barra i', caja);
  const respuestas = {};
  let n = 0;

  function mostrar(enfocar) {
    const q = preguntas(respuestas)[n];
    resultado.hidden = true;
    for (const el of [paso, titulo, opciones]) el.hidden = false;
    atras.hidden = n === 0;
    paso.textContent = `Pregunta ${n + 1} de 3`;
    titulo.textContent = q.texto;
    barras.forEach((b, i) => b.classList.toggle('on', i <= n));
    const desde = performance.now();
    opciones.replaceChildren(...q.opciones.map((o) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = o.texto;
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
    window.ScrollTrigger?.refresh();
  }

  function terminar() {
    const r = recomendar(respuestas);
    for (const el of [paso, titulo, opciones, atras]) el.hidden = true;
    resultado.hidden = false;
    resultado.dataset.mundo = r.mundo;
    $('.cuestionario__marca', resultado).textContent = `Lo tuyo está en ${r.marca}`;
    const img = $('img', resultado);
    img.src = r.foto;
    img.alt = '';
    const h = $('h3', resultado);
    h.textContent = r.nombre;
    $('.cuestionario__porque', resultado).textContent = r.sobrepasa ? `${r.porque} Se sale un poco de tu presupuesto, pero es lo que encaja con tu respuesta.` : r.porque;
    $('.precio', resultado).textContent = formatoPrecio(r.precio);
    $('.boton', resultado).href = r.url;
    h.focus({ preventScroll: true });
    window.ScrollTrigger?.refresh();
  }

  atras.addEventListener('click', () => { n -= 1; mostrar(true); });
  $('.cuestionario__repetir', caja).addEventListener('click', () => { n = 0; mostrar(true); });
  mostrar(false);
}

/* ---------- Atajos del móvil: aparecen al dejar la portada ---------- */
function atajos() {
  const barra = $('.atajos');
  const portada = $('.puertas');
  const final = $('#contacto');
  if (!barra || !('IntersectionObserver' in window)) return;
  let enPortada = true;
  let enFinal = false;
  const pintar = () => barra.classList.toggle('visible', !enPortada && !enFinal);
  new IntersectionObserver(([e]) => { enPortada = e.isIntersecting; pintar(); }).observe(portada);
  // Se esconde cuando contacto ya ocupa la parte alta de la pantalla, y sigue así hasta el pie.
  new IntersectionObserver(([e]) => { enFinal = e.isIntersecting || e.boundingClientRect.top < 0; pintar(); }, { rootMargin: '0px 0px -40% 0px' }).observe(final);
}

/* ---------- Cinta: botón para pausarla ---------- */
function cinta() {
  const boton = $('.cinta__pausa');
  if (!boton) return;
  boton.hidden = false;
  boton.addEventListener('click', () => {
    const quieta = boton.closest('.cinta').classList.toggle('quieta');
    boton.textContent = quieta ? 'Reanudar' : 'Pausar';
  });
}

cinta();
juego();
cuestionario();
puertasVivas();
atajos();
escenas();
apertura();
