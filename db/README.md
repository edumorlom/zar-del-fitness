# Datos de Zar del Fitness

Lo que puede cambiar, en un solo lugar: lo usa el sitio (`site/lib/content.ts`). Un cambio acá, al hacer push a `main`, vuelve a publicar el sitio.

## Castellano e inglés

El sitio está en castellano (`zardelfitness.com.ar/`) y en inglés (`zardelfitness.com.ar/en/`). Todo texto que se ve en el sitio va en los dos idiomas, uno al lado del otro:

```json
"boton": { "es": "Inscribirme", "en": "Sign me up" }
```

- Una lista va igual: `{ "es": ["…", "…"], "en": ["…", "…"] }`. Las dos listas no tienen que tener el mismo largo.
- Si a un texto del sitio le falta un idioma, el sitio no se construye y dice cuál es (archivo y campo).
- Los ids, precios, links, nombres de personas y de medios no se traducen: van una sola vez.

| Archivo | Qué tiene |
|---|---|
| `planes.json` | Los planes: nombre, precio, descripción y qué incluyen. |
| `horarios.json` | Días y turnos del gimnasio, último ingreso y duración de la clase. |
| `gimnasio.json` | Dirección (con código postal), coordenadas del gimnasio para Google Maps, el nombre de esa ficha tal cual figura en Google (`nombreEnGoogle`: Google cruza el negocio por nombre, dirección y teléfono), el link de su ficha en Google Maps (`googleMaps`, la de las reseñas: le dice a Google y a los asistentes con IA que el sitio y la ficha son el mismo gimnasio), WhatsApp, redes, la cantidad de personas evaluadas y la puntuación y cantidad de reseñas de la ficha de Google (`resenasGoogle`: se ven en Resultados; actualizarlas a mano de vez en cuando), y los datos legales del titular (`legal`, ver abajo). |
| `preguntas.json` | Las preguntas frecuentes. |
| `equipo.json` | Los entrenadores. `credenciales` son sus certificaciones una por una (`titulo` y, si se sabe, `otorgadaPor`): no se ven en el sitio, van en los datos para Google y los buscadores con IA. |
| `textos.json` | Todos los textos del sitio, por sección, en castellano y en inglés: botones, menú, títulos, párrafos, textos alternativos de las fotos, los mensajes que se arman para WhatsApp, y el título y la descripción de cada página para Google (`seo`). `seo.llms` es la excepción: sólo se usa en `llms.txt`, no se ve en el sitio. |
| `trayectoria.json` | La prensa y los premios: medio, título, tipo, link e imagen. |
| `blog/` | Las notas del blog, una por archivo Markdown (ver abajo). Las traducciones al inglés, en `blog/en/`. |
| `legal/` | Los términos y condiciones y la política de privacidad, en Markdown (ver abajo). Las traducciones al inglés, en `legal/en/`. |
| `podcasts.json` | Los episodios del podcast, Detrás del Espejo (ver abajo). |
| `img/` | Las imágenes del sitio. En los JSON se nombran como `/img/archivo.webp`. Las del blog van en `img/blog/`, y las miniaturas de los podcasts en `img/podcasts/`. |

## Planes (`planes.json`)

| Campo | Qué es | Dónde se ve |
|---|---|---|
| `id` | Identificador del plan. No cambiarlo: el sitio lo usa para elegir qué planes muestra. | — |
| `nombre` | Nombre corto. | Tarjeta. |
| `nombreEnInicio` | Opcional: el nombre en los destacados de arriba del inicio ("Premium $450.000"). Si no está, va `nombre`. | Inicio. |
| `etiqueta` | Por ejemplo "Presencial · The VIP". | Tarjeta. |
| `precios` | Lista de `{ "monto": 450000, "moneda": "ARS" }`. Se muestra el primero. | Tarjeta e inicio. |
| `periodo` | `"por mes"` en los planes mensuales. Sólo en castellano: no se muestra, marca el precio como mensual. | — |
| `resumen` | Una o dos frases. | Tarjeta. |
| `descripcion` | Opcional. Descripción ampliada del plan. | Datos del Sistema Premium. |
| `destacados` | Lista corta de lo que incluye. | Tarjeta. |
| `incluye` | Opcional: la lista completa, de `{ "titulo": …, "texto": … }` (`texto` es opcional). | Datos del Sistema Premium. |

Los campos que se ven en el sitio van en castellano y en inglés: `nombre`, `nombreEnInicio`, `etiqueta`, `resumen` y `destacados` de los cuatro planes que muestra. Los datos del Sistema Premium en `descripcion` e `incluye` también están en los dos idiomas.

