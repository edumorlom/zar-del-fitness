# Decisiones del refactor

Revisión del sitio y del portal a partir de `a443598`. La verificación inicial pasó ESLint, las 50 pruebas y el build de producción.

## Sitio público

- Hacer que las direcciones públicas y la navegación localizada tengan dueños explícitos.
  - `lib/content.ts`, `lib/seo.ts`, `app/sitemap.ts` y las páginas vuelven a armar las rutas bilingües. Pedir la URL del sitio desde el proxy también importa la lectura del contenido legal.
  - `components/PageShell.tsx` y `portal/components/SiteHeader.tsx` reconstruyen las opciones del mismo encabezado.
  - `lib/blog.ts`, `lib/legal.ts` y el sitemap conocen por separado la estructura de carpetas de Markdown.
- Mantener cada oferta, horario y foto junto con los datos que permiten mostrarla.
  - En `lib/content.ts` y los componentes de venta, cambiar una oferta requiere cambiar por separado sus precios y enlaces. SEO vuelve a traducir los días de apertura.
  - Entradas de blog, equipo y galería tienen mecanismos distintos para saber las dimensiones que el procesador de imágenes ya conoce. La prensa selecciona un premio comparando su etiqueta traducible.
- Compartir la estructura de las colecciones, sus enlaces y sus migas de pan.
  - Los índices de blog y podcasts y los datos estructurados reproducen la misma jerarquía. `PageHero` tiene opciones sin consumidores.
- Vincular las animaciones a su finalización y al ciclo de vida de la página.
  - `RootShell` y `MotionProvider` se pasan el ancla mediante una variable global y un retraso. `Reveals` replica en JavaScript duraciones definidas en CSS. El encabezado compensa liberaciones duplicadas del bloqueo de scroll.

## Portal

- Concentrar los cambios de estado de un turno y su próximo control en transacciones.
  - `turnos.ts`, `agenda-actions.ts`, `data.ts` y los recordatorios repiten qué turnos están vigentes. La comprobación de turno único ocurre fuera de la transacción de reserva.
  - La agenda y el cliente guardan cambios relacionados con consultas independientes. El portal traduce errores comparando la frase en castellano y Digui repite el plazo de reserva.
- Compartir el calendario de negocio y las definiciones de comidas y medidas.
  - Los recordatorios dependen de pagos para sumar meses, y pagos depende de clientes para restar fechas. Agenda, turnos y formatos reconstruyen el día argentino.
  - Las proyecciones de evaluaciones, los formularios, los correos y las lecturas de dietas enumeran las mismas columnas. `actions.ts` contiene operaciones independientes de clientes, fotos y evaluaciones. `Form` conoce el campo de aviso de una única acción.
- Dar a pagos la responsabilidad de iniciar el checkout e interpretar los estados del proveedor.
  - `payment-actions.ts` crea filas y preferencias por separado. El regreso, la lista de pagos y `mcp.ts` interpretan por su cuenta los identificadores o estados de Mercado Pago.
- Usar los mismos valores admitidos en las reglas y las restricciones de la base.
  - `migrate.ts` repite listas de roles, consentimientos, estados de turnos y medios y estados de pago. Se conservan las migraciones para bases existentes.
- Guardar cada decisión de consentimiento con el estado vigente del cliente.
  - `consent-actions.ts` lee las respuestas varias veces, y la pantalla repite las condiciones de aceptación y retirada. Dos envíos simultáneos pueden decidir sobre la misma respuesta anterior.
  - La vinculación inicial de una identidad de Clerk también necesita conservar la condición de cuenta disponible al escribir.
- Reunir la selección de destinatarios y regular las tandas de Resend al enviar cada intento.
  - La pantalla y la acción de broadcast duplican grupos, filtros y permisos. Los recordatorios y el broadcast implementan las pausas por separado y un intento fallido puede saltarse la pausa. La plantilla HTML conoce el transporte.
- Dejar que el módulo de idioma resuelva el idioma del portal para la lectura y el cambio de cookie.
  - La ruta de cambio y `portal/lib/lang.ts` repiten el mismo valor por defecto.

## Integraciones y enrutamiento

