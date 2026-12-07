# Zar del Fitness · Lenguaje de diseño web

[Edición ilustrada en PDF](docs/design/Zar-del-Fitness-Design-Language.es.pdf) · [English](DESIGN.md) · 7 de diciembre de 2026

El sitio público, el portal de socios y los correos comparten superficies en obsidiana cálida, detalles en dorado champaña metalizado y tres familias tipográficas. Esta guía documenta el sitio publicado. Las capturas de escritorio se tomaron a 1440 × 900 px y las de celular, a 375 × 812 px.

## Fundamentos

### El reto y la identidad de marca

Al entrar al sitio, el visitante ve el Reto de los 25 días junto al retrato de Ronald, su entrenador. «25 días» es la primera frase que aparece en dorado y vincula el color con la duración del programa.

**Orden de lectura.** El encabezado ubica el entrenamiento en Buenos Aires. Después se leen el nombre del reto, el hashtag de la comunidad, la explicación y el botón de inscripción, que incluye el precio. Al pie de la portada, una franja de cuatro columnas resume trayectoria, reseñas de Google, modalidad y duración del ciclo.

**Identidad.** El logotipo identifica el sitio en el encabezado. Una franja de anuncio en obsidiana con borde inferior dorado reserva el protagonismo cromático para el título y el botón principal. Un arco enmarca la foto principal sobre una luz de estudio suave y líneas guía sutiles, mientras el sello circular de los 25 días se superpone al borde inferior.

**Recorrido.** Una cinta horizontal arquitectónica conecta la portada con la biografía escaneable y prensa de Ronald, los programas filtrables, el método interactivo de 25 días y las transformaciones de sus alumnos.

[site/components/HomePage.tsx](site/components/HomePage.tsx) · [site/components/Hero.tsx](site/components/Hero.tsx) · [site/components/Marquee.tsx](site/components/Marquee.tsx)

### Obsidiana cálida, plata y dorado champaña

Sobre el fondo de obsidiana cálida se destacan las fotos y los detalles dorados, acompañados por un grano fotográfico muy sutil (`body::before`, 3 % de opacidad). Los distintos tonos neutros separan el fondo de la página, los paneles y las tarjetas. Cada color de texto tiene una función en los títulos, los párrafos y los detalles secundarios.

| Variable CSS | Valor |
| --- | --- |
| `--black` | `#060605` |
| `--ink` | `#0e0d0b` |
| `--ink-2` | `#151411` |
| `--ink-3` | `#1d1b17` |
| `--gold` | `#a6925c` |
| `--gold-deep` | `#9d7f2c` |
| `--gold-bright` | `#d6a61d` |
| `--gold-light` | `#e8c661` |
| `--gold-pale` | `#f5e7ba` |
| `--silver` | `#d4d1ca` |
| `--white` | `#f7f5f0` |
| `--muted` | `#98938a` |
| `--muted-2` | `#6b665e` |
| `--line` | `rgba(247, 245, 240, 0.09)` |
| `--line-strong` | `rgba(247, 245, 240, 0.16)` |
| `--line-gold` | `rgba(214, 178, 94, 0.28)` |
| `--line-gold-strong` | `rgba(232, 198, 97, 0.55)` |

**Bordes.** Las líneas divisorias neutras usan blanco cálido al 9 % de opacidad (`--line`) y al 16 % en controles (`--line-strong`). Los bordes dorados usan champaña al 28 % (`--line-gold`) y al 55 % en estados destacados o activos (`--line-gold-strong`).

**Rellenos.** Los botones principales llevan texto en obsidiana sobre un degradado de 125° (`#b89432` → `--gold-light` → `#b5943c`). El degradado de 110°, con siete puntos de color, se reserva para letras metalizadas y acentos decorativos.

[site/app/globals.css](site/app/globals.css)

### Tres tipografías y sus usos

Anton le da presencia al nombre del reto. La cursiva de Instrument Serif destaca las palabras más personales de una frase. Manrope facilita la lectura de la información necesaria para elegir un plan o usar el portal.

**Título de campaña.** En escritorio, el título principal usa 8.6vw, con un mínimo de 3.4rem y un máximo de 9rem. El interlineado es de 0.9. La duración conserva la misma tipografía y se distingue por el degradado dorado.

**Secciones y artículos.** Los títulos de sección usan Anton. Pueden incluir una línea en cursiva que respete las mayúsculas y minúsculas de la frase. El cuerpo de los artículos usa Manrope a 1.1rem, con un interlineado de 1.75.

**Etiquetas.** Para categorías, navegación y acciones breves, usá Manrope en mayúsculas con espacio entre letras. Escribí las instrucciones y las descripciones largas como oraciones.

