# Portal «Avenida a Escala» — diseño

**Nombre.** El sitio se llama **Avenida a Escala**. En las señales de la maqueta
se lee «Av. Eloy Alfaro», que es la calle.

Sustituye a «Dos formas de correr» (22 de diciembre). El motivo: el portal
heredaba el negro, las tarjetas y los neones de las dos tiendas y no se
distinguía de ellas.

**Idea.** Las dos tiendas comparten local en Quito: Av. Eloy Alfaro N40-413 y
Granados. En la maqueta son un solo edificio con dos fachadas. El portal es una maqueta de esa avenida. Es lo único que
ninguna de las dos webs puede contar por separado.

**Recorrido.** Una sola toma, de la mañana a la noche: la maqueta entera, la
tienda de radio control, la pista, el cerro, el vuelo, el anochecer, la tienda
de simuladores. La cámara entra en el televisor y sigue por la misma avenida.
Cierra con la maqueta de noche y la invitación a conducirla.

**Identidad.** Cielo `#9ed4e6`, tinta de placa `#14263d`, blanco, y un acento:
amarillo `#ffbf1f` de taxi y bordillo. Los colores de cada tienda aparecen solo
en sus letreros. Tipografía: Anybody estrecha (rótulos) y Overpass, que viene de
la señalización vial (lectura). Placas planas con borde de tinta; sin sombras,
degradados ni brillos.

**Piezas** (`portal/js/`)

| Archivo | Qué hace |
| --- | --- |
| `avenida.js` | Trazado, relieve y guion de cámara. Puro, con pruebas |
| `maqueta-malla.js` | Geometría de la ciudad y los vehículos. Puro |
| `maqueta.js` | Motor WebGL2 propio: sombras, noche, desenfoque de miniatura |
| `conducir.js` | Física y banderines del modo conducción. Puro, con pruebas |
| `portal.js` | Une desplazamiento, juego, lista de equipos y test |

Cada capítulo del HTML lleva `data-u`: el punto del `GUION` que se ve cuando el
capítulo está centrado. Para cambiar un plano se edita `GUION`.

**Sin 3D.** Con movimiento reducido, sin WebGL2 o sin JavaScript, cada capítulo
enseña su captura de `img/maqueta/`. Si cambia la ciudad hay que rehacerlas.
En equipos lentos el motor baja la resolución y luego deja de animar en reposo.

**Se retiró.** GSAP, ScrollTrigger, SplitText y Lenis, la secuencia de 121
fotogramas y el juego de reflejos.

**Sigue igual.** La pista ya no existe y el portal no la nombra; no es una
tercera tienda; precios y datos son los publicados por cada una.

## Trepador y conducción (ajuste)

- **Trepador.** Sube una repisa de roca (`TRAZO` en `maqueta-malla.js`). La malla y
  las ruedas leen las mismas alturas (`RODADAS`); rumbo, cabeceo, alabeo y
  suspensión salen de apoyar las cuatro ruedas, no de ángulos escritos a mano.
- **Retro.** Empuja siempre más de lo que frena la pendiente. Si el auto no avanza,
  aparece un aviso con «Volver a la avenida» (tecla R).
- **Cámara.** Se acerca y sube cuando hay un edificio detrás (`hueco`).
- **Choques.** Troncos, autos parados y la senda también cuentan.

## La repisa (productos)

El recorrido no termina en la maqueta: después de «Ahora maneja tú» sube un segundo tablero en L (`js/vitrina.js` medidas y guion, `js/vitrina-malla.js` geometría) y la cámara sigue por él con el mismo motor, luz y sombras.

