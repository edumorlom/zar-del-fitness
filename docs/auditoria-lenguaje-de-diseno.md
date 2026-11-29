# Auditoría del lenguaje de diseño de Zar del Fitness

29 de noviembre de 2026 · Web pública y componentes del portal

La implementación mantiene la identidad de Zar del Fitness. Los botones principales, las tarjetas, los campos y las grillas reproducen las medidas de la guía. La mayor diferencia aparece al interactuar con la interfaz. Una respuesta cerrada de las preguntas frecuentes sigue disponible en el árbol de accesibilidad y dos grupos de pestañas del portal se manejan de forma distinta al ejemplo del manual. [Guía CSS](../DESIGN.md) · [Muestrario interactivo](lenguaje-de-diseno.html)

## Alcance y método

- **Web pública.** Revisé las 56 páginas de contenido en español e inglés de la compilación local. Incluyen las portadas, los índices, los artículos, los episodios y las páginas legales. Medí cada una en Chrome a 320, 390, 768 y 1440 px, con las fuentes cargadas. En esas 224 combinaciones, el documento entró en el ancho de pantalla y el título principal quedó dentro del área visible horizontalmente.
- **Componentes y estados.** En una muestra de 14 páginas que cubre las plantillas e idiomas, comparé los botones visibles con las medidas de la guía. Probé además el foco, los menús, las preguntas frecuentes y los puntos de cambio de la grilla. En celular emulado, comprobé que el menú responde al toque y que la galería con movimiento reducido se puede recorrer con el dedo.
- **Portal.** Rendericé componentes React del proyecto con su CSS y datos ficticios. Probé indicadores, evolución, pasos de ficha, campos, filtro, tabla y confirmación. La prueba cubre estos componentes. Quedan fuera los recorridos completos con sesión de alumno o del equipo, los pagos y las operaciones que escriben datos.
- **Herramientas.** Usé Impeccable, estilos calculados, eventos de teclado y el árbol de accesibilidad de Chrome. Las medidas se expresan en píxeles CSS. El comportamiento en Safari, un lector de pantalla físico y los tiempos de carga de usuarios reales quedan fuera de este chequeo.

## Hallazgos en orden de prioridad