[site/lib/fonts.ts](site/lib/fonts.ts) · [site/components/Hero.module.css](site/components/Hero.module.css) · [site/components/Article.module.css](site/components/Article.module.css)

### Formas y acciones

La forma permite reconocer un botón, una imagen, un campo editable o un grupo de datos. El mismo botón dorado sirve para inscribirse en un programa y para enviar un formulario del portal.

**Acción principal.** Usá un botón dorado con extremos redondeados. La altura mínima del botón base es de 44 px. En pantallas angostas, el texto traducido y el precio pueden ocupar más de una línea.

**Acciones secundarias.** Los botones translúcidos tienen un borde neutro. Los botones de contorno usan un borde dorado y texto dorado claro. El control de video incorpora el símbolo de reproducción.

**Foco del teclado.** El contorno de foco compartido es dorado claro, de 2 px, con 3 px de separación. En los campos del portal, el foco se indica con un borde dorado y un anillo translúcido de 4 px.

[site/app/globals.css](site/app/globals.css) · [site/portal/styles/tables-and-forms.css](site/portal/styles/tables-and-forms.css)

### Diseño según el ancho de pantalla

Un contenedor de hasta 1320 px y márgenes laterales flexibles alinean las secciones del sitio. Cada componente cambia de disposición según el espacio que necesita.

**Hasta 1260 px.** Los enlaces de la cápsula de navegación de escritorio pasan al menú. El encabezado conserva el selector de idioma y el botón de contorno del portal. En pantallas de hasta 560 px, la franja de anuncio en obsidiana oculta la etiqueta de inscripción independiente.

**1240 px y 700 px.** Las tarjetas de programas pasan a dos columnas a los 1240 px y a una a los 700 px (al filtrar por modalidad se centran en dos columnas en escritorio). En una sola columna, la lista de beneficios de Premium se despliega dentro de la tarjeta.

**Hasta 900 px.** La portada, la biografía y las preguntas frecuentes se organizan en una columna, y la barra de prueba de la portada pasa a una grilla de 2 × 2. Los márgenes laterales varían entre 18 y 48 px. Las secciones que usan la clase compartida tienen entre 80 y 148 px de espacio interior vertical. Los radios de tarjeta estándar son 18 px (`--radius`) y 22 px (`--radius-lg`).

[site/app/globals.css](site/app/globals.css) · [site/components/Header.module.css](site/components/Header.module.css) · [site/components/Programs.module.css](site/components/Programs.module.css)

## El sitio público

### La portada en el celular

El nombre del reto y el precio aparecen antes que el retrato. Tanto en español como en inglés, el dorado destaca la duración y respeta el orden de las palabras de cada idioma.

**Idioma.** Mantené juntos «25 días» en español y «25-day» en inglés. Usá los verbos y el formato numérico propios de cada idioma.

**Navegación.** El selector de idioma abre la página equivalente. El texto del acceso al portal refleja si hay una sesión iniciada. El menú móvil ofrece los mismos destinos, con enlaces más grandes para tocar.

[db/textos.json](db/textos.json) · [site/components/Header.tsx](site/components/Header.tsx) · [site/lib/i18n.ts](site/lib/i18n.ts)

### El entrenador detrás del reto

La biografía presenta a Ronald, su gimnasio y su formación junto a una foto actual. La tapa de Funcional Magazine, alineada al borde inferior, aporta contexto a su trayectoria.

**Fotografía.** Usá el retrato actual de Ronald en el gimnasio para la biografía. El texto alternativo debe identificar a Ronald y a The VIP. La campaña de la portada tiene su propia fotografía.

**Trayectoria y prensa.** Una bajada editorial y dos párrafos abren la historia, mientras un botón accesible («Leer trayectoria completa») despliega el resto de la biografía sin quitarla del documento. Siguen las credenciales, el video de su historia, una franja de reconocimientos y prensa (Emmy® 2024, TN, Olé, Pronto, Funcional Magazine, TV), la cita personal y las cifras sobre una regla dorada.

[site/components/About.tsx](site/components/About.tsx) · [site/components/AboutBio.tsx](site/components/AboutBio.tsx) · [db/textos.json](db/textos.json) · [db/trayectoria.json](db/trayectoria.json)

### Cuatro formas de entrenar

Las cuatro tarjetas siguen un orden arquitectónico claro y se acompañan de un selector de modalidad («Todos» / «Presencial · The VIP» / «Online · 25 Días») y una tabla comparativa desplegable.

