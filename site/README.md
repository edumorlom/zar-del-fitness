# Zar del Fitness — sitio y portal

Rediseño de [zardelfitness.com.ar](https://zardelfitness.com.ar/) con Next.js 16 (App Router), GSAP + ScrollTrigger y Lenis.
Mantiene la paleta original: negro `#000 / #131313 / #1B1B1B`, dorado `#988858 / #A7892F / #D6A61D`, plata `#DCDCDC`.

En el mismo proyecto y el mismo build está el portal de los clientes,
en `/portal/` (ver [Portal](#portal)): un solo servidor de Next.js en Railway sirve los dos.

```bash
npm install
npm run dev      # el sitio en http://localhost:3000 y el portal en http://localhost:3000/portal (con .env.local: ver Portal)
npm run build    # el build de producción (servidor en .next/standalone/)
npm start        # ese build, en http://localhost:3000
npm run lint
npm test         # pruebas del portal
npm run check    # lint, pruebas y build, como en el despliegue
```

`overrides` en `package.json` deja usar ESLint 10 con `eslint-config-next`: Next.js lo soporta, pero
`eslint-plugin-react`, `eslint-plugin-import` y `eslint-plugin-jsx-a11y` todavía no lo dicen en sus `peerDependencies`
y npm se queja en cada `npm install`. Cuando los tres lo agreguen, se puede sacar. TypeScript queda en 6: `typescript-eslint`
todavía no soporta el 7.

## Dónde editar

| Qué | Dónde |
| --- | --- |
| Precios, planes, horarios, contacto, redes, preguntas frecuentes, equipo | `../db/` |
| Todos los textos del sitio, en castellano y en inglés: botones, menú, títulos, SEO | `../db/textos.json` (ver `../db/README.md`) |
| Links y datos de contacto | `lib/content.ts`, `lib/site-address.ts` |
| Planes que se muestran y fotos de resultados | `lib/programs.ts`, `lib/gallery.ts` |
| Colores, tipografía, botones | `app/globals.css` (tokens en `:root`) |
| Estilos del portal | `portal/styles/`, en el orden de `app/(portal)/portal.css` |
| Secciones | `components/*.tsx` + su `*.module.css` |
| Imágenes | `../db/img/` (WebP). Se copian a `public/img/` antes de `dev` y `build`, con copias más chicas en WebP para cada ancho de pantalla (`scripts/copy-images.mjs`; `next/image` las elige con `lib/image-loader.ts`). |
| Notas del blog | `../db/blog/`, y en inglés `../db/blog/en/` (ver `../db/README.md`) |
| Términos, privacidad y los datos legales del titular | `../db/legal/` y `../db/gimnasio.json` (`legal`), ver `../db/README.md` |
| Episodios del podcast | `../db/podcasts.json` (ver `../db/README.md`) |
| SEO: título y descripción | `../db/textos.json` (`seo`) |
| SEO: datos estructurados (Google), hreflang, sitemap, robots | `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts` |
| Buscadores con IA (ChatGPT, Claude, Perplexity): el sitio resumido en Markdown | `app/llms.txt/route.ts` (sale de `../db/`) |
| Aviso a Bing de las páginas que cambiaron, en cada despliegue (IndexNow) | `scripts/indexnow.mjs`; la clave es `public/<clave>.txt` |
| Ícono del sitio (pestaña, Google) | `app/icon.svg`; `app/favicon.ico` y `app/icon1.png` salen de ahí con `node scripts/favicons.mjs` |
| Imágenes para compartir (WhatsApp, redes) | `opengraph-image.tsx` de cada página, con el diseño de `lib/og.tsx` |
| Dominio canónico, barra final y limpieza de enlaces | `lib/public-redirects.ts` |

## Idiomas

El sitio está en castellano en la raíz (`/`) y en inglés en `/en/`, con las mismas páginas: `/en/`,
`/en/blog/`, cada nota traducida en `/en/año/mes/día/nota-en-ingles/`, `/en/podcasts/` y cada episodio en
`/en/podcasts/<id>/`.

- Cada idioma tiene su layout raíz, con su `<html lang>`: `app/(es)/layout.tsx` y `app/(en)/layout.tsx` (los dos
  usan `components/RootShell.tsx`). Las páginas de cada idioma son archivos cortos que llaman al mismo componente
  con `lang` (`components/HomePage.tsx`, `BlogIndex.tsx`, `BlogPost.tsx`, `PodcastIndex.tsx`, `PodcastEpisode.tsx`).
- La 404 es una sola, en castellano con una línea en inglés: `app/global-not-found.tsx`.
- `content(lang)` (`lib/content.ts`) devuelve todo resuelto en un idioma. Los textos de `db/` vienen en los dos
  (`{ "es": …, "en": … }`); si falta uno, el sitio no se construye y dice cuál (`lib/i18n.ts`).
- Los componentes de cliente (`"use client"`) reciben sus textos por props, para no mandar `db/` entero al
  navegador.
- Cada página dice cuál es su versión en el otro idioma (`<link rel="alternate" hreflang>`, también en
  `sitemap.xml`), y el botón "EN"/"ES" del menú lleva ahí.

## Páginas

El sitio es una sola página (`/`, todas las secciones) más el blog y los podcasts.

### Instagram

El carrusel del inicio muestra hasta seis publicaciones y reels del perfil de `../db/gimnasio.json`.
Para leerlo con Digui, configurá `INSTAGRAM_ACCOUNT_ID` con el ID de la cuenta profesional de **Digui**
y `INSTAGRAM_ACCESS_TOKEN` con su token de Facebook para Business Discovery. El perfil de Zar debe ser
profesional y público. El nombre de usuario objetivo sale del enlace a Instagram del gimnasio.
[Business Discovery en Meta](https://developers.facebook.com/documentation/instagram-platform/instagram-graph-api/reference/ig-user/business_discovery)

También se puede conectar la cuenta del gimnasio directamente. Dejá `INSTAGRAM_ACCOUNT_ID` sin configurar. Para conectar
`@zardelfitness`, usá su cuenta profesional (Business o Creator). En el panel de la app de Meta, abrí
**Instagram → API setup with Instagram business login**, agregá la cuenta y elegí **Generate token**.
El permiso de lectura es `instagram_business_basic`. Guardá el token en `INSTAGRAM_ACCESS_TOKEN`,
en las variables del servicio web de Railway o en `site/.env.local` para desarrollo. Aplicá el cambio en
Railway o reiniciá el servidor local. El token del panel dura 60 días y hay que renovarlo antes de que venza.
[Guía de Meta](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started)

El navegador pide las publicaciones al acercarse a la sección. El servidor consulta Instagram y conserva la última respuesta válida en la caché de
Next.js durante la actualización horaria. Para usar una selección manual, cargá objetos en
`../db/instagram.json` con el enlace original (`permalink`), la fecha y hora ISO (`timestamp`) y,
opcionalmente, el texto (`caption`) y la portada (`image`, por ejemplo una ruta en `/img/`).
Esa selección también sirve si falla la primera consulta a Meta. Mientras no haya publicaciones
disponibles, la sección enlaza al perfil.

El blog es `/blog/` y cada nota en `/año/mes/día/nota/` (`../db/blog/`), las mismas URLs que tenían en el sitio
anterior en WordPress, para no perder lo que Google ya había indexado. Se sacó el 2026-10-13 y volvió el 2026-10-20.

Los podcasts son `/podcasts/` y cada episodio en `/podcasts/<id>/` (`../db/podcasts.json`). Desde la lista, un click en un episodio abre el video en el modal y
cambia la URL a la de su página sin recargar (`components/motion/VideoLink.tsx`); entrando directo a esa URL (desde
Google o un link compartido) se ve la página del episodio, con el video embebido.

Las rutas retiradas devuelven la 404 común. No se traducen enlaces de WordPress ni prefijos antiguos de idioma.
Un link con caracteres invisibles pegados (pasa al copiarlo o escribirlo en Instagram o WhatsApp) redirige a la misma
URL sin ellos.

Entre páginas se navega con `<a>` común y no con `<Link>`: cada página carga completa, así Lenis, GSAP y las
secciones fijadas arrancan de cero. Los links del menú son `/#seccion` (`/en/#seccion`): desde otra página abren el inicio
y bajan a la sección (ver `components/RootShell.tsx` y `components/motion/MotionProvider.tsx`).

## Animaciones

- `components/motion/Reveals.tsx`: controlador global. Las secciones son Server Components y declaran su
  animación con atributos: `data-lines`, `data-reveal` (`="left"`, `="scale"`), `data-reveal-stagger`,
  `data-reveal-img`, `data-speed`, `data-words`, `data-count`, `data-magnetic`.
- Intro del hero, cursor dorado, scroll suave (Lenis), cintas infinitas que
  reaccionan a la velocidad del scroll, sección "Cómo funciona" fijada con scroll horizontal y contador de días,
  galería de transformaciones con lightbox.
- Respeta `prefers-reduced-motion`: sin scroll suave, contenido visible de inmediato.

## Portal

El portal de los clientes y del equipo (progreso, evaluaciones, turnos, fichas), en `/portal/`. Es parte del mismo
build que el sitio; lo que lo separa es la ruta: [zardelfitness.com.ar/portal](https://zardelfitness.com.ar/portal)
(`portalUrl` en `lib/site-address.ts`). El DNS de `zardelfitness.com.ar` está en Cloudflare, con el proxy (nube naranja) y
SSL "Full", delante de Railway:

- `proxy.ts` aplica Clerk al portal, incluidos los archivos privados en `/portal/archivos/…`. El sitio
  normaliza el dominio y la barra final. El bucket conserva las claves originales.
- El listado de clientes filtra y ordena antes de paginar de a 40. Las ediciones de una ficha comprueban la versión
  de la fila para evitar que un formulario abierto sobrescriba un pago o turno reciente.
- Las páginas del portal están en `app/(portal)/portal/`, con su layout raíz en `app/(portal)/layout.tsx`. Adentro,
  los links y las redirecciones llevan `/portal` (`/portal/clientes`). Sus componentes, `lib/`, los
  formularios (`client-actions.ts`, `checkin-actions.ts`, `photo-actions.ts`, `agenda-actions.ts`) están en `portal/`, importados con `~/`.
  Usa los estilos, el menú, las animaciones y los datos del sitio (`@/`, `@db/`). Lo que se repite entre páginas está en
  un solo lugar: lo que leen y responden los formularios (`portal/lib/form.ts`), el dominio del pedido
  (`portal/lib/host.ts`), las transacciones (`tx` en `portal/lib/db.ts`), las filas de los correos
  (`portal/lib/email-layout.ts`), las medidas de la composición corporal (`BODY_STATS` en `portal/lib/clients.ts`) y las
  piezas de las páginas del equipo (`portal/components/Person.tsx`, `Cards.tsx`, `Title.tsx`, `FilterFields.tsx`; los
  íconos van en el sprite del sitio, `components/Icon.tsx`).
- El sitio también sabe si hay sesión: el botón del menú dice "Mi Portal" o "Iniciar sesión" según Clerk, que se
  pregunta en el navegador al terminar la página (`components/Session.tsx`), lo mismo que vería
  el portal. Mientras Clerk no responde (o si falla), vale lo que dice su cookie `__client_uat`.
- Los clientes pueden pedir o mover un control a un horario libre de los viernes. Se ofrecen horarios mientras haya
  menos de 5 turnos pedidos o confirmados ese día. El coach usa esos mismos horarios para mover turnos de sus clientes.
  El admin puede mover un turno a cualquier día y minuto futuro que tenga 30 minutos libres en la agenda y el calendario.
  El portal y el servidor MCP comparten la disponibilidad y el bloqueo por fecha. El horario del gimnasio está en `db/horarios.json`.
- **Pagos** (`/portal/pagos`; las reglas en `portal/lib/payments.ts`): por ahora, sólo del plan Premium (`PASS_PLAN`), al
  precio de `db/planes.json`. Cada pago aprobado extiende el pase (`pass_expires`) un mes: desde el vencimiento si todavía
  no pasó, o desde hoy si ya venció. El cliente Premium activo ve siempre en Mi progreso (su perfil) el botón para
  pagar con Mercado Pago, aunque no tenga vencimiento cargado (arranca hoy); 7 días antes de vencer (`PASS_DUE_DAYS`)
  el pase figura "por vencer". El pago va por Checkout Pro (`portal/lib/mercadopago.ts`); al aprobarse, el pase se extiende solo,
  con el aviso de Mercado Pago (`/portal/api/mercadopago`, sin Clerk: ver `proxy.ts`) o cuando el cliente vuelve al
  portal (`/portal/pago`), lo que llegue primero, y una sola vez. De los avisos no se cree nada: el pago se le pide a
  Mercado Pago con el access token. Si se devuelve, el pase vuelve a como estaba. El admin y recepción ven los pases y
  los pagos, y cargan los del local (efectivo o tarjeta); sólo el admin los anula.
- **Legal** (la investigación detrás, en `docs/legal/`): las páginas de términos y privacidad (`lib/legal.ts`,
  `components/LegalPage.tsx`, de `db/legal/`). El pie tiene los links legales, los de Defensa del Consumidor y la leyenda de
  la AAIP. No hay botón de arrepentimiento ni botón de baja, y los términos no tienen las secciones de arrepentimiento y de
  baja: se sacaron a pedido del dueño (la Disp. 954/2025 exige los botones a quien vende a distancia, y el art. 1111 del
  CCyC, informar el arrepentimiento: ver el informe).
- **Consentimientos** (`portal/lib/consent.ts`, Ley 25.326): la primera vez que un cliente entra, y cada vez que cambia la
  fecha (`actualizado`) de los términos o la privacidad, pasa por `/portal/mis-datos` antes que por cualquier otra página.
  Tiene que aceptar los términos, la transferencia de sus datos a los proveedores de afuera (casilla aparte) y dar el
  consentimiento expreso de salud; la huella, la publicación de sus fotos y las promociones son opcionales. Cada cambio es una fila nueva en
  `consents` (nunca se borra). El equipo ve los permisos en la ficha del cliente y carga ahí lo que firmó en papel. Los
  correos masivos de promociones no les llegan a quienes dijeron que no y traen un link firmado para darse de baja sin
  iniciar sesión (`/portal/correos`; la firma usa `UNSUBSCRIBE_SECRET` o, si no está, `CLERK_SECRET_KEY`).
- **Recordatorio de evaluación** (`portal/lib/reminders.ts`; las reglas y el correo en `portal/lib/reminder-email.ts`): al
  cliente activo, de cualquier plan o sin plan asignado, le llega un correo a los dos meses de su última evaluación,
  con su peso y % graso (contra la anterior) y el botón a `/portal/turno` para pedir la próxima. El servidor se fija
  al arrancar y una vez por hora, de 9 a 21 h, sólo en producción. Uno por evaluación (`users.evaluation_reminder_on`):
  con una evaluación nueva, otro a los dos meses. No le llega si ya tiene un turno pedido o confirmado, o el próximo control
  puesto. Si Resend no lo acepta, se reintenta a la hora siguiente.
- Al arrancar, `instrumentation.ts` aplica las versiones pendientes de `portal/lib/migrate.ts` en una transacción
  con bloqueo entre réplicas. Agregá las nuevas migraciones al final de la lista. Si falla, el sitio público sigue
  disponible y los recordatorios quedan detenidos hasta el siguiente arranque exitoso.
- Probá con PostgreSQL 18 local y `TEST_DATABASE_URL=postgres://…@127.0.0.1:5432/postgres npm run test:db`.
  La prueba usa un esquema temporal y simula correo, pagos, calendario y almacenamiento. También se ejecuta en GitHub Actions.
- Las fotos privadas tienen copias WebP para avatares y vistas previas. Con las variables de la base y del
  bucket del mismo entorno, `node --conditions=react-server scripts/backfill-thumbnails.mjs` verifica las
  copias sin modificar archivos. Agregá `--write` para generar las faltantes.
- El portal consulta Mercado Pago antes de bloquear el pago. `mp_reversals` registra las devoluciones por cargo.
  Cada cambio de turno actualiza `calendar_sync` en la misma transacción. El servidor procesa la cola
  al confirmar la transacción, al arrancar y cada 30 segundos en producción. Si falla, los reintentos se espacian
  hasta 64 minutos. Revisá la conexión de Google en Agenda si crece la cantidad de tareas con `attempts > 0`.
  No borres la cola al reiniciar, también contiene cancelaciones pendientes.
- Al actualizar desde el esquema anterior a la versión 1, esperá a que salga la última réplica vieja antes de
  ejecutar `scripts/retire-portal.sql`. Sólo retira columnas y la tabla de solicitudes si los datos están verificados.
  Una base nueva ya nace sin esos objetos.
- Las variables (`.env.local` para `npm run dev`; en producción, las del servicio en Railway):
  `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`, `ADMIN_EMAIL` (el primer admin) y las del
  bucket (`BUCKET_ENDPOINT`, `BUCKET_NAME`, `BUCKET_ACCESS_KEY_ID`, `BUCKET_SECRET_ACCESS_KEY`). `DIGUI_SIGNING_SECRET`
  es el secreto de la cuenta de Digui. En `/digui/chat-pass` el servidor verifica la sesión de navegación y pide
  el pase para `zardelfitness.com.ar`. Un visitante puede chatear sin cuenta. Si inició sesión en el portal,
  `portal/components/DiguiChat.tsx` también firma su ID de cliente por una hora. La clave queda en el servidor.
  `MP_ACCESS_TOKEN`: el access token de producción de la cuenta de Mercado Pago del Zar (Tus integraciones → la
  aplicación → Credenciales de producción); sin él, el botón de pagar no aparece y los pagos se cargan en el local. Los
  avisos no se configuran en el panel de Mercado Pago: cada pago lleva su `notification_url`.
  `DIGUI_API_KEY`: la clave que Digui manda como `Authorization: Bearer …` al servidor MCP del portal,
  `<portalUrl>/api/digui/mcp` (sin Clerk: ver `proxy.ts`; Streamable HTTP, sin sesión;
  `portal/lib/mcp.ts`); sin ella, responde 401. Es la única forma en que Digui u otro agente consulta horarios libres y
  pide, mueve o cancela el turno de quien chatea (`pedir_turno`, `mover_turno`, `cancelar_turno`), y ve su ficha (sin
  datos de salud ni DNI), sus evaluaciones, su plan de alimentación (`ver_dieta`, el vigente), sus pagos y la
  información del gimnasio. Las instrucciones, sin clave, están en `<portalUrl>/api/digui`.
- Sólo `/portal/ingresar` se indexa, y está en el `sitemap.xml` del sitio (`app/sitemap.ts`).

## Despliegue

`.github/workflows/deploy.yml`, en cada push a `main` que cambie `site/` o `db/`: `npm run check` (lint, pruebas y
build), `scripts/deploy-bundle.sh` arma el servidor con `deploy/Dockerfile` y `railway up` lo sube al servicio de
Railway (`portal`, o el de la variable `RAILWAY_SERVICE`), que tiene los dos dominios. Railway no construye: arma la
imagen con lo que ya se construyó en GitHub (con la historia de git, para las fechas del sitemap). Después, el aviso a
Bing de las páginas que cambiaron (`scripts/indexnow.mjs`).

En GitHub hacen falta `RAILWAY_TOKEN` (secret) y `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (variable o secret).
Para activar PostHog, configurá `NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN` como variable de Actions antes del build o en
`site/.env.local` para probarlo en local. Usá el token público del proyecto de PostHog. `NEXT_PUBLIC_POSTHOG_HOST`
es opcional y por defecto es `https://us.i.posthog.com`.

- Sitio y portal: visitas, Web Vitals, reproducciones enmascaradas, flags, errores del navegador y errores de
  Next.js en el servidor (incluidas Server Actions). El servidor también manda los eventos del arranque a Logs.
- En el sitio público se registran clics enmascarados y mapas de calor. Encuestas, tours y experimentos se
  publican desde PostHog cuando se necesitan.
- En el portal se registran interacciones definidas por la aplicación y rechazos de formularios sin motivo
  ni contenido. La aplicación no identifica cuentas ante PostHog. Las URLs de diagnóstico se limpian de
  parámetros e identificadores de clientes. Los errores conservan el tipo y las ubicaciones en el código,
  con mensajes genéricos. La captura en el navegador respeta «No rastrear». En las páginas públicas el SDK empieza a cargar después del evento `load`.
- Para ver el código original de los errores compilados, el build puede subir los mapas de origen a PostHog.
  Configurá el secret de Actions `POSTHOG_API_KEY` con permiso de escritura en Error Tracking y la variable
  `POSTHOG_PROJECT_ID`. `POSTHOG_API_HOST` es opcional y por defecto es `https://us.posthog.com`.

## Pendientes

- **Inscripción**: los botones de inscripción abren WhatsApp con un mensaje prearmado (no hay checkout online).
- Revisar que los precios en `db/planes.json` sigan vigentes.