| Prioridad | Dónde | Qué ocurre | Criterio para darlo por resuelto |
| --- | --- | --- | --- |
| P1 · Accesibilidad | Preguntas frecuentes, ambas portadas | La segunda respuesta cerrada tiene 0 px de alto y el botón anuncia el estado cerrado. Chrome sigue exponiendo el texto completo. Al abrirla, el mismo panel pasa a 77 px a un ancho de 390 px. | En español e inglés, la lectura debe encontrar la respuesta al abrirla y omitirla al cerrarla. Sincronizar la exposición del panel con el estado que ya usa el botón. [Componente](../site/components/Faq.tsx#L40) · [Estilos](../site/components/Faq.module.css#L64) |
| P2 · Teclado | Evolución y pasos de la ficha | En el muestrario, la flecha derecha mueve el foco y la selección. En ambos componentes del portal quedan en la primera opción. Tab y Enter sí permiten cambiar de opción. En Evolución, las cuatro pestañas reciben Tab y ninguna identifica el panel que controla. | Usar una sola parada de Tab por grupo, mover el foco y la selección con las flechas y vincular la pestaña con su panel. Mantener el manejo independiente de las flechas dentro del gráfico. [Muestrario](lenguaje-de-diseno.html#nav) · [Evolución](../site/portal/components/Evolution.tsx#L65) · [Pasos](../site/portal/components/Steps.tsx#L21) |
| P2 · Orientación | Navegación pública de Blog y Podcasts | El enlace de la página actual carece de indicador persistente en ambos idiomas. En Blog, al apartar el puntero, los cuatro enlaces tienen el mismo color, peso y decoración, tanto en escritorio como en el menú móvil. | Marcar el índice actual con `aria-current="page"` y darle una señal visible, por ejemplo un subrayado. En un artículo o episodio, identificar visualmente la sección de origen. [Cabecera](../site/components/Header.tsx#L112) · [Menú móvil](../site/components/Header.tsx#L169) |
| P3 · Botones | «Iniciar sesión» en móvil | En las 56 páginas, el relleno a 320 y 390 px mide 8,96 × 12,8 px y el texto 12,8 px. El botón pequeño de la guía usa 8 × 14 px y texto de 13,44 px. Conserva los 44 px de alto mínimo y el radio de 6 px. | Probar el tamaño compartido a 320 px en ambos idiomas. Si hace falta conservar la variante compacta para que entre la cabecera, especificarla en la guía. [Regla móvil](../site/components/Header.module.css#L328) |
| P3 · Diálogos | Margen lateral de confirmación en móvil | La guía especifica 16 px por lado. Chrome deja 19 px porque el diálogo nativo limita su ancho. A 320 px mide 282 px y a 390 px mide 352 px. Al desactivar ese límite en el inspector, recupera los 288 px previstos a 320 px. | Aplicar el ancho documentado también al diálogo abierto o describir el margen como un mínimo. El radio, el relleno y el comportamiento del foco ya coinciden. [Regla del diálogo](../site/portal/styles/photos-and-dialogs.css#L82) |
| P3 · Rendimiento | Titulares de la portada | Con movimiento reducido, 22 fragmentos de titular conservan `will-change: transform` aunque el efecto de entrada está desactivado. La medición identifica una indicación de optimización permanente. El costo en tiempo de renderizado queda sin cuantificar. | Limitar la indicación a las líneas que van a animarse y retirarla al terminar. Comprobar que con movimiento reducido el texto sigue visible desde el inicio. [Estilos de los titulares](../site/app/globals.css#L237) |

## Qué coincide con el manual

| Elemento | Resultado observado |
| --- | --- |
| Botón principal de portada | Fondo miel `#dfbd6a`, texto carbón `#10100f` y fondo `#f3e3ad` al pasar el puntero. Radio de 6 px. Al enfocarlo con teclado aparece el contorno de 2 px a 3 px del borde. |
| Tipografía y precios | El titular de portada usa Anton 400. El botón usa Manrope 750. Su importe mantiene las cifras tabulares y la separación visual del texto. |
| Planes | Una columna a 700 px, dos a 701 y 1240 px, cuatro a 1241 px. La separación cambia de 24 a 20 px al pasar a cuatro columnas. |
| Indicadores del portal | Una columna a 560 px, dos a 561 y 1100 px, tres a 1101 px. La separación se mantiene en 16 px. La tarjeta usa radio de 12 px y borde de 1 px. |
| Campos, filtros y tabla | El campo de fecha mide 48 px, el filtro de planes 44 px y ambos tienen radio de 6 px. El foco del campo mide 2 px con 2 px de separación. La tabla usa cifras tabulares y relleno de 16 × 20 px en escritorio. |
| Diálogo y menú | Al abrir la confirmación, el foco entra en el diálogo. Escape lo cierra y devuelve el foco al botón que lo abrió. El menú móvil también devuelve el foco a su botón al cerrarlo con Escape. |

## Lectura de Impeccable

| Dimensión | Puntos | Evidencia principal |
| --- | --- | --- |
| Accesibilidad | 2/4 | Foco visible y diálogos manejables. El acordeón y las pestañas necesitan ajustes. |
| Rendimiento | 3/4 | La galería difiere la carga de fotos. Los titulares mantienen una indicación de optimización con el movimiento reducido. |
| Coherencia visual | 3/4 | Coinciden paleta, superficies y radios. El tamaño compacto de ingreso carece de especificación. |
| Adaptación a pantalla | 3/4 | Las grillas cambian donde indica la guía. El margen efectivo del diálogo móvil difiere en 3 px por lado. |
| Fidelidad de implementación | 3/4 | Los componentes comparten una base visual. Hay diferencias entre el muestrario y los estados de navegación implementados. |
| **Total** | **14/20** | **Bueno según la rúbrica de Impeccable, dentro del alcance probado.** |

El detector estático devolvió cero alertas en los componentes y estilos analizados. En la portada móvil señaló cuatro etiquetas sobre titulares («Programas», «Cómo funciona», «Horarios y ubicación» y «Trayectoria»). La guía contempla esa etiqueta y su tipografía. Se registran como observación editorial, fuera del recuento de seis hallazgos.

## Orden de trabajo

1. Resolver la lectura del acordeón y el teclado de las pestañas con `$impeccable harden`. Repetir las pruebas de cierre, apertura y flechas.
2. Identificar la sección actual en la navegación pública y acordar la variante de ingreso y el margen del diálogo con `$impeccable adapt`.
3. Acotar `will-change` con `$impeccable optimize`. Repetir el chequeo a 320 y 390 px y cerrar los detalles visuales con `$impeccable polish`.