**Orden de la tarjeta.** Etiqueta de modalidad e índice editorial (o insignia exclusiva), título, precio dorado separado por una línea fina, condiciones de cobro, descripción, beneficios y botón de ancho completo. Las ofertas locales e internacionales muestran el importe en su moneda.

**Premium.** Una barra superior dorada de 3 px, un marco champaña (`--line-gold-strong`), un resplandor superior cálido y el botón con relleno distinguen el plan destacado con sobriedad, sin bordes giratorios. En pantallas de hasta 700 px, «Qué incluye» despliega los beneficios dentro de la tarjeta.

**Inscripción.** Cada botón debe abrir el mensaje de WhatsApp preparado para ese plan. Usá los datos de la oferta cada vez que se muestre el mismo precio en el sitio.

[db/planes.json](db/planes.json) · [site/lib/programs.ts](site/lib/programs.ts) · [site/components/Programs.tsx](site/components/Programs.tsx) · [site/components/ProgramsInteractive.tsx](site/components/ProgramsInteractive.tsx) · [site/components/ProgramBenefits.tsx](site/components/ProgramBenefits.tsx)

### Seis pasos en 25 días

El método presenta el recorrido del reto en una grilla interactiva de 3 × 2 sin secuestrar el desplazamiento vertical. Los números grandes de contorno marcan el orden y pasan a dorado sólido en el paso activo; la última tarjeta, en dorado, devuelve al visitante a los programas.

**Secuencia.** Inscripción, Evaluación, Tu plan, Entrenás, Controles, Resultados. Cada tarjeta reúne su etiqueta de etapa («Día 01» hasta «Cierre de ciclo»), su título y una explicación breve.

**Interacción.** Al pasar el puntero, tocar o enfocar cada paso, se actualiza el contador dorado del día (`01` a `25`) y avanza la barra de progreso superior.

**Adaptación.** La grilla pasa de tres columnas a dos a los 1040 px y a una a los 680 px, y mantiene la misma legibilidad con movimiento reducido.

[site/components/Method.tsx](site/components/Method.tsx) · [site/components/Method.module.css](site/components/Method.module.css) · [db/textos.json](db/textos.json)

### Resultados y actividad reciente

Las fotos de transformación muestran el antes y el después lado a lado a todo color. Desde la sección de Instagram se puede abrir la publicación o el reel original.

**Resultados.** Dos filas de imágenes avanzan en sentidos opuestos y se detienen al pasar el puntero. Una tarjeta de reseñas de Google (`4.8 ★`) acompaña el encabezado, mientras el enlace a Instagram y la aclaración sobre resultados individuales comparten el pie. Al activar cualquier foto se abre un cuadro de diálogo ampliado (se cierra con botón, clic afuera o Escape) que fija el fondo y devuelve el foco al cerrarse.

**Instagram.** Mostrá hasta seis publicaciones. Si no entran todas, los controles avanzan de a una y se desactivan en el extremo correspondiente. El enlace al perfil sigue disponible cuando no hay publicaciones.

[site/components/Results.tsx](site/components/Results.tsx) · [site/lib/useMarquee.ts](site/lib/useMarquee.ts) · [site/components/InstagramFeed.tsx](site/components/InstagramFeed.tsx)

### Horarios, equipo y preguntas frecuentes

Antes de enviar un mensaje, el visitante puede consultar cuándo ir al gimnasio, conocer a los entrenadores o abrir la respuesta a una pregunta concreta.

**Horarios.** La línea de tiempo se presenta dentro de una tarjeta enmarcada (`--ink-2`) con las franjas de apertura. El estado usa la hora de Buenos Aires y se actualiza cada minuto. La duración de las clases y la dirección aparecen en filas con borde fino junto al mapa enmarcado en dorado.

**Equipo.** Las tarjetas de los entrenadores se alinean en la misma altura con retratos cálidos que recuperan su saturación completa al pasar el puntero.

**Preguntas.** Cada pregunta lleva un índice en cursiva serif (`01`–`12`), indica si está desplegada y resalta su borde inferior en dorado mientras permanece abierta. Al abrir otra pregunta, se cierra la anterior. Para otras consultas, hay un botón de WhatsApp.

[site/components/OpeningTimeline.tsx](site/components/OpeningTimeline.tsx) · [site/components/Visit.tsx](site/components/Visit.tsx) · [site/components/Team.tsx](site/components/Team.tsx) · [site/components/Faq.tsx](site/components/Faq.tsx) · [db/horarios.json](db/horarios.json)

### De la portada al artículo

La imagen ayuda a reconocer una misma nota en el índice y en su página. En el índice, la portada se adapta a la tarjeta. En la nota, la foto tiene más espacio y el texto vuelve a una columna cómoda para leer.