- Siete piezas de Racing Hobbies al frente, cada una en su terreno (rampa, rocas, pista, obra, patio de contenedores, pista de aterrizaje, helipuerto), y siete de Sim Racing Ecuador al doblar la esquina, de noche, en sets iluminados.
- Los productos son fotos reales recortadas (`img/vitrina/`), sin restos de fondo ni partes comidas. Delante de la cámara siempre están apoyados: en el suelo, en una mesa o en un pedestal, con la sombra de contacto dentro de la propia foto (las que vuelan la llevan aparte, `pies`). Si la foto se tomó desde arriba, el suelo se inclina igual (`TALUD`, `TARIMA`): en plano, las ruedas de atrás parecen en el aire. Las cajas son volúmenes con la foto enderezada en sus caras. Un kit se separa en sus partes para que ninguna quede en el aire; el nombre va detrás en letras gigantes. Se piden al acercarse (u > 5).
- Las horas siguen: 2 noche, 3 amanecer, 4 día, 5 ocaso, 6 noche, 8 día. Los cuadros de u ≤ 8 y el juego no cambian.
- Para cambiar un producto: foto en `img/vitrina/`, entrada en `PIEZAS` y ficha en `index.html` con el mismo `data-u`; después, regenerar `img/maqueta/pieza-*.webp` (versión quieta, sin WebGL o con movimiento reducido).
- Después de `#test`, `#manejar` cierra el recorrido con el mapa entero y el botón para conducirlo.
- Ningún banderín del juego puede quedar dentro de un obstáculo, y a todos se llega rodando (hay prueba). El cielo de las preguntas acaba en `img/maqueta/horizonte.webp`, cuyo césped es el fondo del contacto.

## Buscadores

El portal no repite los temas que ya tienen página en racinghobbies.net o
simracingec.com (crawlers, baterías, volante para PS5…): competiría con ellas.
Sus guías cubren lo que une a las dos tiendas: hobbies en Quito, radio control o
simulador, precios, regalos, marcas, el juego 3D y un índice de guías que enlaza
a ambas. Precios y agotados salen del catálogo de cada tienda; al cambiarlos hay
que actualizar estas páginas, `test.js`, `sitemap.xml` y la fecha de revisión.

Título, descripción y datos estructurados de la portada nombran a las dos
tiendas. En el JSON-LD cada tienda lleva el mismo `@id` que en su propia web
(`racinghobbies.net/#store`, `simracingec.com/#organization`): así Google las
reconoce como el mismo negocio y no como otro. Todas las guías las declaran en
`about`. La marca que las reúne, «Racing Hobbies X SimRacing Ecuador», figura en
`publisher`. En `alternateName` va primero el nombre de las dos tiendas y al final el dominio.

## Logo e icono

El piloto blanco de Sim Racing Ecuador y el auto verde de Racing Hobbies aparecen juntos sobre fondo azul oscuro. Todas las páginas enlazan el mismo icono de 192 px, sus variantes para pestañas de 64, 32 y 16 px, el icono de Apple y el manifiesto.

Al renovar la marca, actualiza los PNG de la raíz de `portal/`, `favicon.ico`, los logos de `img/` y las imágenes para compartir. `npm run build:pages` calcula las rutas de los iconos y las vistas previas a partir del contenido de cada archivo. Mantén los enlaces originales en el HTML y el manifiesto sin añadir versiones a mano.

## Páginas de guía y cierre con las dos tiendas

