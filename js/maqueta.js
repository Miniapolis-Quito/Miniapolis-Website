// Motor de la maqueta: WebGL2 propio, sin librerías. Sol con sombras, farolas de
// noche y desenfoque de miniatura. Solo dibuja; el guion y el juego le dicen qué.
import { enRuta, MUESTRAS, tramo, trafico, mezclar, limitar, suave, despeje, TABLERO, CARRIL, CONTRARIO } from './avenida.js?v=99628a2381db';
import * as M from './maqueta-malla.js?v=99628a2381db';
import { CAJA, PIEZAS, carrera, enPieza, gesto, fuga, enCalleRepisa, avanceRepisa } from './vitrina.js?v=99628a2381db';
import { repisa, deParedes, manga, radar, MANGA, RADAR, FOCOS } from './vitrina-malla.js?v=99628a2381db';

/* ---------- Matrices (columna mayor) ---------- */
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c += 1) for (let r = 0; r < 4; r += 1) for (let k = 0; k < 4; k += 1) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o; };
const resta = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unidad = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const punto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mirar = (o, t) => { const z = unidad(resta(o, t)); const x = unidad(cruz([0, 1, 0], z)); const y = cruz(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -punto(x, o), -punto(y, o), -punto(z, o), 1]); };
const lente = (tanY, asp, n, f, dx, dy) => new Float32Array([1 / (tanY * asp), 0, 0, 0, 0, 1 / tanY, 0, 0, -dx, -dy, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0]);
const orto = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1]);
/** Coloca un objeto: posición, rumbo, cabeceo, alabeo y escala. */
const colocar = ([x, y, z], rumbo = 0, cabeceo = 0, alabeo = 0, e = 1) => {
  const [a, b, c, d, g, h] = [Math.cos(rumbo), Math.sin(rumbo), Math.cos(cabeceo), Math.sin(cabeceo), Math.cos(alabeo), Math.sin(alabeo)];
  const R = [[a * g + b * d * h, c * h, -b * g + a * d * h], [-a * h + b * d * g, c * g, b * h + a * d * g], [b * c, -d, a * c]];
  return new Float32Array([...R[0].map((v) => v * e), 0, ...R[1].map((v) => v * e), 0, ...R[2].map((v) => v * e), 0, x, y, z, 1]);
};

const JET = PIEZAS.find((p) => p.id === 'jet');

/* ---------- Sombreadores ---------- */
const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec4 aC; layout(location=2) in vec2 aT;
uniform mat4 uVP, uM, uSol; out vec3 vP; out vec4 vC; out vec2 vT; out vec4 vS;
void main(){ vec4 w=uM*vec4(aP,1.); vP=w.xyz; vC=aC; vT=aT; vS=uSol*w; gl_Position=uVP*w; }`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP; in vec4 vC; in vec2 vT; in vec4 vS; out vec4 o;
uniform vec3 uOjo,uSolDir,uSolCol,uCielo,uSuelo,uFondo,uFaro,uFaroDir; uniform vec3 uFarolas[16];
uniform float uNoche,uFoco,uBorroso,uSombra,uNiebla; uniform sampler2DShadow uMapa; uniform sampler2D uAtlas,uPantalla;
vec3 lin(vec3 c){ return c*c*(c*.305+.682)+c*.0125; }
void main(){
  vec3 n=normalize(cross(dFdx(vP),dFdy(vP))); vec3 v=uOjo-vP; if(dot(n,v)<0.) n=-n; float d=length(v);
  vec3 c=vC.rgb; float brillo=vC.a*uNoche;
  if(vT.x>=1.9){ c=texture(uPantalla,vec2(vT.x-2.,1.-vT.y)).rgb; o=vec4(c,clamp(abs(d-uFoco)/uFoco*uBorroso,0.,1.)); return; }
  if(vT.x>=0.) c=texture(uAtlas,vT).rgb;
  c=lin(c);
  float l=max(dot(n,uSolDir),0.), s=1.;
  if(uSombra>0.){ vec3 q=vS.xyz*.5+.5; q.z-=.0012+.0022*(1.-l);
    if(all(greaterThan(q.xy,vec2(0.)))&&all(lessThan(q.xyz,vec3(1.)))){ s=0.; vec2 t=1./vec2(textureSize(uMapa,0));
      for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture(uMapa,vec3(q.xy+vec2(i,j)*t*1.1,q.z)); s/=9.; } s=mix(1.,s,uSombra); }
  vec3 luz=uSolCol*l*s+mix(uSuelo,uCielo,n.y*.5+.5);
  if(uNoche>.02){ for(int i=0;i<16;i++){ vec3 a=uFarolas[i]-vP; float r=dot(a,a); if(r<200.) luz+=vec3(1.,.66,.3)*uNoche*70.*max(dot(n,a/sqrt(r)),0.)/(r+9.)*(1.-r/200.); }
    vec3 a=uFaro-vP; float r=length(a); float k=smoothstep(.80,.97,dot(-a/r,uFaroDir)); luz+=vec3(1.,.93,.75)*uNoche*k*26.*max(dot(n,a/r),.15)/(r*r*.25+9.); }
  c=c*luz+c*brillo*1.7;
  c=mix(c,lin(uFondo),clamp(1.-exp(-max(d-uNiebla,0.)*.0045),0.,.85));
  c=1.-exp(-c*1.25); c=pow(c,vec3(1./2.2));
  o=vec4(c,clamp(abs(d-uFoco)/uFoco*uBorroso,0.,1.));
}`;
const VSS = '#version 300 es\nlayout(location=0) in vec3 aP; uniform mat4 uVP,uM; void main(){ gl_Position=uVP*uM*vec4(aP,1.); }';
const FSS = '#version 300 es\nprecision mediump float; void main(){}';
// Figuras de la repisa: la foto de cada producto y las letras de su nombre, en pie sobre
// la maqueta. uModo: 0 foto, 1 letra de un color, 2 mancha de sombra en el suelo.
const VF = '#version 300 es\nlayout(location=0) in vec3 aP; layout(location=2) in vec2 aT; uniform mat4 uVP,uM; uniform vec4 uUV; out vec2 vT; void main(){ vT=uUV.xy+aT*uUV.zw; gl_Position=uVP*uM*vec4(aP,1.); }';
const FFI = `#version 300 es
precision highp float; in vec2 vT; out vec4 o; uniform sampler2D uT; uniform vec4 uColor; uniform float uModo;
void main(){ if(uModo>1.5){ float d=length(vT-.5)*2.; o=vec4(uColor.rgb,1.)*uColor.a*pow(max(1.-d,0.),1.6); return; }
  vec4 c=texture(uT,vT); o=uModo>.5?vec4(uColor.rgb,1.)*c.a*uColor.a:vec4(c.rgb*uColor.rgb,c.a)*uColor.a; }`;