**Índice.** Usá portadas con una proporción de 16:10 y 24 px de separación entre tarjetas. El ancho mínimo de referencia por columna es de 340 px. En el celular, la tarjeta puede ajustarse al ancho disponible.

**Notas y textos legales.** La portada de una nota puede medir hasta 1000 px de ancho y el texto, hasta 760 px. Los documentos legales comparten esa disposición, muestran la fecha de actualización e incluyen un índice cuando hay al menos tres títulos de sección para enlazar.

[site/components/Card.module.css](site/components/Card.module.css) · [site/components/Article.module.css](site/components/Article.module.css) · [site/components/LegalPage.tsx](site/components/LegalPage.tsx)

### Episodios y reproducción

La portada, el nombre del invitado, la fecha y el título identifican cada episodio del podcast. Cada uno tiene una dirección propia para volver a escucharlo o compartirlo.

**Desde el catálogo.** Al elegir un episodio, el video se abre en un cuadro de diálogo y cambia la URL. Se puede cerrar con el botón de cierre o la tecla Escape.

**Desde un enlace.** La dirección del episodio abre la página completa con el reproductor y el resumen. Conservá los metadatos y el enlace a la versión en el otro idioma.

**Reproductor.** Asignale un título al reproductor integrado y un nombre accesible al botón de cierre. Mientras el diálogo está abierto, la página de fondo permanece fija.

[site/components/PodcastEpisode.tsx](site/components/PodcastEpisode.tsx) · [site/components/motion/VideoLink.tsx](site/components/motion/VideoLink.tsx) · [site/components/motion/VideoModal.tsx](site/components/motion/VideoModal.tsx) · [db/podcasts.json](db/podcasts.json)

## El portal, el chat y el correo

### La recepcionista del sitio

El chat conserva la identidad del gimnasio al pasar de la página a la conversación. En el celular, la conversación abierta ocupa toda la pantalla.

**Acceso al chat.** El botón de chat debe quedar a mano, por encima del contenido y con espacio para los demás controles del celular. La misma integración atiende a visitantes y a socios que entran desde el portal.

**Integración.** El sitio carga el componente de chat de Digui. Su script y la conversación integrada controlan el botón de apertura, los mensajes y el campo de escritura. El sitio aporta la configuración de la recepcionista y, cuando corresponde, la identidad del socio.

[site/components/PublicChat.tsx](site/components/PublicChat.tsx) · [site/portal/components/DiguiWidget.tsx](site/portal/components/DiguiWidget.tsx) · [site/portal/lib/digui-config.ts](site/portal/lib/digui-config.ts)

### El ingreso al portal

El logotipo acompaña al socio desde el sitio público hasta el inicio de sesión. El formulario se centra sobre un fondo oscuro, dentro de un panel angosto con una línea dorada en el borde superior.

**Panel.** Tiene hasta 420 px de ancho, esquinas de 22 px y un fondo oscuro translúcido. Se reservan al menos 300 px de altura para el formulario mientras se carga.

**Orden de lectura.** El saludo combina la tipografía de títulos con una frase en serif. Debajo, en una sola columna, se organizan la identificación de la cuenta, el acceso mediante un proveedor y el botón para continuar.

**Pantallas bajas.** Cuando el área visible tiene 860 px de alto o menos, se oculta el lema secundario para dejarle más espacio al formulario.

[site/portal/styles/login.css](site/portal/styles/login.css) · [site/portal/styles/base.css](site/portal/styles/base.css)

### El próximo control del socio

El resumen del socio empieza con su nombre, su plan y su historial de entrenamiento. Cada dato actual se presenta junto a la acción que permite tomar.

**Próximo control.** Mostrá la fecha y la hora del turno. Si falta coordinarlo, mostrá el mensaje y el enlace para pedirlo. Si el turno ya se solicitó, indicá que está pendiente de confirmación.

**Progreso personal.** Cada medida incluye su unidad. El gráfico de evolución usa una línea dorada brillante y cifras de ancho fijo en los ejes. En la tabla de evaluaciones se pueden consultar los valores exactos por fecha.

**Distribución.** En escritorio, la columna del entrenador ocupa 340 px junto al resumen. A los 920 px pasan a una sola columna. La etiqueta del plan queda cerca del nombre del socio.

[site/portal/components/Progress.tsx](site/portal/components/Progress.tsx) · [site/portal/components/EvaluationsTable.tsx](site/portal/components/EvaluationsTable.tsx) · [site/portal/styles/member.css](site/portal/styles/member.css) · [site/portal/styles/evolution.css](site/portal/styles/evolution.css)

### Las fichas en el panel del equipo