- Separar las reglas históricas de las URL públicas de la sesión del portal y del pase del chat.
  - `proxy.ts` mezcla redirecciones de WordPress, despacho por sesión y emisión de cookies de Digui. El cliente de analítica reconoce las rutas del portal con una segunda expresión regular.
  - Los encabezados reenviados se interpretan dos veces en las instrucciones de Digui y hay dos funciones distintas llamadas `hostOf`.
- Mantener el estado de Clerk, la identidad de Digui y la sesión de analítica con sus respectivas integraciones.
  - El menú lee cookies de Clerk desde `digui-cookie.ts`. Los dos puntos de salida duplican el cierre de sesión y el reinicio de PostHog. Los componentes de PostHog se importan a través del componente que espera al chat.
  - `DiguiIdentify.tsx` consulta el objeto global cada 300 ms incluso cuando falla la descarga y puede enviar dos veces la misma identidad. El script ya tiene un evento de carga.
- Identificar al cliente y aplicar el contrato de las herramientas en el adaptador MCP.
  - Cada herramienta de cliente llama a `who` a mano. Las consultas por teléfono y por identificador están en el servicio de turnos incluso para pagos, dietas y evaluaciones.
  - `mcp.ts` y la ruta de instrucciones enumeran las herramientas y los límites de reservas por separado. El adaptador toma la dirección del sitio del diseño de correos.
- Mantener en el arranque del servidor únicamente la secuencia que debe ejecutar Next.
  - `instrumentation.ts` construye el exportador de logs y conserva un listener de salida incluso cuando no se configuró el servicio.

## Casos que representan requisitos

- Mantener las redirecciones históricas, las respuestas 410, los archivos privados del portal con extensión y las imágenes de metadatos de Next. Conservar las variantes de teléfono y cookies de Clerk que ya usan clientes.
- El chat necesita el dominio autorizado por Digui, una sesión de navegación para invitados y una identidad de cliente verificada por separado. Una caída de Clerk o de la base permite seguir usando el sitio público.
- La disponibilidad depende del día local, el cupo, la anticipación, los turnos activos y la respuesta disponible de Google Calendar. Confirmar un pedido existente y crear uno nuevo tienen condiciones diferentes.
- Conservar fechas sin hora de Postgres, archivos heredados, filas históricas, permisos por rol, consentimiento por versión legal y la idempotencia al acreditar o devolver un pago.
- La cuota de Resend, el horario de los recordatorios, la carga diferida, las preferencias de movimiento, las imágenes de correo para clientes en modo oscuro y los respaldos cuando faltan Git o datos externos tienen causas fuera del código.

## Estilos del portal

- Dividir la hoja global siguiendo los grupos de componentes que ya muestra su estructura y conservar el orden de la cascada.
  - Las reglas de ingreso, progreso, administración, agenda, fotos y consentimiento se editaban en `app/(portal)/portal.css`, con 2.769 líneas. Un selector para `.row-link` había quedado sin consumidores.

## Hallazgos de la segunda revisión

- Adquirir los bloqueos que necesita cada escritura en un orden consistente.
  - Dos pagos en efectivo simultáneos tomaban bloqueos por clave foránea y luego intentaban promoverlos en la misma fila del cliente. La acreditación ahora bloquea la actualización del vencimiento sin bloquear las referencias a la clave.
  - Guardar una dieta bloqueaba la evaluación antes que la dieta. Al vaciarla, la eliminación independiente podía invertir ese orden. Ambas operaciones ahora empiezan por la evaluación.
  - La notificación y el retorno del checkout podían observar dos estados del mismo cargo y aplicarlos en orden inverso. La consulta al proveedor y su aplicación se serializan por cargo. El pedido al proveedor tiene un plazo máximo.
- Mantener juntas la pertenencia de una foto, su formato y su límite de subida.
  - Reemplazar el objeto de perfil antes de confirmar la ficha podía cambiar la foto anterior aunque la escritura fallara. Los archivos nuevos llevan claves independientes. El portal comprueba su vínculo vigente y limpia la subida fallida. Las referencias históricas siguen funcionando.
  - La configuración del formulario y la validación de la foto tenían límites relacionados escritos por separado. `photo-file.ts` define el tamaño admitido y Next reserva además espacio para los demás campos.