El sitio muestra los planes `reto-online`, `premium`, `general` y `reto-internacional`, en las tarjetas de Programas y, con su precio, en los destacados de arriba del inicio. Para mostrar uno nuevo, agregarlo en `site/lib/programs.ts` (con su ilustración y su botón).

## Textos (`textos.json`) y trayectoria (`trayectoria.json`)

- Los párrafos pueden tener `*cursiva*` y `**negrita**`, como en Markdown.
- Los títulos de las secciones son una lista de líneas: `["Soy Ronald Medina,", "*el Zar del Fitness.*"]`. La línea entre asteriscos es la destacada, en dorado.
- Algunos textos tienen marcadores entre llaves, como `"Último ingreso {horas}."`: el sitio los reemplaza por el dato. Hay que dejarlos tal cual, en los dos idiomas.
- `seo.palabrasClave` son las búsquedas a las que apunta el inicio ("entrenador personal en Buenos Aires", …), 10 por idioma. No se ven en el sitio: van en `<meta name="keywords">` y en los datos estructurados. Ni Google ni Bing las usan para posicionar, y Bing puede tomar una lista larga como spam: mantenela corta. La frase que más pesa es la de la descripción del inicio (`seo.inicio.descripcion`), que Google muestra debajo del título.
- `general.leerEn` es el botón para cambiar de idioma: cada uno está en su idioma ("Leer en español", "Read in English") y se muestra en la página del otro.
- En la prensa, `premio: true` identifica los premios para los buscadores y `llms.txt`. El `link` es opcional.
- La nota con `destacadoEnInicio` aparece también en el inicio, con ese texto ("Emmy Winner 2024"). Si ninguna lo tiene, no se muestra.

## Legal (`legal/` y `gimnasio.json`)

`legal/terminos.md` es la página `/terminos/` y `legal/privacidad.md`, `/privacidad/`. Su traducción va en `legal/en/` con el
mismo nombre (`/en/terms/` y `/en/privacy/`). Arriba llevan este encabezado:

```
---
titulo: Política de privacidad
descripcion: Lo que muestra Google debajo del título.
actualizado: 2026-11-17
---
```

- Los subtítulos van con `##` y numerados (`## 4. Tus datos de salud`): arman el índice de arriba de la página.
- Los datos del negocio se escriben entre llaves y salen de `gimnasio.json`: `{titular}`, `{cuit}`, `{correo}`, `{domicilio}`,
  `{whatsapp}`, `{sitio}`, `{marca}` y `{gimnasio}`.
- **`actualizado` es la versión.** Cambiala sólo si el cambio es de fondo, y en los dos idiomas (si no coinciden, el sitio no se
  construye): con una fecha nueva, el portal les vuelve a pedir a los clientes que acepten los términos y la privacidad.
  Los términos prometen avisar los cambios 30 días antes.
- Los textos legales del pie (los links y la leyenda de la AAIP) están en `textos.json` (`legal`).

En `gimnasio.json`, `legal` tiene lo que piden la ley de defensa del consumidor y la de datos personales:

| Campo | Qué es |
|---|---|
| `titular` | El nombre (persona) o la razón social (empresa) del titular del negocio. |
| `cuit` | Su CUIT, con guiones: `20-12345678-9`. |
| `correo` | El correo para consultas y pedidos sobre datos personales y reclamos. |
| `dataFiscal` | El link del QR del formulario 960/D de ARCA (`https://qr.afip.gob.ar/?qr=…`): con él, el pie muestra el Data Fiscal. |

Mientras falten `titular`, `cuit` o `correo`, las páginas legales dicen "[a completar]" y el build lo avisa.

## Blog (`blog/`)

Cada nota es un archivo `.md` (Markdown). El nombre del archivo es el final de su URL: `blog/gluteos-de-acero.md`
con fecha `2020-12-15` se publica en `zardelfitness.com.ar/2020/12/15/gluteos-de-acero/` (la misma URL que tenía en
el sitio anterior). Arriba de todo lleva este encabezado, un dato por línea:

```
---
titulo: Glúteos de acero
fecha: 2020-12-15
autor: Ronald Medina
categoria: Entrenamiento
descripcion: Lo que muestra Google debajo del título: una o dos frases, de 140 a 160 caracteres.
imagen: /img/blog/gluteos-de-acero.webp
---
```

- Debajo va el texto. Los subtítulos van con `##` (nunca `#`: el título ya es el de arriba), y las imágenes con
  `![qué se ve](/img/blog/archivo.webp)`.
- Todas las imágenes del blog van en `img/blog/` y en WebP.
- Si el autor es `Ronald Medina`, la nota muestra su recuadro y enlaza a su sección del inicio.
- Una nota nueva aparece sola en el blog, en "Más notas" y en el mapa del sitio para Google (`sitemap.xml`).
- Con `listado: false` en el encabezado, la nota conserva su URL pública y aparece en `sitemap.xml`, `robots.txt` indica dónde está el mapa, y la nota queda fuera del índice del blog y de "Más notas". Escribí el campo también en la traducción.

