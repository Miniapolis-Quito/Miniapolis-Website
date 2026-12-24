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

## Buscadores

El portal no repite los temas que ya tienen página en racinghobbies.net o
simracingec.com (crawlers, baterías, volante para PS5…): competiría con ellas.
Sus guías cubren lo que une a las dos tiendas: hobbies en Quito, radio control o
simulador, precios, regalos, marcas, el juego 3D y un índice de guías que enlaza
a ambas. Precios y agotados salen del catálogo de cada tienda; al cambiarlos hay
que actualizar estas páginas, `test.js`, `sitemap.xml` y la fecha de revisión.