- Usar el mismo día válido y el mismo huso horario al mostrar, filtrar y guardar fechas.
  - Digui comprobaba que una fecha existiera, pero algunos formularios aceptaban días que sólo tenían la forma correcta. El horario de Buenos Aires ahora sale de la configuración del gimnasio para el sitio y el portal.
  - El marcador de apertura y su texto consultaban relojes independientes. Las clases de animación del sitio duplicaban fotogramas por el alcance local de los módulos CSS.
- Publicar el contenido y las imágenes que realmente consume el servidor standalone.
  - El servidor en el checkout encontraba los Markdown del directorio padre. Al separar las dependencias, la verificación del artefacto reveló que necesitaban inclusión explícita. El paquete contiene 32 notas, cuatro documentos legales y los recursos necesarios para las imágenes de redes.
- Compartir los datos entre sus canales de salida y limitar cada consulta a lo que devuelve.
  - La dirección del gimnasio y el precio formateado se reconstruían en páginas, correos, Digui y `llms.txt`. La documentación de Digui ahora usa las descripciones registradas en el catálogo. La consulta de evaluaciones devuelve la cantidad solicitada y el total sin traer el historial entero a la aplicación.
- Comprobar los resultados que reciben el cliente y los proveedores.
  - Se distribuyeron las pruebas de fechas, medidas y estadísticas que estaban en `access.test.ts`. Los correos se verifican por texto visible, enlaces, archivos y escape de datos. Se conservaron ejemplos de referencia de firmas externas y se añadieron casos de consentimiento y estados de pago. Las pruebas de ordenamiento concurrente se ejecutaron contra PostgreSQL local.

## Verificación al cierre

- `cd site && npm run check` pasó ESLint, 51 pruebas y el build de producción con TypeScript. Quedaron cinco avisos de ESLint por imágenes privadas del portal. El build final reintentó tres rutas de metadatos por tiempo de espera, completó las 135 salidas estáticas y terminó sin advertencias de trazado de archivos.
- Se armó el paquete con `scripts/deploy-bundle.sh`, se descomprimió fuera del repositorio y se arrancó su `server.js`. Se compararon 61 respuestas con el punto de partida. Coincidieron estados HTTP, texto, enlaces, metadatos públicos, JSON-LD, sitemap, robots y el contenido bilingüe de `llms.txt`. Las diferencias esperadas fueron la guía MCP generada y los hashes de compilación en las URL de las imágenes de redes.
- Las diez herramientas MCP registradas se ejecutaron sobre datos de prueba por HTTP. Se verificaron, entre otras cosas, el límite del historial, las comidas y el ciclo de pedir, mover y cancelar un turno. También se comprobaron redirecciones antiguas, páginas 410 y la emisión y reutilización de la sesión anónima del chat.
- PostgreSQL local permitió verificar migraciones repetidas sobre datos existentes, cupos concurrentes, consistencia del próximo control, consentimientos simultáneos, pagos, devoluciones y orden de bloqueo de las dietas. Se usaron respuestas simuladas para los proveedores.
- En Chrome se probaron el menú móvil, la devolución de foco, los enlaces a secciones, el historial del modal de podcasts y las imágenes Open Graph de ambos idiomas. El enlace directo con movimiento reducido reveló que un refresco de layout podía interrumpir el desplazamiento nativo animado. Ahora el salto es inmediato cuando el usuario pide movimiento reducido.
- Una revisión del grafo de imports del sitio y el portal no encontró ciclos. Se comparó con PostCSS el orden, los selectores, las condiciones y los valores de las 1.512 declaraciones conservadas del portal.

## Integración con main

El cambio de agenda de `2b6cd81` se integró en la transacción de turnos. El cliente puede pedir o mover su control dentro de la ventana de reserva. El coach mantiene los tramos de los viernes. El administrador puede mover un turno a cualquier minuto futuro con 30 minutos libres en la agenda y Google Calendar. Una reserva que cruza la medianoche bloquea ambas fechas y consume el cupo de la fecha de inicio. Confirmar un pedido existente conserva su lugar.
