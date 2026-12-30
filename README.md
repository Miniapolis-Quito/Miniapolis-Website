# Racing Hobbies y Sim Racing Ecuador — Avenida a Escala

Portal de dos tiendas que comparten local en Quito, Ecuador. Da un vistazo a las
dos y lleva a cada visitante a la web que le interesa:

- [Racing Hobbies](https://racinghobbies.net/): carros, aviones, helicópteros y
  camiones a control remoto, repuestos y taller.
- [Sim Racing Ecuador](https://simracingec.com/): volantes, pedales, cockpits y
  simuladores de carreras.

Sitio en producción: [racinghobbiesec.com](https://racinghobbiesec.com/)

![Portada de Avenida a Escala](portal/og.jpg)

## El portal

Vive en `portal/`: HTML, CSS y JavaScript sin framework, con un motor WebGL2
propio. `npm run build:pages` lo prepara en `_site/`. Cada cambio en `main` se
publica solo en Cloudflare Pages y en la rama `gh-pages`.

| Qué | Dónde |
| --- | --- |
| Diseño, identidad y criterios para buscadores | [Avenida a Escala](docs/superpowers/specs/2026-12-23-portal-avenida-a-escala-design.md) |
| Datos estructurados | Bloque JSON-LD de cada página de `portal/` |
| Mapa del sitio y resumen para asistentes | `portal/sitemap.xml` y `portal/llms.txt` |
| Direcciones antiguas que redirigen a la portada | `portal/_redirects` |
| Pruebas | `tests/portal.test.js` |

### Publicación y Search Console

1. Al cambiar una página, mantén alineados su título, su URL canónica, el JSON-LD y la entrada en `portal/js/medicion-config.js`. Actualiza `dateModified` cuando cambie contenido relevante.
2. Ejecuta `npm run seo:generate` para reconstruir `portal/sitemap.xml` con las páginas, sus imágenes y las fotos del selector de productos. Incluye el mapa en el cambio. El despliegue aplica las mismas rutas de imágenes al mapa y al HTML.
3. Ejecuta `npm test` y `npm run build:pages`. Después de publicar, `npm run seo:audit` comprueba el dominio en producción, las redirecciones, las páginas canónicas, el mapa y las instrucciones de rastreo. Con `npm run seo:audit -- output/seo.json` puedes guardar el informe en un directorio existente.

El informe comprueba lo que sirve la web. Para saber si Google ha indexado una página concreta, usa la inspección de URL de la propiedad `https://racinghobbiesec.com/` en Search Console.

---

# Sistema de entradas (no publicado)

El resto de este documento describe el sistema de entradas de la antigua pista
Miniápolis #3, que cerró. Su código (`public/`, `src/`) se conserva, pero no
forma parte de racinghobbiesec.com.

Los clientes compran packs de 5 o 10 entradas, muestran un código QR desde su
teléfono y el personal lo escanea en la puerta. Cada escaneo descuenta una
entrada y el saldo se actualiza en el teléfono del cliente al instante.

| Área | Tecnología |
| --- | --- |
| Servidor | Node.js 22, Express, SQLite con better-sqlite3, validación con Zod |
| Interfaz | HTML, CSS y JavaScript sin framework, con GSAP y Lenis en la portada |
| Entradas | Códigos QR rotativos, pases de Apple Wallet y Google Wallet, escáner sin conexión |
| Correo | Nodemailer para comprobantes y recordatorios |
| Calidad | Pruebas con node:test, pruebas de extremo a extremo y CI en GitHub Actions |

---

## Qué hace

**Para el cliente**
- Ve cuántas entradas le quedan, en tiempo real y sin recargar la página.
- Muestra un QR que se renueva solo cada 30 segundos y caduca a los dos
  minutos, así que una captura de pantalla ajena sirve de poco — y de nada en
  cuanto ese código se usa una vez.
- Puede **transferir entradas a otro piloto** registrado por correo o teléfono,
  dejando un mensaje opcional. Al destinatario le llega un pack nuevo de una,
  ambos ven sus saldos y movimientos actualizados en vivo por SSE y carteras,
  y se envía un aviso por correo electrónico.
- **Sus entradas no caducan**: lo pagado vale hasta que se usa. La única fecha
  de vencimiento del sistema es la del pack de cortesía del programa de
  fidelidad (y la de lo que se transfiera desde uno).
- Puede **comprar y recargar packs en línea** desde su app (transferencia bancaria,
  DeUna o efectivo): elige el pack del catálogo, revisa los datos bancarios oficiales,
  registra el comprobante/referencia y sigue el estado de aprobación en vivo con
  opción de cancelar antes de la emisión.
- Consulta su historial: cuándo usó cada entrada, en qué pack, transferencias
  enviadas/recibidas y con qué saldo quedó.
- Si se queda sin señal, su código de pack (`RHE-XXXX-XXXX`) sigue sirviendo:
  el personal puede ingresarlo a mano.
- Puede guardar el pack en la cartera del teléfono (Apple Wallet o Google
  Wallet) y ver ahí el saldo, que baja solo cada vez que usa una entrada.
- Si la pista tiene encendido el programa de fidelidad, ve su **tarjeta de
  sellos**: cuántas entradas le faltan para la que invita la casa. Cuando la
  completa, el pack de cortesía aparece solo en su teléfono.

**Para el personal de pista**
- Escáner con la cámara del teléfono, con lector nativo del navegador cuando
  está disponible y respaldo que funciona sin conexión a Internet.
- **Admisión grupal (1 a 4 entradas)**: selector de cantidad para admitir a
  familias o grupos con un solo escaneo de QR o ingreso manual. Incluye sonido
  y vibración dobles para confirmar el canje grupal.
- Confirmación grande y con sonido: cuántas entradas quedan, de quién es el
  pack, y aviso cuando el cliente se está quedando sin entradas.
- Consulta un pack sin descontar nada, e ingreso manual por código.
- **Sigue cobrando aunque se caiga Internet**: cada lectura (individual o grupal)
  se guarda en el teléfono y se cobra sola al volver la señal, con la hora en que
  se leyó. La página abre incluso sin red. Ver más abajo.
- No puede emitir packs, ajustar saldos ni ver la administración.
- Solo escanea quien está autorizado por su nombre: el rol de personal abre la
  pantalla, pero descontar entradas exige un permiso que el máster concede
  cuenta por cuenta y puede retirar en cualquier momento.

**Para el usuario máster**
- Vende packs, da de alta clientes y personal, y asigna roles.
- **Aprobación de compras y recargas en 1 clic**: tarjeta en el resumen con las
  solicitudes pendientes, comprobantes, enlace directo a WhatsApp para validar
  pagos y emisión contable atómica automática del pack.
- Decide quién puede escanear, de uno en uno, y se lo quita cuando quiera.
- Ajusta saldos, suspende o anula packs, y anula un consumo devolviendo la
  entrada al cliente. No puede poner fecha de vencimiento a un pack pagado:
  solo los de cortesía vencen, y ahí sí puede mover o quitar la fecha.
- Imprime pases físicos con QR fijo, para los packs donde lo habilite.
- Panel con entradas pendientes, actividad del día, ingresos y gráfico de uso.
- Aviso de **entradas pendientes de cobro**: quien entró durante un corte de red y cuya
  entrada no se pudo descontar después, para resolverlo con una nota.
- **Ficha de cliente**: todo lo que se sabe de una persona en una pantalla —
  saldo, hábitos, packs, consumos, actividad y dispositivos— con las acciones a
  mano. Ver más abajo.
- **Avisos y clientes por recuperar**: comprobante de compra y recordatorios por
  correo cuando quedan pocas entradas, se acaban, están por vencer o alguien
  deja de venir; y una lista de a quién conviene escribir, con WhatsApp listo.
  Ver más abajo.
- **La casa invita**: cada tantas entradas usadas, el cliente recibe un pack de
  cortesía sin que nadie tenga que acordarse. Ver más abajo.
- Registro de auditoría de todo lo que ocurre y exportación a CSV.
- Verificación de integridad contable con un clic.

---

## Puesta en marcha

Requisitos: **Node.js 22 o superior** (la versión con soporte a largo plazo).

```bash
npm install

cp .env.example .env
# Genera los tres secretos y pégalos en .env:
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"

npm start
```

El sistema queda en `http://localhost:3000`. La primera vez crea la cuenta
máster indicada en `MASTER_EMAIL`; si dejaste `MASTER_PASSWORD` vacío, imprime
una contraseña generada **una sola vez** en la consola.

Para probarlo con datos de ejemplo antes de usarlo de verdad:

```bash
npm run seed
```

Crea un máster, un operador y cinco clientes con packs y consumos repartidos en
las últimas dos semanas, con el programa de fidelidad encendido y algún premio
ya entregado. Todos con la contraseña `Pista-Demo-2026`, que hay que
cambiar antes de abrir al público.

### Si nadie puede entrar al panel

```bash
npm run create-master -- --email admin@racinghobbies.ec --nombre "Tu nombre"
```

Crea la cuenta si no existe o le restablece la contraseña y le devuelve el rol
máster si ya existía. Es la salida de emergencia, y solo funciona desde el
servidor. Sin indicar nada, genera una contraseña segura y la muestra una sola
vez. Para elegirla, introdúcela sin eco y pásala por la entrada estándar, sin
escribirla en la orden:

```bash
read -rs MASTER_PASSWORD; printf '\n'
printf '%s\n' "$MASTER_PASSWORD" | npm run create-master -- --email admin@racinghobbies.ec --password-stdin
unset MASTER_PASSWORD
```

Lo que se escribe en la propia orden queda en el historial del intérprete y,
mientras el proceso vive, a la vista de cualquier otra cuenta de la máquina con
un `ps`. Esta vía evita que la contraseña viaje como un argumento.
`MASTER_PASSWORD` y `--password` siguen funcionando por compatibilidad, pero
pueden exponer más el secreto; el segundo avisa al usarlo.

---

## Rutas de la interfaz

| Ruta        | Quién entra           | Para qué |
|-------------|-----------------------|----------|
| `/`         | cualquiera            | Entrar o crear cuenta |
| `/app`      | cualquier cuenta      | Saldo, QR e historial del cliente |
| `/escanear` | cuentas autorizadas   | Control de acceso en la puerta |
| `/admin`    | solo máster           | Administración completa |
| `/recordatorios` | quien tenga el enlace | Darse de baja de los recordatorios (enlace del correo) |

---

## La cámara necesita HTTPS

Los navegadores solo dan acceso a la cámara en `localhost` o sobre **HTTPS**.
En la pista, el teléfono del operador no es `localhost`, así que **hay que
servir el sistema por HTTPS o el escáner no abrirá la cámara** (el ingreso
manual por código seguirá funcionando).

La forma más simple es poner Caddy delante, que gestiona el certificado solo:

```caddyfile
entradas.racinghobbies.ec {
    reverse_proxy localhost:3000
}
```

Con nginx hay que pasarle tres cabeceras —el nombre del sitio, el protocolo y
la IP de quien llama— y desactivar el búfer en el canal de tiempo real. Sin
`Host` y `X-Forwarded-Proto`, la aplicación cree estar sirviendo en
`http://localhost:3000` y rechaza por seguridad las peticiones del propio
sitio, que es exactamente lo que parece un ataque desde otro origen:

```nginx
# Ojo: un bloque que declara sus propias cabeceras deja de heredar las de
# fuera, así que se repiten en los dos en vez de ponerlas una sola vez.
location /api/events {
    proxy_pass http://localhost:3000;
    proxy_http_version 1.1;
    proxy_set_header Connection        '';
    proxy_set_header Host              $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_buffering off;
    proxy_read_timeout 24h;
}

location / {
    proxy_pass http://localhost:3000;
    proxy_set_header Host              $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
}
```

Caddy manda esas tres por su cuenta, así que el bloque de arriba basta tal cual.

Con proxy delante hay que poner `TRUST_PROXY=true`,
`TRUSTED_PROXY_IPS=127.0.0.1,::1` (si Caddy/nginx vive en la misma máquina) y
`COOKIE_SECURE=true` en `.env`. Para un proxy remoto, usa su IP o su red CIDR
en `TRUSTED_PROXY_IPS` y bloquea el acceso directo al puerto de Node. Así solo
un proxy conocido puede aportar `X-Forwarded-For`; aceptar esa cabecera desde
cualquier conexión permitiría falsificar IPs y esquivar los límites.

### Que el servicio se levante solo

```ini
# /etc/systemd/system/entradas.service
[Unit]
Description=Entradas Miniápolis
After=network.target

[Service]
Type=simple
User=racing
WorkingDirectory=/opt/entradas
ExecStart=/usr/bin/node src/server.js
Restart=always
RestartSec=5
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now entradas
```

---

## Cómo se protege el sistema

**Contra el uso del QR ajeno.** El QR no es un código fijo: lleva la hora y un
número de un solo uso, firmados con HMAC-SHA256 usando una clave derivada del
secreto del servidor y de un secreto propio de cada pack. Un QR vale
`QR_TTL_SECONDS` (120 por defecto) y **el mismo código nunca se acepta dos
veces**, ni siquiera dentro de esa ventana. Sin ambos secretos no se puede
fabricar uno válido, y el del pack nunca sale del servidor.

Los pases impresos (QR fijo) están desactivados salvo que el máster los active
pack por pack, porque un impreso sí es copiable. Al activarlos aparece
**Imprimir pase** en el detalle del pack: sale un cartón con el QR, el código y
el nombre del cliente. Ese código no cambia entre reimpresiones (es un objeto
físico), y desactivar la opción invalida al instante todos los pases
entregados.

**Contra el doble descuento.** Tres barreras independientes:

1. **Clave de idempotencia** — si el teléfono del operador pierde la señal y
   reintenta, el servidor devuelve la misma respuesta sin volver a descontar.
2. **Número de un solo uso del QR** — el mismo código no se acepta dos veces.
3. **Tiempo de espera por pack** — dos escaneos del mismo pack en menos de
   `REDEEM_COOLDOWN_SECONDS` se rechazan con un aviso claro, que es lo que
   ocurre cuando la cámara dispara dos veces.

Además, el descuento sucede dentro de una transacción con la condición
`remaining = <valor leído>`: aunque dos puestos escaneen a la vez, solo uno
puede ganar. Hay una prueba que lanza diez consumos simultáneos contra un pack
de tres y verifica que pasan exactamente tres.

**Contra la manipulación de saldos.** `packs.remaining` es una proyección: la
verdad está en `pack_movements`, donde toda alta, consumo, anulación y ajuste
deja un asiento con su saldo resultante. El panel máster verifica que ambos
coincidan, y las pruebas comprueban que una alteración directa de la base se
detecta.

**Quién puede descontar entradas.** Tocar el saldo de un cliente exige un
permiso explícito por cuenta, no un rol. El personal y el máster entran al
sistema por su rol, pero `/api/scan` —escanear, consultar por código, consumo
manual e historial del puesto— rechaza a cualquier cuenta sin ese permiso, lo
tenga quien lo tenga: un máster sin autorizar tampoco escanea. El permiso solo
puede existir en cuentas de personal o máster; si a alguien se le baja a
cliente, lo pierde en la misma operación. Retirarlo **cierra sus sesiones en el
acto**, así que un teléfono que quedó abierto en la puerta deja de servir sin
esperar a que caduque nada, y su canal en vivo se corta con él. Cada concesión
y cada retirada queda en la bitácora con su propio nombre
(`usuario.escaneo_autorizado` y `usuario.escaneo_revocado`), de modo que
"¿quién podía escanear el sábado?" se responde mirando el registro.

**Cada quien en lo suyo.** Un cliente solo alcanza sus propios packs: su QR, sus
movimientos, su historial y sus pases de cartera se comprueban contra el dueño
del pack, y pedir los de otro devuelve un error, no datos. El personal
autorizado ve de quién es el pack que tiene delante y su saldo —lo que hace
falta en la puerta— pero no el correo del cliente ni los escaneos de sus
compañeros; el conjunto es del máster. El canal en vivo reparte por cuenta: el
cliente recibe lo suyo, y el movimiento de la pista solo llega a quien está
autorizado a escanear.

**Sesiones.** La contraseña se guarda con scrypt (N=2¹⁶, r=8, p=1). El token de
acceso vive 15 minutos y solo en memoria del navegador; la sesión persiste con
una cookie `httpOnly`, `Secure`, `SameSite=Strict` que JavaScript no puede
leer; con HTTPS lleva el prefijo `__Host-`, así que nadie en la red ni en otro
subdominio puede plantar una propia. El token de refresco **rota en cada uso** y, si
alguna vez se presenta uno ya rotado, se asume robo y se revoca la sesión
completa. Suspender una cuenta, cambiarle el rol o cambiar la contraseña corta
el acceso al instante, sin esperar a que caduque nada. Suspenderla inutiliza
además sus entradas —también el pase impreso y el ingreso manual por código,
que no dependen de que esa persona inicie sesión— sin tocar su saldo.

Suspender una cuenta o cerrarle las sesiones **cierra también su canal en vivo
en el acto**: la pantalla de esa persona vuelve a la página de acceso sola, sin
esperar a que falle su siguiente petición.

**Verificación en dos pasos.** Cualquier cuenta puede añadir un segundo
candado, y la pista puede **exigírselo** al personal desde el panel. Es TOTP
(RFC 6238), así que sirve cualquier aplicación de autenticación. Lo que
protege y cómo:

- **El secreto se guarda cifrado** (AES-256-GCM con clave derivada del
  entorno), no en claro: una copia de seguridad de la base que acabe donde no
  debe no entrega los segundos factores de nadie. Si la clave cambia y el
  secreto ya no se puede descifrar, **se niega el acceso** y la administración
  tiene que retirarlo; nunca se degrada a «entra solo con la contraseña».
- **Acertar la contraseña ya no abre sesión.** Abre un desafío que vive cinco
  minutos, aguanta cinco códigos y se gasta al usarse. Mientras tanto no se
  entrega ni token ni cookie, así que quedarse a medias no deja nada
  aprovechable en el navegador.
- **Un código vale una sola vez.** Se guarda el último tramo de 30 segundos
  aceptado, de modo que quien lo lea por encima del hombro llega tarde.
- **Diez códigos de respaldo**, guardados por su HMAC y gastados uno a uno, son
  la salida cuando se pierde el teléfono. Quitarla exige contraseña *y* código:
  con una sesión robada no se puede desarmar.
- **Activarla cierra las demás sesiones**, que estaban abiertas solo con la
  contraseña, y deja viva la que acaba de activarla.
- **Exigirla solo puede hacerlo quien ya la tiene puesta**: si no, el propio
  máster se cerraría la administración con un clic. Mientras esté exigida, una
  cuenta de personal sin ella entra a su cuenta para configurarla, pero no
  escanea, no abre el panel, no recibe el canal en vivo de la pista y no mira
  los packs ni los pases de otra persona.
- **Rescate auditado.** El máster puede retirarla de una cuenta que perdió el
  teléfono y los códigos: queda en la bitácora con su autor y la persona recibe
  un correo, porque retirar el segundo factor de una cuenta ajena es justo lo
  que intentaría alguien que se hiciera con el panel.

**Lo demás.** Límites de intentos persistidos en base (sobreviven a un
reinicio), bloqueo temporal de cuenta tras 8 fallos —contado por la base, así
que ni una ráfaga de intentos simultáneos lo esquiva, y aplicado también a los
correos sin cuenta para no delatar cuáles están registrados—, política de seguridad de
contenido sin `unsafe-inline` ni `unsafe-eval`, consultas siempre
parametrizadas, validación de entrada con esquemas y mensajes en español,
cabeceras de seguridad, protección contra fórmulas en los CSV exportados, y
bitácora de auditoría de cada acción con su autor, hora y dirección IP.
Las respuestas de la API no se guardan en la caché del navegador, la base de
datos se crea legible solo por el usuario del servicio, la contraseña de la
clave de Apple Wallet nunca viaja en la línea de órdenes, y el servicio web que
consultan los teléfonos valida cada identificador y tiene su propio límite.

**Carga y configuración.** Las verificaciones de contraseña (cada una ocupa
unos 64 MB) tienen un tope de cuántas corren y cuántas esperan: una avalancha
de intentos desde muchas direcciones recibe «servidor ocupado» en vez de dejar
al servidor sin memoria, y ese rechazo nunca cuenta como intento fallido. En
producción la aplicación no arranca con los secretos o la contraseña de los
archivos de ejemplo, ni con un mismo secreto para dos usos.

**El repositorio.** `main` no admite empujones forzados ni borrado, Dependabot
avisa y corrige dependencias vulnerables, las acciones de GitHub van fijadas a
un commit y cada empujón comprueba que no se haya versionado ningún secreto.
El detalle está en `SECURITY.md`.

---

## Recuperar la contraseña

Con correo configurado, la página de acceso ofrece **¿Olvidaste tu
contraseña?**. La persona escribe su correo, recibe un enlace y elige una
contraseña nueva sin pasar por recepción. Sin correo, el botón no aparece y
el camino sigue siendo el de siempre: administración la restablece.

Cómo se protege (el detalle está en
`docs/superpowers/specs/2026-09-14-recuperacion-de-contrasena-design.md`):

- **No delata cuentas.** Pedir el enlace responde siempre lo mismo y antes de
  buscar la cuenta. Las cuentas inexistentes o suspendidas no reciben nada.
- **No sirve para bombardear a nadie.** Un correo por minuto y tres por hora
  por dirección, en silencio, además del límite por conexión.
- **El enlace es una llave de un solo uso.** 256 bits aleatorios; en la base
  solo queda su HMAC. Vale `PASSWORD_RESET_TTL_SECONDS` (30 minutos) y una sola
  vez, y pedir otro invalida el anterior. Cambiar la contraseña, el correo o el
  estado de la cuenta invalida los pendientes.
- **El token no se filtra.** Va en el fragmento de la dirección
  (`/restablecer#token=…`), que el navegador no manda al servidor ni al
  `Referer`, y la página lo borra de la barra al leerlo. El dominio del enlace
  sale de `PUBLIC_URL`, nunca de la petición.
- **Canjearlo cierra todo.** Se cierran las sesiones en todos los
  dispositivos, se levanta el bloqueo por intentos y **no** se abre sesión
  sola: se vuelve a entrar con la contraseña nueva.
- **Siempre hay aviso.** Cada cambio de contraseña —propio, por enlace o por
  administración— manda un correo a la persona. Nunca lleva la contraseña.

Cambiar la contraseña con sesión abierta exige la actual; cinco fallos en una
hora cierran esa sesión, para que quien robe una sesión abierta no pueda
quedarse probando. Los clientes lo hacen en **Mi cuenta** y el personal y el
máster desde el botón **Contraseña** de la cabecera.

---

## Verificación en dos pasos

Un candado más para entrar: además de la contraseña, un código de seis dígitos
que cambia cada 30 segundos en el teléfono. Sirve cualquier aplicación de
autenticación (Google Authenticator, Aegis, 1Password, Microsoft
Authenticator…): el sistema usa el estándar TOTP y no depende de ninguna marca.

**Activarla.** Los clientes, en **Mi cuenta**; el personal y el máster, con el
botón **Seguridad** de la cabecera. Se escanea el código QR con la aplicación
—o se teclea la clave a mano si la cámara no colabora—, se confirma con el
primer código y aparecen **diez códigos de respaldo**. Ese es el momento de
guardarlos: se pueden copiar o descargar, y no vuelven a mostrarse. Activarla
cierra las sesiones abiertas en otros dispositivos.

**Entrar.** Después de la contraseña, la página pide el código. Si el teléfono
no está a mano, en ese mismo campo sirve uno de los códigos de respaldo, que se
gasta al usarlo. Cinco códigos incorrectos anulan ese intento de acceso: hay
que volver a empezar por la contraseña.

**Exigírsela al equipo.** En **Administración → Seguridad** el máster ve quién
la tiene puesta, cuántos códigos de respaldo le quedan a cada quien y puede
encender la obligación para el personal. Solo puede encenderla si él mismo la
tiene activa —si no, se cerraría el panel a sí mismo— y, mientras esté
encendida, una cuenta de personal sin segundo factor entra a su cuenta para
configurarla pero no escanea ni abre la administración. A los clientes no les
afecta.

**Si alguien pierde el teléfono.** Con los códigos de respaldo entra igual y
puede generar una tanda nueva desde **Seguridad**. Si también los perdió, el
máster se la quita desde **Administración → Seguridad**: esa cuenta vuelve a
entrar solo con la contraseña, se cierran sus sesiones, recibe un correo y
queda constancia en la bitácora.

El porqué de cada decisión está en
`docs/superpowers/specs/2026-09-18-verificacion-en-dos-pasos-design.md`.

**Antes de rotar secretos.** Si `TWOFA_SECRET` está vacío, la clave que cifra
los segundos factores se deriva de `ACCESS_TOKEN_SECRET`: cambiar ese deja
ilegibles los segundos factores de todo el mundo y cada persona tendría que
volver a configurarlo (nadie queda dentro por error: el sistema lo detecta y
niega el acceso). En una instalación que use dos pasos en serio, conviene fijar
`TWOFA_SECRET` aparte desde el principio.

### Configurar el correo

```ini
PUBLIC_URL=https://entradas.racinghobbies.ec
SMTP_HOST=smtp.tu-proveedor.com
SMTP_PORT=587
SMTP_USER=entradas@racinghobbies.ec
SMTP_PASSWORD_FILE=/etc/entradas/smtp-password
MAIL_FROM=Miniápolis <entradas@racinghobbies.ec>
```

El envío exige TLS con certificado válido (STARTTLS en el 587, TLS directo en
el 465). En producción `PUBLIC_URL` debe ser HTTPS o la recuperación no se
ofrece. Para desarrollar sin servidor de correo, `MAIL_TRANSPORT=consola`
escribe los mensajes en la terminal; en producción está prohibido, porque el
enlace da acceso a la cuenta.

El mismo correo sirve para los avisos a clientes (ver más abajo), que además se
encienden desde el panel.

---

## Operación diaria

**Vender un pack.** Administración → Packs → *Vender un pack*. Se busca al cliente
(o se le crea antes en *Clientes y personal*), se elige el tamaño, se ajusta el
precio si hubo descuento y se registra la forma de pago. El cliente ve el pack
aparecer en su teléfono en el momento, sin recargar.

Los packs a la venta salen de `.env`: de fábrica son el de 5 y el de 10, y con
`PACK_CATALOG=5:2500,10:4500,20:8000` se venden los que haga falta, sin tocar
el código. Un tamaño fuera del catálogo se puede emitir igual, escribiendo su
precio a mano.

**Autorizar a un operador.** Administración → Clientes y personal. Al crear la
cuenta se marca *Puede escanear entradas en la puerta*; si ya existe, la fila
tiene el botón *Dar escáner* / *Quitar escáner*. Una cuenta de personal recién
creada **no** puede escanear hasta que se le active: es a propósito, para que
prestar un usuario no sea prestar el saldo de los clientes. Las cuentas que ya
existían antes de esta versión conservan el permiso, para que actualizar no
deje la puerta sin operadores.

Al quitarlo, esa persona sale del sistema en el acto y su pantalla vuelve a la
página de acceso. Al final del turno, o si un teléfono se pierde, quitar el
permiso es más rápido que cambiar contraseñas.

**Cobrar la entrada.** El operador abre `/escanear`, escribe el nombre de su
puesto una vez (queda guardado en ese teléfono) y enciende la cámara. Cada
escaneo válido muestra en grande cuántas entradas quedan y avisa cuando el
cliente baja de tres. Si su cuenta no está autorizada, la pantalla se lo dice
en lugar de encender la cámara.

**Corregir un error.** Administración → Consumos → *Anular*. Pide el motivo,
devuelve la entrada al cliente y queda registrado quién lo hizo y por qué.

**Cierre de caja.** Administración → Resumen → *Exportar packs / consumos /
clientes*. Los CSV abren directamente en Excel con los acentos correctos.

**Buscar a alguien.** La búsqueda de clientes y de packs ignora tildes y
mayúsculas: "maria" encuentra a *María Chasís*, y "munoz" a *Andrés Muñoz*.
También busca por correo, por teléfono y por código de pack.

---

## La ficha del cliente

En **Clientes y personal**, *Abrir ficha* lleva a la pantalla donde vive todo lo
de esa persona. Tiene dirección propia (`/admin#cliente/<id>`), así que el
enlace se comparte, se recarga y funciona con el botón de atrás.

Arriba: quién es, cómo contactarlo, desde cuándo es cliente, su saldo, lo que ha
usado, lo que ha comprado, lo que ha gastado y cada cuánto vuelve. Debajo, seis
pestañas:

| Pestaña | Qué hay |
|---|---|
| **Resumen** | Packs con entradas, visitas por semana, qué días suele venir y lo último que pasó |
| **Packs** | Cada pack con su historial de movimientos, y las acciones: ajustar, suspender, anular, QR impreso, imprimir pase |
| **Consumos** | Cuándo entró, con qué pack, por qué vía, quién se lo registró y en qué puesto — con la opción de anular |
| **Actividad** | Un solo hilo cronológico con movimientos de entradas y eventos de la cuenta, más el registro técnico sin interpretar |
| **Acceso** | Estado de la cuenta, dispositivos con sesión abierta, restablecer contraseña, desbloquear, cerrar sesiones |
| **Datos** | Editar nombre, correo, teléfono, rol y estado, con la ficha técnica completa |

La línea de tiempo distingue lo que hizo el cliente de lo que hizo el personal,
y cada movimiento muestra el saldo con el que quedó el pack. Un ajuste sin
motivo no se puede guardar: la ficha es también el expediente que se consulta
cuando alguien reclama. Los correos que recibió y los contactos por WhatsApp o
teléfono también aparecen ahí.

---

## Avisos y clientes por recuperar

Vender una entrada es la mitad del trabajo; la otra es que el cliente vuelva.
**Administración → Avisos** junta las dos herramientas para eso.

**Avisos automáticos por correo.** Vienen apagados: una instalación que se
actualiza no empieza a escribir a sus clientes por sorpresa. Se encienden en
*Configurar*, donde se elige qué se envía y se puede mandar una prueba al propio
correo antes de nada.

| Aviso | Cuándo sale |
|---|---|
| Comprobante de compra | Al vender un pack: código, entradas, importe y forma de pago |
| Quedan pocas entradas | Tras usar una, cuando le quedan 2 o menos (ajustable), con los packs a la venta |
| Sin entradas | Cuando usa la última |
| Entradas por vencer | 7 días antes (ajustable) de que venza un pack de cortesía con saldo |
| Hace tiempo que no viene | Con entradas y 30 días (ajustable) sin venir |

Lo que hace que se puedan dejar encendidos sin vigilarlos:

- **Nunca un aviso equivocado.** Cada uno se vuelve a comprobar justo antes de
  salir: si el cliente compró otro pack, le devolvieron una entrada o el pack se
  anuló, se descarta y el historial dice por qué.
- **Nunca dos veces lo mismo.** Cada aviso lleva una clave única en la base; ni
  un reinicio ni dos ciclos a la vez lo duplican.
- **Nunca de madrugada.** Los recordatorios esperan al horario de envío (de 9 a
  20 por defecto, en la hora de la pista). El comprobante sale en el acto.
- **Sin agobiar.** Como mucho un recordatorio cada 48 horas por persona, y si ya
  se le recordó algo desde su última visita no se le escribe por inactividad.
- **Encenderlos no escribe por el pasado.** Lo vendido y usado antes no genera
  comprobantes ni avisos de saldo; los packs que ya están por vencer y los
  clientes que ya no vienen sí reciben su recordatorio.
- **Si el correo falla**, se reintenta a los 5 minutos, a los 30 y a las 2 horas;
  después queda como fallido, a la vista, con un botón para reintentar.
- **Darse de baja es fácil.** Cada recordatorio lleva un enlace a
  `/recordatorios` y la cabecera de baja de un clic (RFC 8058) que Gmail y
  Outlook muestran junto al remitente. La página no da de baja al abrirse —los
  filtros de correo abren los enlaces— sino al pulsar, y se puede deshacer. El
  cliente también lo cambia en **Mi cuenta** y el máster en la ficha. El
  comprobante de compra no es publicidad y llega igual.

**Clientes por recuperar.** Una lista de trabajo en cuatro grupos —por vencer,
sin entradas, no vienen y quedan pocas—, cada cliente en el más urgente, con las
entradas pagadas que hay en juego. Cada fila tiene **WhatsApp**, que abre la
conversación con un mensaje ya escrito según el caso, y **Llamar**. Pulsarlos
deja registrado quién contactó a quién: la persona baja al final de la lista
durante una semana, para que nadie del mostrador le escriba lo mismo dos veces.
La lista funciona **aunque no haya correo configurado**.

El número de WhatsApp se arma con el prefijo del país que se elige en los
ajustes (593 de fábrica): `0991112233` pasa a `593991112233`.

El diseño completo está en
`docs/superpowers/specs/2026-09-14-avisos-y-clientes-por-recuperar-design.md`.

---

## El programa de fidelidad: «la casa invita»

Una tarjeta de sellos sin cartón: cada tantas entradas usadas, la siguiente la
pone la pista. Se enciende en **Administración → Fidelidad** y a partir de ahí
funciona solo — nadie del mostrador tiene que acordarse de nada.

```
Cada 10 entradas usadas  →  1 entrada de cortesía, con 60 días para usarla
```

Los tres números se cambian desde el panel (de 2 a 100 entradas por premio, de
1 a 20 de regalo, y de 0 a 365 días de vigencia; 0 = no vence). El premio tiene
que ser menor que las entradas que hay que usar para ganarlo.

**Viene apagado.** Una instalación que se actualiza no empieza a regalar
entradas por sorpresa, y encenderlo **no premia por el pasado**: el contador
arranca en el momento en que se enciende, para todo el mundo. Apagarlo conserva
los premios ya dados, pero detiene los contadores; si se vuelve a encender,
empiezan de cero (el panel lo avisa antes).

Lo que hace que se pueda dejar encendido sin vigilarlo:

- **El premio nunca se da dos veces.** El progreso no se guarda: son las
  entradas usadas menos las ya acreditadas en premios anteriores. Cada premio
  lleva un número único por cliente, así que ni dos escáneres a la vez ni un
  reinicio pueden duplicarlo.
- **Un premio ganado no se pierde.** Otorgarlo son dos pasos —reservar y
  emitir—: si el servidor se cae en medio, o la cuenta estaba suspendida, la
  reserva queda pendiente y el mantenimiento la completa. El panel las muestra.
- **La casa no se invita a sí misma.** Las entradas de cortesía no cuentan para
  ganar la siguiente.
- **Anular un consumo resta.** Devolver una entrada devuelve el avance; el
  premio ya entregado no se retira, pero el siguiente espera a que se recupere.
- **No se cuela en la contabilidad.** El pack regalado vale cero, deja su
  asiento en el libro mayor y no habilita el QR impreso. La verificación de
  integridad sigue cuadrando.

**Lo que se ve.** El cliente, su tarjeta de sellos llenándose en vivo y el pack
de cortesía marcado como regalo. El operador de la puerta, un aviso en su
pantalla al ganarse el premio, para poder decírselo a la persona que tiene
delante. El máster, lo regalado en entradas y en dinero, los últimos premios y
**a quién le falta poco** para poder decírselo en recepción; y en la ficha de
cada cliente, su tarjeta y sus premios.

**Por correo.** Si los avisos están encendidos, el premio se anuncia con su
propio correo («Premio de fidelidad» en la configuración de Avisos). Sale en el
acto, no espera al horario de envío y llega aunque la persona se haya dado de
baja de los recordatorios: es un hecho de su saldo, no publicidad. Con los
avisos apagados, el premio se entrega igual; solo no se anuncia.

El diseño completo está en
`docs/superpowers/specs/2026-09-17-programa-de-fidelidad-design.md`.

---

## El escáner sin conexión

Si se cae Internet en la pista, el puesto no se detiene. El operador sigue
leyendo QR y tecleando códigos: cada lectura se guarda en el teléfono y el
  recuadro lo dice con un borde discontinuo y dos pitidos cortos —**Guardada sin
  señal: puede pasar**—. En cuanto vuelve la señal, el teléfono las envía solo,
en orden, y avisa de cuántas se cobraron.

Si alguien recarga la página o el teléfono se reinicia durante el corte, el
escáner abre igual (lo guarda un service worker) con el nombre de quien estaba
trabajando. Para eso basta con haber abierto el escáner con señal al empezar el
turno y no haber tocado **Salir**.

**Con las mismas reglas que en línea.** El servidor juzga cada lectura a la
hora en que se hizo, no a la hora en que llega:

- Un QR que valía cuando se leyó, vale; uno que ya había caducado, no. Una
  captura de pantalla vieja no se cuela por llegar tarde.
- El mismo QR leído por un puesto con señal y otro sin ella se cobra una sola
  vez: los nonces se conservan mientras pueda llegar una lectura guardada.
- Dos lecturas del mismo pack con segundos de diferencia siguen siendo un doble
  disparo, lleguen juntas o en otro orden.
- A quien entró antes del vencimiento de su pack no se le pierde la entrada
  porque la señal volvió al día siguiente.
- La hora del teléfono no importa: el servidor solo usa la diferencia entre
  cuándo se leyó y cuándo se envió, que es correcta aunque el reloj no lo sea.
- Si el cobro llegó al servidor justo antes del corte, la lectura se guarda con
  la misma clave de idempotencia y al enviarla recibe la respuesta original.

El consumo queda con la hora de lectura —es cuándo entró la persona, y así
cuenta en las cifras del día— y con la hora en que llegó, que se muestra en
administración como *Leída sin conexión*.

**Lo que no se pudo cobrar no se pierde.** Si al llegar la lectura el pack ya no
tenía saldo, estaba anulado o la cuenta suspendida, el teléfono la marca *por
revisar* con el motivo, y en **Resumen** aparece la tarjeta **Entradas sin
cobrar** con la persona, el pack, el puesto y quién la leyó. Se cierra con
*Marcar resuelta* y una nota («pagó en efectivo»), que queda en su ficha junto
con lo ocurrido.

**Qué no hace, a propósito.** El teléfono no valida la firma del QR (el secreto
no sale del servidor) ni descarga saldos o datos de clientes: un teléfono
perdido no se lleva nada. Sin red solo comprueba lo que puede comprobar solo —el
formato, que el QR no haya caducado y que no sea una lectura repetida—.

```ini
# Horas que puede esperar una lectura guardada. 0 apaga el modo: sin red, el
# escáner vuelve a pedir que se reintente a mano.
OFFLINE_SCAN_MAX_HOURS=24
```

El diseño completo está en
`docs/superpowers/specs/2026-09-14-escaner-sin-conexion-design.md`.

---

## Pases en la cartera del teléfono

El cliente puede guardar su pack en **Apple Wallet** o **Google Wallet**. El
pase muestra cuántas entradas le quedan y **el número baja solo**: cuando el
personal descuenta una, el sistema avisa al teléfono y este recoge el saldo
nuevo, sin abrir la app.

Es opcional y viene apagado. Cada plataforma se enciende por su cuenta, y solo
cuando están todas sus credenciales: sin ellas, la app no ofrece el botón y el
resto del sistema funciona igual. Lo que hay que conseguir está explicado paso
a paso en `.env.example`; en resumen, Apple pide una cuenta de desarrollador de
pago (un certificado de Pass Type ID y una clave de avisos) y Google una cuenta
de servicio con la API de Wallet activada, que es gratuita.

**Sobre el código del pase.** Un pase de cartera vive en el teléfono y no puede
renovar su QR cada treinta segundos, así que solo lleva código cuando el pack
tiene habilitado el **QR impreso** —la misma regla que el pase de cartón: lo
que no rota se puede copiar, y por eso lo habilita el máster pack por pack—.
Sin esa opción el pase sigue haciendo lo que la mayoría quiere: enseñar el
saldo al día. Para entrar, el cliente muestra el QR de la app.

**Qué teléfonos cubre.** Entre las dos carteras entran prácticamente todos los
teléfonos que se usan en Ecuador: Apple Wallet en los iPhone, y Google Wallet
en Android, que es la cartera de Samsung, Xiaomi, Motorola, Honor, Tecno,
Infinix y del resto de marcas con servicios de Google. Samsung Wallet y Huawei
Wallet no se integran, y no por descuido: las dos exigen darse de alta como
socio comercial con cada fabricante, Samsung Wallet no está disponible en
Ecuador y los Huawei sin servicios de Google son hoy una minoría. En esos
teléfonos el cliente sigue teniendo su saldo y su QR en la app de siempre.

**Cómo llega el pase al cliente.** Por dos caminos:

- **Él mismo**, desde su cuenta: cada pack tiene su botón «Añadir a la cartera»
  y hay una sección propia bajo el pase. La app reconoce el teléfono y pone
  delante la cartera que le toca, pero nunca esconde la otra: adivinar un
  teléfono por su navegador no es exacto, y quedarse sin botón sería peor que
  ver uno de más.
- **En el mostrador**, desde la ficha del cliente: el botón «Pase de cartera»
  dice si ya lo tiene guardado y en cuántos teléfonos, y enseña un **QR en
  pantalla** que el cliente escanea con su cámara para guardarlo ahí mismo, sin
  iniciar sesión delante de la cola. Ese permiso dura diez minutos, vale solo
  para ese pack y viaja en el fragmento de la dirección, que no llega al
  servidor ni queda en sus registros.

Detrás de la actualización automática hay dos caminos distintos, uno por
plataforma: a Apple se le manda un aviso silencioso y es el teléfono quien
vuelve a pedir el pase (`/api/wallet/apple/v1/...`, el servicio web que define
Apple); a Google se le envía el saldo directamente a su API. En los dos casos
el disparador es el mismo canal en vivo que ya mueve la pantalla del cliente,
así que el camino del cobro no se toca.

**Un aviso que falla no se pierde.** Avisar depende de Apple, de Google y de la
red, y las tres cosas fallan. Por eso el cambio se anota primero en la base y
solo se da por comunicado cuando sale de verdad; lo que quede pendiente lo
reintenta un barrido con esperas cada vez más largas, y sigue anotado aunque el
servidor se reinicie por medio. El mostrador ve ese estado en la ficha, así que
«mi pase no se actualiza» se responde mirando, no adivinando.

El pase también se apaga solo: lleva dentro la fecha de vencimiento del pack
—así caduca en el teléfono aunque esté sin conexión— y un pack anulado llega
tachado. Vencer por calendario, que antes pasaba en silencio, ahora avisa igual
que un consumo.

---

## Copias de seguridad

Todo vive en un único archivo SQLite (`data/tickets.db`). La forma correcta de
copiarlo **con el sistema en marcha** es dejar que SQLite lo haga:

```bash
sqlite3 data/tickets.db ".backup '/respaldos/tickets-$(date +%F).db'"
```

Copiar el archivo con `cp` mientras el servidor escribe puede dar una copia
inservible. Una tarea diaria basta:

```cron
0 3 * * * sqlite3 /opt/entradas/data/tickets.db ".backup '/respaldos/tickets-$(date +\%F).db'"
```

---

## Desarrollo

```bash
npm run dev     # servidor con recarga automática
npm test        # suite completa
npm run seed    # datos de demostración
npm run test:ui # la interfaz en un navegador real (necesita Playwright)
npm run test:camara # el escáner leyendo un QR con la cámara
npm run test:e2e:sin-conexion # el escáner durante un corte de red
npm run test:e2e:fidelidad # el programa «la casa invita», de punta a punta
npm run test:e2e:avisos # avisos, clientes por recuperar y enlace de baja
```

Las pruebas corren sobre una base en memoria y cubren todas las rutas de la API:
autenticación y rotación de sesiones, desbloqueo y restablecimiento de
contraseñas, emisión y ajuste de packs, las tres barreras contra el doble
descuento, concurrencia por HTTP, el canal de tiempo real (abriendo el flujo,
leyendo lo que llega y reanudándolo tras una caída), la búsqueda sin tildes, el
camino de actualización del esquema, el expediente del cliente, la cola de
avisos (duplicados, horario, reintentos, revalidación y baja), el programa de
fidelidad (idempotencia del premio bajo escaneos simultáneos, anulaciones,
cuentas suspendidas y reservas a medias), el control de
acceso —por rol y por el permiso de escaneo, incluido lo que ve cada quien y lo
que no— y las cabeceras de seguridad. `npm ci && npm test` se ejecuta
también en cada empujón desde `.github/workflows/`.

Como la interfaz no pasa por ningún compilador, hay además comprobaciones
estáticas que hacen ese trabajo: que toda importación exista, que no se use una
función sin importarla, que cada `#identificador` que busca el JavaScript esté
en el HTML, y que no haya clases de CSS sin definir.

`tests/e2e/` contiene además pruebas en navegador real, que no entran en
`npm test` porque necesitan Playwright: `interfaz.mjs` levanta la aplicación en
el propio proceso y comprueba que la interfaz hace lo que dice (descargas,
formateo del código al teclearlo, actividad en vivo, un corte de red a mitad de
un cobro y el pase impreso); `camara.mjs` le da a Chromium un vídeo con un QR y
comprueba que el escáner lo lee y descuenta la entrada, con el lector nativo y
con el respaldo jsQR; `sin-conexion.mjs` corta la red en mitad del turno,
recarga la página sin señal y comprueba que todo se cobra al volver;
`avisos.mjs` recorre los clientes por recuperar, el encendido de los avisos y la
página de baja; `fidelidad.mjs` enciende el programa desde el panel y sigue una
tarjeta de sellos hasta el premio, viéndolo llegar a la vez al teléfono del
cliente y a la pantalla de la puerta; y `flujo-completo.mjs` recorre el sistema
ya instalado contra un servidor de verdad. El README de esa carpeta explica cómo ejecutarlas.

### Estructura

```
src/
  config.js            Configuración validada desde el entorno
  app.js               Ensamblado de Express
  server.js            Arranque, mantenimiento y apagado ordenado
  bootstrap.js         Creación de la cuenta máster inicial
  db/                  Conexión SQLite y migraciones incrementales
  lib/                 QR, contraseñas, tokens, límites, eventos en vivo,
                       texto, días del calendario, pases de cartera, códigos
                       TOTP y cifrado de lo que se guarda en base
  middleware/          Seguridad, autenticación, manejo de errores
  routes/              auth · packs · scan · admin · events · wallet · notifications
  services/            Reglas de negocio (packs, consumos, usuarios, sesiones,
                       expediente del cliente, auditoría, cifras del panel,
                       pases de cartera, lecturas sin conexión, avisos a
                       clientes, programa de fidelidad y verificación en dos
                       pasos)
assets/                Iconos del pase de cartera
public/                Interfaz web sin compilación ni dependencias externas
tests/                 Pruebas automatizadas
scripts/               Utilidades de terminal
```

La interfaz no usa ningún framework ni descarga nada de Internet: se sirve tal
cual y funciona con la política de seguridad cerrada. Las librerías de terceros
del navegador viven en `public/vendor/` (ver su README): `jsQR`, como respaldo
para leer códigos cuando el navegador no ofrece lector propio, y GSAP con Lenis,
que mueven las escenas de la portada ligadas al desplazamiento. Ninguna es
imprescindible: sin ellas, o con movimiento reducido, la portada se ve
completa y quieta.

### Sobre las migraciones

`src/db/migrations.js` contiene una lista ordenada que se aplica una sola vez
cada una. Para cambiar el esquema se **agrega** una entrada al final; nunca se
edita ni se reordena una ya publicada, porque las bases existentes ya la
aplicaron.

### Estándares de diseño, código y agentes de IA

Para asegurar que todo cambio mantenga la uniformidad y respete la estética exacta del proyecto («Pit Lane Editorial / Puesto de Telemetría»), consulta la documentación de estándares:

- **[AGENTS.md](./AGENTS.md)**: Reglas de oro, restricciones de CSP y checklist obligatorio para agentes de IA (Claude, Gemini, Cursor, Copilot, Antigravity, etc.).
- **[CONTRIBUTING.md](./CONTRIBUTING.md)**: Pautas de contribución, pruebas y formato de commits.
- **[docs/ESTANDARES.md](./docs/ESTANDARES.md)**: Manual exhaustivo de diseño, tokens CSS, componentes, arquitectura backend, accesibilidad y calidad.