En el panel del equipo, el menú lateral deja espacio para la tabla. Los filtros quedan cerca de las fichas que afectan. Los formularios agrupan los campos relacionados y muestran el resultado junto al botón de envío.

**Navegación.** El menú lateral de 248 px marca la página actual con un borde dorado, un fondo teñido y un indicador accesible. A los 900 px, los destinos del equipo pasan al menú del encabezado.

**Tablas.** Usá cifras de ancho fijo y alineá las unidades. Conservá los encabezados de filas y columnas con sus datos. En el celular, una tabla ancha se desplaza en horizontal dentro de su propia área.

**Campos.** Los campos comunes tienen una altura mínima de 48 px, esquinas de 14 px y fondo ink-2. En dispositivos con pantalla táctil u otro puntero de baja precisión o pantallas de hasta 760 px, el texto mide 16 px. Dejá la etiqueta visible sobre cada campo.

[site/portal/styles/staff.css](site/portal/styles/staff.css) · [site/portal/styles/tables-and-forms.css](site/portal/styles/tables-and-forms.css) · [site/portal/styles/responsive.css](site/portal/styles/responsive.css) · [site/portal/components/EvaluationsTable.tsx](site/portal/components/EvaluationsTable.tsx)

### El recordatorio por correo

El recordatorio retoma el fondo negro, el encabezado fotográfico y el botón dorado del sitio. Le explica al socio por qué es momento de volver y lo lleva directamente a pedir un turno.

**Medidas.** El correo tiene hasta 600 px de ancho. El texto mide 17 px, con un interlineado de 28 px. En pantallas de hasta 480 px, el espacio interior a los lados baja de 40 a 24 px.

**Imágenes y texto.** El encabezado y el botón dorado son imágenes adjuntas. Sus textos alternativos y el HTML que las acompaña permiten entender el correo cuando las imágenes no se cargan.

[site/portal/lib/email-layout.ts](site/portal/lib/email-layout.ts) · [site/portal/lib/reminder-email.ts](site/portal/lib/reminder-email.ts)

## Guía de implementación

### Cómo escribir para cada tarea

El sitio público se dirige a sus visitantes en español de la Argentina y en inglés. La misma acción tiene que ser fácil de reconocer al cambiar de idioma o al entrar al portal.

**Español.** Usá el voseo del sitio en las instrucciones directas, como «Comenzá», «elegí» y «Pedí tu turno». Conservá el infinitivo si el botón ya lo usa, como en «Empezar el reto».

**Inglés.** Traducí la acción con un orden de palabras natural. Dejá espacio para que los textos largos pasen a otra línea y conservá la fecha, la moneda, la cantidad y la unidad.

**Nombres y datos.** Conservá los nombres de Ronald Medina, The VIP y el reto, además del hashtag de la comunidad. Consultá la ficha del plan para los detalles del programa y la biografía para las credenciales.

**Cuando falta un dato.** Explicá el siguiente paso. Si el socio todavía no tiene turno, el resumen muestra «A coordinar», la aclaración «Lo arreglás con tu coach» y el enlace para pedirlo.

[db/textos.json](db/textos.json) · [db/planes.json](db/planes.json) · [site/lib/i18n.ts](site/lib/i18n.ts) · [site/portal/components/Progress.tsx](site/portal/components/Progress.tsx)

### Cómo revisar un cambio

Recorré el sitio como lo haría un visitante, en los dos idiomas. Comprobá qué puede leer y hacer en cada pantalla después del cambio.

**A 375 px.** Leé la portada, buscá el precio, abrí el menú y cambiá de idioma. Verificá que la página entre en el ancho de la pantalla y que el botón de inscripción conserve el precio.

**Con teclado.** Usá Tab para llegar al enlace que salta al contenido. Abrí el menú, cerralo con Escape y comprobá que el foco vuelva al botón que lo abrió. Abrí una respuesta y cerrá el tráiler. Revisá que cada control indique si está desplegado.

**Con movimiento reducido.** Leé los seis pasos, recorré manualmente las fotos de resultados y desplegá los beneficios de un plan. Verificá que el contenido siga disponible sin las animaciones de entrada y desplazamiento.

**Al cambiar el contenido.** Actualizá los textos en ambos idiomas, volvé a capturar las páginas afectadas y contrastá cada ejemplo con su componente. Usá el PDF para comparar el diseño y DESIGN.es.md para ubicar los archivos.

[site/components/Header.tsx](site/components/Header.tsx) · [site/components/Faq.tsx](site/components/Faq.tsx) · [site/components/Method.module.css](site/components/Method.module.css) · [site/components/Results.module.css](site/components/Results.module.css)