const FFS = '#version 300 es\nprecision mediump float; in vec2 vT; uniform sampler2D uT; void main(){ if(texture(uT,vT).a<.5) discard; }';
const VQ = '#version 300 es\nout vec2 t; void main(){ t=vec2((gl_VertexID<<1)&2,gl_VertexID&2); gl_Position=vec4(t*2.-1.,0.,1.); }';
// Desenfoque separable que no deja sangrar lo nítido sobre lo borroso.
const FB = `#version 300 es
precision highp float; in vec2 t; out vec4 o; uniform sampler2D uT; uniform vec2 uD;
void main(){ vec4 c=texture(uT,t); vec3 a=c.rgb*(c.a+.02); float w=c.a+.02, m=c.a*.2; for(int i=1;i<=6;i++){ float g=exp(-float(i*i)*.07); for(int k=-1;k<=1;k+=2){ vec4 q=texture(uT,t+uD*float(i*k)); float p=g*(q.a+.02); a+=q.rgb*p; w+=p; m+=q.a*g*.1; } } o=vec4(a/w,min(max(m,c.a*.8),1.)); }`;
const FF = `#version 300 es
precision highp float; in vec2 t; out vec4 o; uniform sampler2D uT,uB; uniform float uVelo;
void main(){ vec4 c=texture(uT,t), b=texture(uB,t); vec3 r=mix(c.rgb,b.rgb,smoothstep(.06,.5,max(c.a,b.a*.7))); float g=dot(r,vec3(.3,.6,.1)); r=mix(vec3(g),r,1.08); vec2 q=t-.5; o=vec4(r*(1.-uVelo*dot(q,q)),1.); }`;

/* ---------- Luz según la hora: día, ocaso, noche ---------- */
const HORAS = [
  { fondo: [0.62, 0.83, 0.90], sol: [-0.55, 0.78, 0.5], solCol: [2.05, 1.85, 1.5], cielo: [0.62, 0.78, 0.95], suelo: [0.34, 0.33, 0.26], noche: 0 },
  { fondo: [0.96, 0.62, 0.45], sol: [-0.82, 0.36, 0.42], solCol: [2.3, 1.15, 0.6], cielo: [0.62, 0.48, 0.66], suelo: [0.3, 0.2, 0.2], noche: 0.45 },
  { fondo: [0.075, 0.125, 0.27], sol: [0.5, 0.75, 0.35], solCol: [0.16, 0.22, 0.4], cielo: [0.11, 0.17, 0.36], suelo: [0.05, 0.06, 0.12], noche: 1 },
];
HORAS.push(HORAS[1]);
export function luzDe(hora) {
  // La hora da la vuelta: 0 día, 1 ocaso, 2 noche, 3 amanecer, 4 otra vez día.
  const h = hora % 4; const i = Math.floor(h); const t = h - i; const [a, b] = [HORAS[i], HORAS[(i + 1) % 4]];
  const m = (k) => a[k].map((v, j) => mezclar(v, b[k][j], t));
  return { fondo: m('fondo'), sol: unidad(m('sol')), solCol: m('solCol'), cielo: m('cielo'), suelo: m('suelo'), noche: mezclar(a.noche, b.noche, t) };
}

// Cede el hilo entre dos piezas para que la página siga atendiendo toques y desplazamiento.
const respiro = () => (globalThis.scheduler?.yield ? scheduler.yield() : new Promise((ok) => { setTimeout(ok); }));