### En inglés (`blog/en/`)

La traducción de una nota es otro archivo, en `blog/en/`, con un nombre en inglés (que es el final de su URL): `blog/en/steel-glutes.md` se publica en `zardelfitness.com.ar/en/2020/12/15/steel-glutes/`. El encabezado tiene los mismos datos (en castellano los nombres, en inglés los valores) más `original`, el nombre del archivo de la nota en castellano, sin `.md`:

```
---
titulo: Steel Glutes
fecha: 2020-12-15
autor: Ronald Medina
categoria: Training
descripcion: In English, 140 to 160 characters.
imagen: /img/blog/gluteos-de-acero.webp
original: gluteos-de-acero
---
```

- `fecha`, `autor` e `imagen` son los de la nota original. Las categorías en inglés son `Training`, `Nutrition` y `Myths`.
- Con `original`, las dos notas se enlazan entre sí: el botón "EN"/"ES" lleva de una a la otra, y Google sabe que son la misma nota.
- Una nota en castellano sin traducir no aparece en el blog en inglés, y su botón "EN" lleva al blog en inglés.

## Podcasts (`podcasts.json`)

Cada episodio es un video de YouTube. Se listan en `zardelfitness.com.ar/podcasts/` (y en `/en/podcasts/`), del más
nuevo al más viejo, y cada uno tiene su página, `zardelfitness.com.ar/podcasts/<id>/`, con el video y su resumen: es
la que aparece en Google. Desde la lista, un click abre el video en la misma página y cambia la dirección a la del
episodio, para poder compartirla.

```json
{
  "id": "suplementos-ciencia-o-estafa",
  "video": "https://www.youtube.com/watch?v=yQHnB0PmpZ4",
  "fecha": "2026-09-18",
  "duracion": "56:45",
  "invitado": "Lic. David Fragale",
  "titulo": { "es": "Suplementos: ¿ciencia o estafa?", "en": "Supplements: science or scam?" },
  "descripcion": { "es": "Una o dos frases…", "en": "One or two sentences…" },
  "resumen": { "es": ["Un párrafo…", "Otro…"], "en": ["A paragraph…", "Another…"] }
}
```

- `id` es el final de la URL del episodio (el mismo en los dos idiomas): en minúsculas, con guiones y sin tildes. No
  cambiarlo una vez publicado: los links compartidos y Google usan esa URL.
- `video` es el link del video, como lo da YouTube (`youtube.com/watch?v=…` o `youtu.be/…`).
- `fecha` es la de publicación en YouTube, y `duracion` la del video (`56:45`, o `1:02:30` si pasa la hora).
- `invitado` va en la etiqueta dorada de la tarjeta y en la página del episodio ("Con …"), y no se traduce.
- `descripcion` es lo que muestra Google debajo del título: de 120 a 160 caracteres. Se ve también en la tarjeta.
- `resumen` son los párrafos de la página del episodio: cuanto más cuenten del episodio, mejor lo encuentra Google.
- La miniatura se baja sola de YouTube la primera vez que se corre el sitio (`npm run dev` o `npm run build`) y queda
  en `img/podcasts/` (`<id del video>.webp`): subirla con el resto. Para usar otra, reemplazar ese archivo.
- Un episodio nuevo aparece solo en la lista, en "Más episodios" y en el mapa del sitio para Google (`sitemap.xml`).

## Cosas a tener en cuenta

- Los horarios van en formato de 24 horas, con dos dígitos: `"08:00"`, `"14:30"`.
- Los días van en minúscula y con tilde: `"miércoles"`, `"sábado"`.
- La `imagen` de cada persona en `equipo.json` apunta a su foto en `db/img/`; si falta, el sitio no se construye y avisa.
- Una red nueva en `gimnasio.json` necesita su ícono en `site/lib/content.ts`; si falta, el sitio no se construye y avisa.
- Hay textos que repiten un dato a mano: revisarlos si cambia ese dato.
  - El destacado "Lunes a viernes, clases de 1 h 20 min" del Sistema General Dirigido (`planes.json`) repite el horario.
  - El párrafo de Ronald dice "casi dos mil personas", y el contador del sitio usa `personasEvaluadas` (`gimnasio.json`).
  - La descripción para Google del inicio (`seo.inicio` en `textos.json`) y la del negocio (`seo.negocio`) repiten el
    barrio y el gimnasio, y la de Ronald (`certificaciones` en `equipo.json`) repite sus certificaciones, que también están una por una en `credenciales`.
  - Los mensajes de WhatsApp (`whatsapp` en `textos.json`) nombran los planes.
