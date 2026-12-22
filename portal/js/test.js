// El test de tres preguntas. Lógica pura: se prueba sin navegador.
// Productos y precios tal como los publica cada tienda.
const RH = 'https://racinghobbies.net/catalogo';
const SR = 'https://simracingec.com';

const rh = (nombre, precio, foto, cat, porque) => ({
  mundo: 'rh', marca: 'Racing Hobbies', nombre, precio, foto: `./img/test/${foto}.webp`,
  url: `${RH}?q=${encodeURIComponent(nombre.replace(/ 1\/\d+$/, ''))}`, cat, porque,
});
const sr = (nombre, precio, foto, pagina, porque) => ({
  mundo: 'sr', marca: 'Sim Racing Ecuador', nombre, precio, foto: `./img/sr/${foto}.webp`,
  url: `${SR}/${pagina}`, porque,
});

export const PRODUCTOS = {
  defender124: rh('FMS Land Rover Defender 1/24', 230, 'defender-124', 'crawlers', 'Pequeño, capaz y perfecto para empezar a trepar en casa o en el jardín.'),
  everest: rh('Redcat Everest Ascent 1/10', 580, 'everest-ascent', 'crawlers', 'Un 1/10 con presencia para salir a buscar rocas de verdad.'),
  camel: rh('Land Rover Camel Trophy Defender 1/10', 710, 'camel-defender', 'crawlers', 'El clásico del Camel Trophy, con todo el carácter de la expedición.'),
  toms: rh("Tamiya Toyota Tom's 84C", 225, 'toyota-toms', 'pista', 'Un Tamiya para armar y entender cada pieza antes de salir a la pista.'),
  lancia: rh('Tamiya Lancia Delta Integrale TT-02', 300, 'lancia-delta', 'pista', 'Leyenda de rally sobre el chasis TT-02: se arma, se ajusta y se disfruta.'),
  mt18: rh('Redcat MT-18 Monster Truck 1/18', 225, 'mt18', 'monster', 'Un monster compacto para saltar sin pedir permiso.'),
  ridgerunner: rh('Redcat RidgeRunner 1/10', 350, 'ridgerunner', 'monster', 'Tamaño 1/10 para tierra, saltos y terreno roto.'),
  tmaxx: rh('Traxxas T-Maxx Nitro 4WD', 800, 'tmaxx', 'monster', 'Motor nitro y 4WD: la bestia de la casa.'),
  vapor: rh('HobbyZone Mini Vapor', 145, 'hh-mini-vapor', 'aviones', 'Ligero y lento a propósito: el primer vuelo se aprende sin prisas.'),
  t28: rh('T-28 Trojan', 490, 't28-trojan', 'aviones', 'Un avión con presencia para dar el salto a volar afuera.'),
  tiger: rh('Tiger Moth 20cc', 850, 'tiger-moth', 'aviones', 'El biplano grande para quien ya vuela con confianza.'),
  mcx: rh('Blade MCX2', 130, 'blade-mcx2', 'helis', 'Un helicóptero diminuto para practicar dentro de casa.'),
  blade: rh('Blade 150 FX', 170, 'blade-150fx', 'helis', 'Listo para despegar y aprender a volar fino.'),
  tripode: sr('Soporte tipo trípode', 185, 'tripode', 'simulador-tripode', 'Plegable: tu volante queda firme y se guarda cuando termina la carrera.'),
  cockpit: sr('Cockpit con silla', 350, 'cockpit', 'cockpit-con-silla', 'Asiento, soporte de palanca y placa de volante inclinable en un solo puesto.'),
  g29: sr('Logitech G29', 375, 'g29', 'logitech-g29', 'Volante y pedales para PlayStation 5, PlayStation 4 y PC.'),
  r3: sr('MOZA R3 Bundle', 580, 'r3', 'moza-r3', 'Direct Drive de 3,9 Nm con volante y pedales, para PC y Xbox.'),
  r9: sr('Kit MOZA R9', 1640, 'r9', 'moza-r9-kit', 'Base R9, volante CS V2P y pedales CRP2 para PC.'),
};

const op = (valor, texto) => ({ valor, texto });
const PRIMERA = { clave: 'donde', texto: '¿Dónde quieres correr?', opciones: [op('suelo', 'En el suelo de verdad'), op('aire', 'En el aire'), op('pantalla', 'En la pantalla, al volante')] };
const PRESUPUESTO = { clave: 'presupuesto', texto: '¿Cuánto quieres invertir?', opciones: [op(250, 'Hasta $250'), op(600, 'De $250 a $600'), op(Infinity, 'Más de $600')] };
const TERCERA = {
  suelo: { clave: 'estilo', texto: '¿Qué te acelera?', opciones: [op('crawlers', 'Trepar rocas'), op('pista', 'La trazada en asfalto'), op('monster', 'Saltar en la tierra')] },
  aire: { clave: 'estilo', texto: '¿Qué quieres pilotar?', opciones: [op('aviones', 'Un avión'), op('helis', 'Un helicóptero')] },
  pantalla: { clave: 'estilo', texto: '¿Qué tienes en casa?', opciones: [op('ps', 'Una PlayStation'), op('xbox', 'Una Xbox'), op('pc', 'Una PC'), op('volante', 'Ya tengo volante: me falta el puesto')] },
};

export const preguntas = (respuestas) => [PRIMERA, PRESUPUESTO, TERCERA[respuestas.donde] || TERCERA.suelo];

/** Devuelve el producto recomendado y, si hace falta, avisa de que sube del presupuesto. */
export function recomendar({ donde, presupuesto, estilo }) {
  const tramo = presupuesto <= 250 ? 0 : presupuesto <= 600 ? 1 : 2;
  const tabla = {
    crawlers: ['defender124', 'everest', 'camel'],
    pista: ['toms', 'lancia', 'lancia'],
    monster: ['mt18', 'ridgerunner', 'tmaxx'],
    aviones: ['vapor', 't28', 'tiger'],
    helis: [tramo === 0 ? 'mcx' : 'blade', 'blade', 'blade'],
    ps: ['g29', 'g29', 'g29'],
    xbox: ['r3', 'r3', 'r3'],
    pc: ['g29', 'r3', 'r9'],
    volante: ['tripode', 'cockpit', 'cockpit'],
  };
  const clave = tabla[estilo]?.[tramo] ?? (donde === 'pantalla' ? 'g29' : 'lancia');
  const producto = PRODUCTOS[clave];
  const tope = [250, 600, Infinity][tramo];
  return { ...producto, sobrepasa: producto.precio > tope };
}

export const formatoPrecio = (n) => `$${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