/** Construye la ciudad por partes. Devuelve null si el equipo no tiene WebGL2. */
export async function crearMaqueta(lienzo, { calidad = 1 } = {}) {
  const gl = lienzo.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const imagen = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const logos = [imagen('./img/rh/logo.webp'), imagen('./img/sr/logo.webp')];

  // Primero se encargan todos los programas y al final se preguntan: así la tarjeta los
  // compila a la vez y sin detener la página.
  const encargar = (vs, fs) => {
    const p = gl.createProgram();
    for (const [t, f] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(t); gl.shaderSource(s, f); gl.compileShader(s); gl.attachShader(p, s); }
    gl.linkProgram(p);
    return p;
  };
  const paralelo = gl.getExtension('KHR_parallel_shader_compile');
  const encargos = Object.entries({ ciudad: [VS, FS], sombra: [VSS, FSS], borroso: [VQ, FB], final: [VQ, FF], figura: [VF, FFI], figuraSombra: [VF, FFS] }).map(([k, f]) => [k, encargar(...f)]);
  const P = {};
  const recoger = async () => {
    for (const [k, p] of encargos) {
      while (paralelo && !gl.isContextLost() && !gl.getProgramParameter(p, paralelo.COMPLETION_STATUS_KHR)) await new Promise((ok) => { setTimeout(ok, 12); });
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'WebGL');
      const u = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i += 1) { const { name } = gl.getActiveUniform(p, i); u[name.replace('[0]', '')] = gl.getUniformLocation(p, name); }
      P[k] = { p, u };
      await respiro();
    }
  };

  const subir = (malla) => {
    const { buf, n } = malla.datos(); const vao = gl.createVertexArray();
    gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 24, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16);
    return { vao, n };
  };
  const V = {};
  const obra = M.ciudadPorPartes(); let parte = obra.next();
  while (!parte.done) { await respiro(); parte = obra.next(); }
  V.ciudad = subir(parte.value); await respiro();
  for (const [k, malla] of Object.entries({ auto: M.protagonista, trepador: M.trepador, avion: M.avion, helice: M.helice, heli: M.heli, rotor: M.rotor, cola: M.rotorCola, banderin: M.banderin, rueda: M.rueda, retro: M.lucesRetro, repisa, manga, radar })) { V[k] = subir(malla()); await respiro(); }

  V.paredes = deParedes().map(subir); V.vecinos = []; for (const v of M.VECINOS) { V.vecinos.push(subir(M.vecino(v))); await respiro(); }

  /* Texturas y destinos */
  const textura = (w, h, interno = gl.RGBA8, filtro = gl.LINEAR) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, interno, w, h);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filtro], [gl.TEXTURE_MAG_FILTER, filtro], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const destino = (w, h) => { const t = textura(w, h); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f, t, w, h }; };
  const conMuestras = (w, h) => {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES)); const r = [];
    for (const [form, punto2] of [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]]) { const b = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, b); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, form, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, punto2, gl.RENDERBUFFER, b); r.push(b); }
    return { f, w, h, r };
  };
  const TS = calidad < 1 ? 1024 : 2048;
  const mapa = textura(TS, TS, gl.DEPTH_COMPONENT24, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  const fMapa = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fMapa);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, mapa, 0); gl.drawBuffers([gl.NONE]);
  const tele = { ms: conMuestras(768, 432), nitido: destino(768, 432) };
  let D = null; let escala = calidad;
  // Rótulos y nombres se dibujan en medidas de 2048; en un teléfono basta la mitad de lado,
  // que se sube a la tarjeta cuatro veces más rápido.
  const pliego = () => { const c = document.createElement('canvas'); const k = calidad < 1 ? 0.5 : 1; c.width = 2048 * k; c.height = 2048 * k; const x = c.getContext('2d'); x.scale(k, k); return { c, x }; };

  /* Rótulos: un lienzo 2D con logotipos, placas y señal. */
  const atlas = gl.createTexture();
  const dibujarAtlas = async () => {
    const { c, x } = pliego();
    const pintar = (rh, sr) => {
      const texto = (t, cx, cy, px, col, ancho, est = 'condensed') => { x.fillStyle = col; x.font = `800 ${px}px Anybody, sans-serif`; x.fontStretch = est; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, cx, cy, ancho); };
      x.fillStyle = '#0c1522'; x.fillRect(0, 0, 2048, 512);
      const encajar = (i, cx) => { if (!i) return; const k = Math.min(900 / i.width, 440 / i.height); x.drawImage(i, cx - (i.width * k) / 2, 256 - (i.height * k) / 2, i.width * k, i.height * k); };
      encajar(rh, 512); encajar(sr, 1536);
      x.fillStyle = '#14263d'; x.fillRect(0, 512, 1024, 256); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(18, 530, 988, 220);
      texto('Av. Eloy Alfaro', 512, 648, 142, '#fff', 900);
      x.fillStyle = '#ffbf1f'; x.fillRect(0, 768, 2048, 256);
      texto('Racing Hobbies X SimRacing Ecuador', 1024, 902, 150, '#14263d', 1900);
      for (const [k, n] of [[0, 'N40-413'], [1, 'N40-413']]) { x.fillStyle = '#fff'; x.fillRect(k * 512, 1024, 512, 256); x.strokeStyle = '#14263d'; x.lineWidth = 14; x.strokeRect(k * 512 + 14, 1038, 484, 228); texto(n, k * 512 + 256, 1160, 150, '#14263d', 420); }
      gl.bindTexture(gl.TEXTURE_2D, atlas); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    };
    // Un solo punto de tinta hasta que estén la letra y los logotipos: el lienzo grande se sube una vez.
    gl.bindTexture(gl.TEXTURE_2D, atlas); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([12, 21, 34, 255]));
    await document.fonts?.load('800 40px Anybody').catch(() => {});
    const [rh, sr] = await Promise.all(logos);
    if (!gl.isContextLost()) pintar(rh, sr);
  };
  const listo = dibujarAtlas();

  /* Repisa: fotos de los productos (se piden al acercarse) y un atlas con sus nombres. */
  const lamina = (() => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, 0, 0, 0, 1, 0.5, 0, 0, 1, 1, 0.5, 1, 0, 1, 0, -0.5, 0, 0, 0, 1, 0.5, 1, 0, 1, 0, -0.5, 1, 0, 0, 0]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 20, 12);
    return { vao, n: 6 };
  })();
  const calco = (fuente) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const fotos = new Map(); let nombres = null; let pidiendo = null;
  function pedirPiezas() {
    pidiendo ??= (async () => {
      const cargas = PIEZAS.flatMap((p) => p.fotos.map((f) => f.src)).filter((f, i, a) => a.indexOf(f) === i).map((src) => new Promise((ok) => {
        const i = new Image(); i.onerror = ok; i.src = `./img/vitrina/${src}.webp`;
        i.onload = () => { if (!gl.isContextLost()) fotos.set(src, { t: calco(i), k: i.height / i.width }); ok(); };
      }));
      await document.fonts?.load('800 40px Anybody').catch(() => {});
      const { c, x } = pliego(); const alto = 2048 / 7;
      x.fillStyle = '#fff'; x.font = '800 270px Anybody, sans-serif'; x.fontStretch = 'extra-condensed'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
      const uv = PIEZAS.map((p, i) => {
        const [cx, base] = [(i % 2) * 1024 + 512, Math.floor(i / 2) * alto + 250]; const w = Math.min(980, x.measureText(p.palabra).width);
        x.fillText(p.palabra, cx, base, 980);
        // Recuadro de la palabra: de la línea base a la altura de las mayúsculas, con sitio para la tilde.
        return { uv: [(cx - w / 2 - 8) / 2048, (base - 246) / 2048, (w + 16) / 2048, 250 / 2048], k: 250 / (w + 16) };
      });
      nombres = { t: calco(c), uv };
      await Promise.all(cargas);
    })();
    return pidiendo;
  }

  /** Todo lo que está en pie en la repisa para este cuadro, de atrás hacia delante. */
  function figuras(u, t, ojo) {
    // En vertical los nombres se estrechan para caber y suben para que el producto no los tape.
    const lista = []; const [cw, ch] = [lienzo.clientWidth, lienzo.clientHeight]; const vertical = cw < ch;
    // Hasta dónde llega el cielo visible bajo la cabecera, a la altura de las letras.
    const techo = 3.4 + ((vertical ? 0.7 : 1) - (vertical ? 168 : 132) / ch) * 9.2 * Math.max(1, (0.85 * ch) / cw);
    // Acostada, el letrero ocupa la izquierda: el nombre se ajusta al hueco que queda a la derecha.
    const cartel = (ch <= 520 ? Math.min(330, cw * 0.44) + 30 : 480) / cw;
    const hueco = vertical ? 14.4 : limitar((0.65 - cartel) * 36.8 * (cw / ch), 9, 17);
    PIEZAS.forEach((p, i) => {
      const g = gesto(p, u); const d = resta(ojo, enPieza(p, 0, 3, 0));
      // Son planos: por detrás no se dibujan.
      if (d[0] * Math.sin(p.giro) + d[2] * Math.cos(p.giro) < 0) return;
      const gira = p.giro + limitar(Math.atan2(Math.sin(Math.atan2(d[0], d[2]) - p.giro), Math.cos(Math.atan2(d[0], d[2]) - p.giro)), -0.5, 0.5);
      const alzado = -limitar(Math.atan2(d[1], Math.hypot(d[0], d[2])), 0, 0.45);
      const talla = (m, w, h) => { const o = new Float32Array(m); for (let k = 0; k < 3; k += 1) { o[k] *= w; o[4 + k] *= h; } return o; };
      const orden = Math.hypot(...d);
      if (nombres) {
        const { uv, k } = nombres.uv[i]; const w = Math.min(p.sim ? 11 : hueco, (p.sim ? 3 : limitar(techo - (vertical ? 5 : 4.2), 3, 6.2)) / k); const h = w * k;
        const y = p.sim ? (vertical ? 9.4 : Math.min(9.4, techo - 0.8)) - h : vertical ? Math.min(5.8, techo - h) : Math.max(4.2, Math.min(4.2 + (17 - hueco) * 0.35, techo - h)); const capas = 7;
        for (let n = 0; n < capas; n += 1) lista.push({ orden: orden + 6 - n * 0.01, m: talla(colocar(enPieza(p, 0, y, (p.sim ? -5.6 : -6.4) + n * 0.09), p.giro), w, h), t: nombres.t, uv, modo: 1, color: n === capas - 1 ? [1, 1, 1, 1] : [0.08, 0.15, 0.24, 1], sombra: n === 0 && !p.sim });
      }
      for (const f of p.fotos) {
        const foto = fotos.get(f.src); if (!foto) continue;
        if (f.cara) {
          const techo = f.cara === 'techo'; const m = colocar(enPieza(p, CAJA.x, CAJA.y + (techo ? CAJA.h : 0), CAJA.z), p.giro + CAJA.giro, techo ? -Math.PI / 2 : 0);
          lista.push({ orden: orden + 2, m: talla(m, CAJA.w, techo ? CAJA.d : CAJA.h), t: foto.t, uv: [0, 0, 1, 1], modo: 0, color: [1, 1, 1, 1] }); continue;
        }
        const q = g; const w = f.w * q.e; const h = w * foto.k; const x = (f.x || 0) + q.x; const { y, z } = f;
        // Sombras de contacto: cada apoyo cae en el suelo donde la foto lo muestra, y se abre al despegar.
        const alto = limitar(q.y / 7);
        for (const [px, ph, pw, pd] of f.pies || []) lista.push({ orden: orden + 0.4 - z * 0.1, m: talla(colocar(enPieza(p, x + (px - 0.5) * w, y + 0.02, z - ph * w * fuga(p, y, z) + (pd * w) / 2), p.giro, -Math.PI / 2 + 0.0001), pw * w * (1.12 + alto * 0.4), pd * w * 1.12), modo: 2, uv: [0, 0, 1, 1], color: [0.03, 0.05, 0.09, (pw < 0.35 ? 0.95 : 0.8) * (1 - alto * 0.75)] });
        lista.push({ orden: orden - z * 0.1, m: talla(colocar(enPieza(p, x, y + q.y, z), gira, alzado, q.giro), w, h), t: foto.t, uv: [0, 0, 1, 1], modo: 0, color: [1, 1, 1, 1] });
      }
    });
    return lista.sort((a, b) => b.orden - a.orden);
  }
  function dibujarFiguras(prog, vp, lista) {
    const u = usar(prog); gl.uniformMatrix4fv(u.uVP, false, vp); gl.uniform1i(u.uT, 0); gl.bindVertexArray(lamina.vao);
    for (const f of lista) {
      if (f.t) enlazar(0, f.t);
      gl.uniformMatrix4fv(u.uM, false, f.m); gl.uniform4fv(u.uUV, f.uv);
      if (u.uColor) { gl.uniform4fv(u.uColor, f.color); gl.uniform1f(u.uModo, f.modo); }
      gl.drawArrays(gl.TRIANGLES, 0, lamina.n);
    }
  }

  function medir() {
    const dpr = Math.min(devicePixelRatio || 1, 2) * escala;
    // Tope de píxeles: una pantalla 4K no necesita dibujar 8 millones por cuadro.
    const tope = Math.sqrt(2.6e6 / Math.max(1, lienzo.clientWidth * lienzo.clientHeight));
    const k = Math.min(dpr, tope);
    const w = Math.max(2, Math.round(lienzo.clientWidth * k)); const h = Math.max(2, Math.round(lienzo.clientHeight * k));
    if (D && D.w === w && D.h === h) return;
    if (D) { for (const d of [D.nitido, D.a, D.b]) { gl.deleteFramebuffer(d.f); gl.deleteTexture(d.t); } gl.deleteFramebuffer(D.ms.f); D.ms.r.forEach((b) => gl.deleteRenderbuffer(b)); }
    lienzo.width = w; lienzo.height = h;
    D = { w, h, ms: conMuestras(w, h), nitido: destino(w, h), a: destino(w >> 1, h >> 1), b: destino(w >> 1, h >> 1) };
  }

  const usar = (prog) => { gl.useProgram(prog.p); return prog.u; };
  const dibujar = (u, objetos) => { for (const [v, m] of objetos) { gl.uniformMatrix4fv(u.uM, false, m); gl.bindVertexArray(v.vao); gl.drawArrays(gl.TRIANGLES, 0, v.n); } };
  const enlazar = (n, t) => { gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, t); };
  const YO = colocar([0, 0, 0]);

  function sombras(L, centro, radio, objetos, enPie) {
    const v = mirar(centro.map((c, i) => c + L.sol[i] * 150), centro); const m = mul(orto(radio, 20, 320), v);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fMapa); gl.viewport(0, 0, TS, TS); gl.clear(gl.DEPTH_BUFFER_BIT);
    const u = usar(P.sombra); gl.uniformMatrix4fv(u.uVP, false, m); dibujar(u, objetos);
    if (enPie) dibujarFiguras(P.figuraSombra, m, enPie.filter((f) => f.sombra));
    return m;
  }

  function escena(dest, cam, L, objetos, sol, faro, conPantalla, enPie) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest.ms.f); gl.viewport(0, 0, dest.ms.w, dest.ms.h);
    gl.clearColor(...L.fondo, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const u = usar(P.ciudad); const foco = Math.hypot(...resta(cam.ojo, cam.mira));
    const vp = mul(lente(Math.tan((cam.campo * Math.PI) / 360) * (cam.zoom || 1), dest.ms.w / dest.ms.h, 0.4, 420, cam.dx || 0, cam.dy || 0), mirar(cam.ojo, cam.mira)); gl.uniformMatrix4fv(u.uVP, false, vp);
    gl.uniformMatrix4fv(u.uSol, false, sol || YO);
    for (const [k, v] of [['uOjo', cam.ojo], ['uSolDir', L.sol], ['uSolCol', L.solCol], ['uCielo', L.cielo], ['uSuelo', L.suelo], ['uFondo', L.fondo], ['uFaro', faro.p], ['uFaroDir', faro.d]]) gl.uniform3fv(u[k], v);
    const cerca = [...M.FAROLAS, ...(enPie ? FOCOS : [])].sort((a, b) => Math.hypot(...resta(a, cam.mira)) - Math.hypot(...resta(b, cam.mira))).slice(0, 16);
    gl.uniform3fv(u.uFarolas, cerca.flat());
    for (const [k, v] of [['uNoche', L.noche], ['uFoco', foco], ['uBorroso', cam.borroso], ['uSombra', sol ? mezclar(1, 0, suave(0.6, 1, L.noche)) : 0], ['uNiebla', Math.max(45, foco * 1.1)]]) gl.uniform1f(u[k], v);
    enlazar(0, mapa); enlazar(1, atlas); enlazar(2, conPantalla ? tele.nitido.t : null);
    gl.uniform1i(u.uMapa, 0); gl.uniform1i(u.uAtlas, 1); gl.uniform1i(u.uPantalla, 2);
    dibujar(u, objetos);
    if (enPie) {
      // El alfa del destino guarda el desenfoque: las figuras lo ponen a cero, siempre nítidas.
      gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      dibujarFiguras(P.figura, vp, enPie);
      gl.depthMask(true); gl.disable(gl.BLEND);
    }
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, dest.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, dest.nitido.f);
    gl.blitFramebuffer(0, 0, dest.ms.w, dest.ms.h, 0, 0, dest.ms.w, dest.ms.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }

  function acabado(L) {
    gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(null);
    const u = usar(P.borroso); gl.uniform1i(u.uT, 0); const k = D.h / 900;
    for (const [de, a, x, y] of [[D.nitido, D.a, 1, 0], [D.a, D.b, 0, 1]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, a.f); gl.viewport(0, 0, a.w, a.h); enlazar(0, de.t); gl.uniform2f(u.uD, (x * 1.9 * k) / D.w, (y * 1.9 * k) / D.h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, D.w, D.h);
    const f = usar(P.final); enlazar(0, D.nitido.t); enlazar(1, D.b.t); gl.uniform1i(f.uT, 0); gl.uniform1i(f.uB, 1); gl.uniform1f(f.uVelo, 0.3 * L.noche); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);
  }

  const vuelo = (t) => { const a = t * 0.32 + 2.2; return { p: [-4 + Math.cos(a) * 42, 27 + Math.sin(a * 2) * 2.5, -6 + Math.sin(a) * 27], r: Math.atan2(-Math.sin(a) * 42, Math.cos(a) * 27) }; };
  /** Por los escaparates de radio control, la avioneta va y viene detrás de los productos. */
  const vueloEn = (u, t, juego) => {
    const k = juego ? 0 : suave(8.9, 9.7, u) * (1 - suave(16.2, 16.9, u)); if (!k) return vuelo(t);
    const en = (s) => { const a = s * 0.45; const q = [mezclar(-60, 60, limitar((u - 10) / 6)) + Math.cos(a) * 30, 8.3 + Math.sin(a * 2) * 0.4, 50.5 + Math.sin(a) * 2]; return vuelo(s).p.map((x, i) => mezclar(x, q[i], k)); };
    const [p, q] = [en(t), en(t + 0.05)];
    return { p, r: Math.atan2(q[0] - p[0], q[2] - p[2]) };
  };
  const encima = (r) => [r.p[0] - r.dir[1] * CARRIL, r.p[1] + 0.12, r.p[2] + r.dir[0] * CARRIL];

  /** Un auto con sus ruedas: carrocería (con su propio balanceo) y cuatro ruedas que giran lo que avanzan. */
  function coche(cuerpo, m, metros, { balanceo = YO, direccion = 0, saltos = [0, 0, 0, 0] } = {}) {
    const { r, x, z } = M.RUEDA;
    return [[cuerpo, mul(m, balanceo)], ...[[x, z], [-x, z], [x, -z], [-x, -z]].map(([a, b], i) => [V.rueda, mul(m, colocar([a, r + saltos[i], b], b > 0 ? direccion : 0, (metros / r) % (Math.PI * 2)))])];
  }
  /** El trepador, apoyado en las cuatro ruedas. */
  function trepar(t) {
    const q = M.enRocas(t); const m = colocar(q.p, q.rumbo, q.cabeceo, q.alabeo);
    return { q, objetos: coche(V.trepador, mul(m, colocar([0, -M.RUEDA.r, 0])), q.s / Math.cos(q.cabeceo), { saltos: q.saltos }) };
  }

  /** Dónde está la cámara para un plano del guion, ahora mismo. */
  const vueloHeli = (t) => ({ p: [24 + Math.sin(t * 0.4) * 4, 17 + Math.sin(t * 0.9), 2 + Math.cos(t * 0.5) * 5], r: t * 0.25 });
  function plano(k, ruta, t, roca) {
    if (k.junto) {
      const [dx, dz] = ruta.dir; const p = encima(ruta);
      const desde = ([r, y, f]) => [p[0] - dz * r + dx * f, p[1] + y, p[2] + dx * r + dz * f];
      return { ...k, ojo: desde(k.junto), mira: desde(k.mirada) };
    }
    if (k.roca) return { ...k, ojo: [roca[0] - 3, roca[1] + 2.6, roca[2] + 15], mira: [roca[0] - 0.4, roca[1] + 0.4, roca[2]] };
    if (k.avion) { const v = vuelo(t); const f = [Math.sin(v.r), Math.cos(v.r)]; return { ...k, ojo: [v.p[0] - f[0] * 11 + f[1] * 7, v.p[1] + 5.5, v.p[2] - f[1] * 11 - f[0] * 7], mira: [v.p[0] + f[0] * 2, v.p[1] - 0.6, v.p[2] + f[1] * 2] }; }
    // El helicóptero se mira de costado, un poco desde abajo del rotor.
    if (k.heli) { const { p, r } = vueloHeli(t); const f = [Math.sin(r), Math.cos(r)]; return { ...k, ojo: [p[0] + f[1] * 13 + f[0] * 7, p[1] + 3.4, p[2] - f[0] * 13 + f[1] * 7], mira: [p[0], p[1] - 0.2, p[2]] }; }
    return k;
  }

  /** Volante de la pantalla: la misma toma sirve dentro y fuera del televisor. */
  const avanceTele = (u, t) => 0.98 + t * 0.012 + Math.max(0, u - 5) * 0.12;
  const enPantalla = (u, t) => enRuta(avanceTele(u, t));
  const camaraTele = (r) => plano({ junto: [0, 3.6, -9.5], mirada: [0, 1.6, 9], campo: 52, borroso: 0.7 }, r, 0);

  /**
   * Dibuja un cuadro. u: capítulo; t: segundos; dx, dy: desplazamiento del encuadre
   * para dejar sitio al texto; juego: estado del modo conducción.
   */
  function pintar({ u = 0, t = 0, dx = 0, dy = 0, juego = null }) {
    medir(); if (gl.isContextLost()) return null;
    gl.enable(gl.DEPTH_TEST);
    const { a, b, t: k, e } = tramo(u);
    // La repisa sube desde abajo cuando el recorrido deja atrás la maqueta.
    const sube = suave(8.04, 8.85, u); const enRepisa = !juego && u > 8.04; const by = (sube - 1) * 46; if (!juego && u > 5) pedirPiezas();
    const L = luzDe(juego ? juego.hora : mezclar(a.hora, b.hora, k));
    const dentro = !juego && u >= 6; const conPantalla = !juego && u > 4.6 && u < 6;
    const rTele = enPantalla(u, t); const rScroll = enRuta(mezclar(a.s, b.s, k));
    const rAuto = dentro ? rTele : rScroll;
    // Al conducir, el trepador sube y baja su senda por su cuenta.
    const trepa = trepar(juego ? 0.5 - 0.5 * Math.cos(t * 0.09) : mezclar(suave(2.4, 3.65, u), limitar((u - 2.4) / 1.25), 0.6));
    const roca = trepa.q.p;
    const baile = Math.sin(t * 9) * 0.012; const temblor = colocar([0, 0, 0], 0, baile, baile * 0.6);
    const enCalle = (r, s) => coche(V.auto, colocar(encima(r), r.rumbo, -Math.atan(r.cuesta)), s * MUESTRAS.total, { balanceo: temblor });
    const sTele = avanceTele(u, t);
    const elAuto = juego
      ? coche(V.auto, colocar(juego.p, juego.rumbo, juego.cabeceo, juego.ladeo), juego.rodado, { balanceo: colocar([0, 0, 0], 0, juego.hundido, juego.alabeo), direccion: -juego.giro * 0.42 })
      : enCalle(rAuto, dentro ? sTele : mezclar(a.s, b.s, k));
    const v = vueloEn(u, t, juego); const mv = colocar(v.p, v.r, Math.sin(t * 0.8) * 0.05, -0.28);
    const { p: h, r: hr } = vueloHeli(t); const mh = colocar(h, hr, 0.08);
    const vecino = (i, s, talla) => { const r = enRuta(s); return [V.vecinos[i % V.vecinos.length], colocar([r.p[0] + r.dir[1] * CONTRARIO, r.p[1] + 0.1, r.p[2] - r.dir[0] * CONTRARIO], r.rumbo + Math.PI, Math.atan(r.cuesta), 0, 0.95 * talla)]; };
    const vecinos = juego ? juego.vecinos.map((v, i) => vecino(i, v.s, 1)) : trafico(t, u).map(({ s, talla }, i) => talla > 0.02 && vecino(i, s, talla)).filter(Boolean);
    const base = [
      ...vecinos,
      [V.ciudad, YO], ...trepa.objetos,
      [V.avion, mv], [V.helice, mul(mv, colocar([0, 0, 2.6], 0, 0, t * 31))],
      [V.heli, mh], [V.rotor, mul(mh, colocar([0, 1.72, 0.1], t * 24))], [V.cola, mul(mh, colocar([0.3, 1, -4.5], 0, t * 37))],
    ];
    const objetos = [...base, ...elAuto];
    if (juego?.atras) objetos.push([V.retro, elAuto[0][1]]);
    if (juego) for (const f of juego.banderines) if (!f.listo) objetos.push([V.banderin, colocar(f.p, t * 1.6 + f.p[0])]);
    const faroDe = (r) => ({ p: encima(r).map((x, i) => x + [r.dir[0] * 1.9, 1.2, r.dir[1] * 1.9][i]), d: unidad([r.dir[0], -0.13, r.dir[1]]) });

    if (enRepisa) {
      const d = avanceRepisa(u); const c = enCalleRepisa(d);
      objetos.push([V.repisa, colocar([0, by, 0], 0)], ...coche(V.auto, colocar([c.p[0], c.p[1] + by, c.p[2]], c.rumbo, 0, 0, 0.8), d / 0.8, { balanceo: temblor }));
      const pista = ([x, y, z]) => { const q = enPieza(JET, x, y, z); q[1] += by; return q; };
      PIEZAS.filter((p) => p.sim).forEach((p, i) => {
        if (u < 16.2 || (u > 17.8 && Math.abs(u - p.u) > 1.4)) return;
        carrera(i, t).forEach((c, k) => { const q = enPieza(p, c.x, c.y, -5.66); q[1] += by; objetos.push([V.paredes[k], colocar(q, p.giro, 0, c.giro, 1.5)]); });
      });
      objetos.push([V.manga, colocar(pista(MANGA), Math.sin(t * 0.7) * 0.35 + Math.sin(t * 2.3) * 0.12, 0, -0.16 + Math.sin(t * 3.1) * 0.07)], [V.radar, colocar(pista(RADAR), t * 1.4)]);
    }

    let cam;
    if (juego) cam = juego.camara;
    else if (dentro && u < 7) cam = camaraTele(rTele);
    else {
      const [A, B] = [plano(a, rAuto, t, roca), plano(b, rAuto, t, roca)]; const m = (i) => A[i].map((x, j) => mezclar(x, B[i][j], e));
      cam = { ojo: m('ojo'), mira: m('mira'), campo: mezclar(A.campo, B.campo, e), borroso: mezclar(A.borroso, B.borroso, e) };
      // Entre un plano y otro la cámara sobrevuela los tejados en vez de atravesarlos.
      const vuela = suave(1, 1.2, u) * (1 - suave(4.8, 5, u));
      if (vuela) cam.ojo[1] = mezclar(cam.ojo[1], despeje(cam.ojo, M.OBSTACULOS), vuela);
    }
    const asp = D.w / D.h;
    // El encuadre se abre en pantallas altas para que la maqueta quepa entera.
    const abierto = 1 + suave(-1.5, -0.45, -asp) * 0.35;
    const lejos = suave(60, 110, Math.hypot(...resta(cam.ojo, cam.mira)));
    cam = { ...cam, dx, dy, zoom: mezclar(1, asp < 1.5 ? Math.max(1, 1.22 / asp) : 1, lejos) * mezclar(1, abierto, 1 - lejos) };
    // En una pantalla alta la pieza manda: se abre lo justo para que quepa a lo ancho.
    const cerca = (a.pieza ? 1 - e : 0) + (b.pieza ? e : 0);
    if (cerca) { const visto = 2 * Math.hypot(...resta(cam.ojo, cam.mira)) * Math.tan((cam.campo * Math.PI) / 360) * asp; cam.zoom = mezclar(cam.zoom, Math.max(1, 12.6 / visto), cerca); }
    if (!juego && u > 5.55 && u < 7) {
      // Al entrar en el televisor el encuadre debe coincidir con la imagen que muestra.
      const dentroK = suave(5.55, 5.95, u) * (1 - suave(6.3, 7, u));
      cam.dx = mezclar(dx, 0, dentroK); cam.dy = mezclar(dy, 0, dentroK);
      const ajuste = asp > 16 / 9 ? 16 / 9 / asp : 1;
      cam.zoom = mezclar(cam.zoom, ajuste, dentroK);
      if (u < 6) {
        // La pantalla (7.12 × 4) llena el cuadro exactamente en u = 6.
        const d = cam.ojo[2] - (M.PANTALLA_Z); const justo = (2 * ajuste) / Math.max(d, 0.1);
        cam.zoom = mezclar(cam.zoom, justo / Math.tan((cam.campo * Math.PI) / 360), suave(5.75, 6, u));
      }
    }

    const radio = juego ? 46 : mezclar(34, Math.hypot(TABLERO.x, TABLERO.z) + (enRepisa ? 4 + 24 * sube : 4), lejos);
    const centro = lejos > 0.5 ? (enRepisa ? [14 * sube, 0, 10 * sube] : [0, 0, 0]) : cam.mira;
    const enPie = enRepisa ? figuras(u, t, cam.ojo) : null;
    if (sube < 1) enPie?.forEach((f) => { f.m[13] += by; });
    const sol = L.noche < 0.98 ? sombras(L, centro, radio, objetos, enPie) : null;
    if (conPantalla) escena(tele, camaraTele(rTele), luzDe(2), [...base, ...enCalle(rTele, sTele)], null, faroDe(rTele), false);
    escena(D, cam, L, objetos, sol, juego ? { p: [juego.p[0], juego.p[1] + 1.3, juego.p[2]], d: unidad([Math.sin(juego.rumbo), -0.13, Math.cos(juego.rumbo)]) } : faroDe(rAuto), conPantalla, enPie);
    acabado(L);
    return { noche: L.noche, fondo: L.fondo };
  }

  await recoger();
  return { pintar, listo, pedirPiezas, bajar() { escala = Math.max(0.5, escala * 0.8); }, get escala() { return escala; }, lienzo };
}