- **Títulos de cierre** («Ahora maneja tú», «Este mapa se maneja»): aparecen solo cuando están sobre el cielo, nunca encima de los edificios. En celular horizontal llevan placa oscura.
- **Construcción de la maqueta:** `crearMaqueta` es asíncrona: compila los programas a la vez y levanta la ciudad por partes, cediendo el hilo entre una y otra.
- **Texto ampliado:** los cortes de la cabecera van en `em`. Un letrero más alto que la pantalla no se desvanece mientras se lee.
- **Nombres de la repisa:** caben enteros bajo la cabecera y, en horizontal, en el hueco que deja el letrero.
- **Teléfono acostado:** los letreros van debajo de la cabecera; los que llevan lista y el test se ensanchan para caber de alto.
- **Texto muy ampliado (17em o menos):** las fichas de las guías pasan a una columna, con la foto arriba.
- **Girar el teléfono:** el recorrido vuelve a la parada que estaba en el centro de la pantalla.
- **Tráfico:** 14 autos del barrio circulan siempre por el carril contrario; la pista se despeja en el plano del Tamiya y al conducir quedan estacionados. Delante de los productos de la repisa no pasa nadie.
- **Pausa:** un botón en la portada congela la animación continua (WCAG 2.2.2) y se recuerda; el desplazamiento sigue moviendo la cámara.
- **Vaivén de lo que vuela:** en las guías sigue al desplazamiento; nada se mueve solo más de cinco segundos fuera de la maqueta, que tiene pausa.
- **Aviso de cookies:** va en el documento justo después de la cabecera, en el orden en que se ve.
- **Rótulos en teléfono:** los dos pliegos de texto de la maqueta se dibujan a 1024 px.
- **Tráfico en el juego:** siete autos del barrio circulan por el carril contrario, frenan si el autito está delante y se puede chocar con ellos.
- **Vida en la repisa:** la avioneta cruza entre la ciudad y los productos, y en la pista del jet se mueven la manga de viento y el radar. Nada pasa delante de un producto.
- **Prueba en navegador:** `npm run test:portal` abre el sitio construido en escritorio y teléfono; corre en cada pull request.
- **Circuitos de pared:** cada simulador tiene detrás un trazado inventado y distinto, un tono más oscuro que su pared, con dos autitos que se adelantan. Siempre por detrás del producto.
- **Aviso de cookies en las guías:** va al pie de la pantalla; arriba tapaba el título. En la portada sigue arriba, porque abajo están los letreros.
- **Equipos lentos:** la maqueta decide en segundo y medio si baja la resolución, con la mediana de los cuadros.
- **Juego con letra ampliada:** tablero y mandos limitan su tamaño para no taparse; el cartel final se desplaza por dentro si no cabe.
- **Módulos:** la portada adelanta con `modulepreload` los que usa el recorrido; todos se piden con la misma versión.
- **Guías** (`regalos…`, `hobbies-quito`, `precios`, `marcas`, `guias`, `radio-control-o-simulador`, `juego-de-autos-3d`): abren con los productos parados en la avenida (`.arranque`) y siguen en franjas de ancho completo (`.tramo`: cielo, blanco, amarillo o pasto). Cada dato que se compara lleva su foto; las rejas cierran siempre en filas completas. En el teléfono, la foto va al lado del texto.
- **Un tema por página, sin repetirse:** Hobbies en Quito = qué hacer según el plan y qué cambia por la altura, la lluvia y el espacio (sin precios); Radio control o simulador = la comparación; Precios = desde y hasta de cada tipo; Regalos = según la persona y el presupuesto; Marcas = origen, en qué destaca y qué hay (sin precios); Guías = índice. Una prueba impide repetir tarjetas o preguntas entre ellas y repetir una foto dentro de la misma reja.
- **Recortes:** el producto entero, con su caja completa en perspectiva, sin restos de fondo ni marcas de agua. Si la foto de origen viene dañada, se usa otro producto. `width` y `height` son los del archivo.
- **Movimiento de las guías (solo CSS):** los carros llegan rodando y frenan (`.rueda`), el helicóptero se sostiene en el aire (`.vuela`), las fotos se estacionan en su tarjeta con el scroll y, al final, un T-28 remolca el letrero de la siguiente página (`.vuelo`). Volantes, soportes y cajas no ruedan. Sin `animation-timeline` o con movimiento reducido todo queda en su sitio, visible.
- **404:** la calle se corta y el Defender frena en el filo. En la portada, los escaparates del contacto y las guías usan el mismo movimiento que las páginas de guía.
- **Fotos ligeras:** las tarjetas ofrecen por `srcset` una copia de 420 px en `img/min/`. Si se rehace una foto, hay que rehacer su copia.
- **Letra de reserva:** `Anybody de reserva` y `Overpass de reserva` son Arial con el ancho ajustado para que el texto no salte al cargar.
- Las fotos de `img/guias/` (salvo `volcano`, transparente) son recortes sobre blanco, no transparentes: solo van en tarjetas blancas.
- **Contacto**: cada tienda es un escaparate (rótulo con su logo, toldo, productos) y habla de lo que ofrece. La dirección es la misma, así que se dice una sola vez, en pequeño, debajo de las dos. No usar el número de la calle como titular.
