# Portal «Dos formas de correr» — diseño

> La parte visual quedó sustituida por
> [La avenida a escala](2026-12-23-portal-avenida-a-escala-design.md).

**Intención.** La pista Miniápolis ya no existe. El dominio racinghobbiesec.com
pasa a ser la portada que presenta las dos empresas y envía a cada visitante a
la web oficial que le interese: Racing Hobbies (racinghobbies.net) y Sim Racing
Ecuador (simracingec.com).

**Objetivos.** Las dos salidas visibles en la primera pantalla; historia por
capítulos con el lenguaje visual que ya gustaba (negro, semáforo, telemetría,
marquesinas, bandera); solo datos publicados por las propias tiendas; funciona
en móvil, con teclado, con movimiento reducido y sin JavaScript.

**No es.** Una tercera tienda: no hay carrito, cuentas ni formularios.

**Enfoques considerados.**
1. Reescribir la portada sobre `public/`: obliga a mezclar con el sistema de entradas.
2. Carpeta `portal/` autónoma que publica `scripts/preparar-pages.js`; el
   sistema de entradas queda intacto en el repositorio. **Elegido** (sin
   pérdidas y reversible).
3. Borrar el sistema antiguo: irreversible a la vista y no hace falta.

**Decisiones de quien implementa.** Estructura de capítulos, juego de reflejos,
test de tres preguntas, colores de cada marca tomados de sus webs.
