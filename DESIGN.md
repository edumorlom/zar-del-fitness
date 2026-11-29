---
name: Zar del Fitness
description: Referencia CSS de componentes, geometría y estados para la web y el portal.
colors:
  black: "#10100f"
  ink: "#191917"
  ink-2: "#22221f"
  white: "#f5f2ea"
  muted: "#b8b6ae"
  gold: "#bcaa76"
  gold-light: "#dfbd6a"
  gold-pale: "#f3e3ad"
  silver: "#dedbd3"
  muted-2: "#a39f94"
  line-gold: "#726546"
  line: "#3d3c37"
  control-line: "#79776e"
  success: "#94bd96"
  warning: "#edc46f"
  danger: "#ff9b8b"
typography:
  display:
    fontFamily: "Anton, Impact, sans-serif"
    fontSize: "clamp(3.9rem, 7.9vw, 7.9rem)"
    fontWeight: 400
    lineHeight: 0.97
    letterSpacing: "-0.025em"
  accent:
    fontFamily: "Instrument Serif, Times New Roman, serif"
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: 1.6
  label:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 700
    letterSpacing: "0.09em"
rounded:
  control: "6px"
  panel: "12px"
  capsule: "999px"
  circle: "50%"
spacing:
  gutter: "clamp(16px, 4vw, 48px)"
  section: "clamp(64px, 8vw, 116px)"
components:
  button-primary:
    backgroundColor: "{colors.gold-light}"
    textColor: "{colors.black}"
    rounded: "{rounded.control}"
    padding: "11px 18px"
  button-primary-hover:
    backgroundColor: "{colors.gold-pale}"
  button-ghost:
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
  button-outline:
    textColor: "{colors.gold-light}"
    rounded: "{rounded.control}"
  button-danger:
    textColor: "{colors.danger}"
    rounded: "{rounded.control}"
  field:
    backgroundColor: "{colors.ink-2}"
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
  panel:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.panel}"
---

# Zar del Fitness · Lenguaje de diseño CSS

## Overview

Manual de interfaz para diseñar e implementar componentes de la web y del portal. El muestrario utiliza las hojas de estilo del proyecto. Los datos que aparecen en los controles son ejemplos. [Ver el muestrario](docs/lenguaje-de-diseno.html) · [Descargar el PDF](docs/lenguaje-de-diseno.pdf)

## Colors

### Color y contraste

Usá carbón para el lienzo, tinta para los paneles y marfil para leer. El dorado guía la acción principal. La diferencia entre dos superficies también debe verse en sus bordes.

- **Lectura.** Marfil sobre carbón alcanza 17,02 a 1. El gris de apoyo sobre tinta alcanza 8,67 a 1.
- **Acción.** Texto carbón sobre miel alcanza 10,54 a 1. En hover, la miel pasa a dorado pálido.
- **Bordes.** La línea estructural separa filas. El borde de control contra tinta elevada alcanza 3,55 a 1 e identifica los campos.

| Uso | Token | Valor |
| --- | --- | --- |
| Carbón | `--black` | `#10100F` |
| Tinta | `--ink` | `#191917` |
| Tinta elevada | `--ink-2` | `#22221F` |
| Marfil | `--white` | `#F5F2EA` |
| Texto de apoyo | `--muted` | `#B8B6AE` |
| Miel | `--gold-light` | `#DFBD6A` |
| Línea | `--line` | `#3D3C37` |
| Borde de control | `--control-line` | `#79776E` |

```css
background: var(--ink);
color: var(--white);
border: 1px solid var(--line);
```

[globals.css](site/app/globals.css) · [base.css](site/portal/styles/base.css)

## Typography

### Escala tipográfica

Anton lleva el titular y los indicadores grandes. Instrument Serif se usa en cursiva para un acento corto. Manrope sostiene el texto operativo, los importes y las etiquetas.

- **Titular de sección.** Anton 400. La clase .h2 va de 2,6 a 5,2 rem, con interlínea 0,95.
- **Lectura.** Manrope a 16 px e interlínea 1,6 en el cuerpo. La etiqueta usa 0,78 rem, peso 700 y espaciado de 0,09 em.
- **Números.** Usá cifras tabulares en precios, tablas e indicadores. Mantené las unidades junto al valor.

```css
.h2 {
  font-size: clamp(2.6rem, 5.3vw, 5.2rem);
  line-height: .95;
}
.table { font-variant-numeric: tabular-nums; }
```

[globals.css](site/app/globals.css) · [base.css](site/portal/styles/base.css) · [tables-and-forms.css](site/portal/styles/tables-and-forms.css)

## Layout

### Espacio y retícula

La web deja aire entre secciones. El portal usa una retícula más densa para comparar valores y completar tareas. El ancho disponible determina cuántas columnas entran.

- **Contenedor.** Máximo 1320 px, centrado. El margen interior va de 16 a 48 px. La sección pública usa de 64 a 116 px de relleno vertical.
- **Planes.** Cuatro columnas con 20 px de separación. Hasta 1240 px pasan a dos con 24 px, y hasta 700 px se apilan en una.
- **Indicadores.** La retícula .kpis usa 16 px de separación y tres columnas. Pasa a dos hasta 1100 px y a una hasta 560 px. .kpis--4 es una variante específica.

```css
--container: 1320px;
--gutter: clamp(16px, 4vw, 48px);
.section {
  padding-block: clamp(64px, 8vw, 116px);
}
```

[globals.css](site/app/globals.css) · [Programs.module.css](site/components/Programs.module.css) · [staff.css](site/portal/styles/staff.css)

## Elevation & Depth

La tarjeta usa fondo tinta y borde estructural de 1 px. Reservá la superposición para cambios de contexto. El diálogo oscurece el fondo y lo difumina para que la pregunta y las acciones queden en primer plano.

## Shapes

### Radios y contornos

Elegí la forma según el componente. Un botón rectangular, una pestaña de medición y una acción de ícono usan geometrías distintas aunque compartan el mismo color.

- **6 px · Control.** Botones de texto, campos, enlaces del menú lateral y etiquetas de estado. Token --control-radius.
- **12 px · Panel.** Tarjetas de planes, paneles de datos y diálogos que componen .card. Token --radius.
- **999 px y 50 %.** Las fechas, horarios y pestañas usan cápsulas. Un botón de ícono cuadrado usa 50 % para formar un círculo.

```css
--control-radius: 6px;
--radius: 12px;
.slot      { border-radius: 999px; }
.icon-btn  { border-radius: 50%; }
```

[globals.css](site/app/globals.css) · [base.css](site/portal/styles/base.css) · [appointments.css](site/portal/styles/appointments.css) · [member.css](site/portal/styles/member.css)

## Components

### Anatomía del botón

La clase .btn define la geometría para todas las variantes. Al pasar el diseño a desarrollo, entregá radio, altura mínima, relleno vertical y horizontal, separación y alineación.

- **Caja.** Altura mínima de 44 px, radio de 6 px y borde de 1 px. Centrá el contenido en ambos ejes.
- **Tamaños.** Pequeño 8 × 14 px, base 11 × 18 px, grande 13 × 20 px de relleno vertical × horizontal. Los tres conservan el mínimo de 44 px.
- **Contenido.** Manrope 750, interlínea 1,25. Base y grande usan 0,92 rem, pequeño usa 0,84 rem. Separá ícono y texto 0,6 em.

```css
.btn {
  min-height: 44px;
  padding: 11px 18px;
  border: 1px solid transparent;
  border-radius: var(--control-radius);
  gap: .6em;
}
```

[globals.css](site/app/globals.css)

### Jerarquía de acciones

Combiná .btn con una variante y, cuando corresponda, con un tamaño. El relleno miel identifica la acción principal dentro de un grupo.

- **Principal y secundaria.** Usá .btn--gold para continuar o guardar. .btn--ghost acompaña con texto marfil y borde neutro.
- **Contorno.** Usá .btn--outline para una acción con énfasis intermedio. El borde es dorado suave y el texto es miel.
- **Acción destructiva.** El portal tiene .btn--danger con texto y borde coral. Nombrá el objeto de la acción, por ejemplo «Borrar cliente».

```html
<button class="btn btn--gold">Guardar</button>
<button class="btn btn--ghost">Volver</button>
<a class="btn btn--outline" href="#planes">
  Ver planes
</a>
```

[globals.css](site/app/globals.css) · [evolution.css](site/portal/styles/evolution.css)

### Estados de interacción

El color de reposo, el cambio al pasar el puntero y el contorno de teclado tienen funciones distintas. Especificá también qué ve la persona durante un envío.

- **Hover.** Miel pasa a dorado pálido. El secundario suma fondo tinta elevada y borde plata. En contorno y peligro, el relleno toma el color de énfasis.
- **Foco de teclado.** El contorno general mide 2 px, con 3 px de separación. Para campos enfocados, la separación es de 2 px.
- **Envío.** El formulario deshabilita el botón pendiente. El CSS del portal aplica opacidad 0,6 y cursor de progreso. La transición base de color dura 160 ms.

```css
:focus-visible {
  outline: 2px solid var(--gold-light);
  outline-offset: 3px;
}
button:disabled { opacity: .6; cursor: progress; }
```

[globals.css](site/app/globals.css) · [tables-and-forms.css](site/portal/styles/tables-and-forms.css) · [Form.tsx](site/portal/components/Form.tsx)

### Campos y filtros

La etiqueta permanece visible al escribir. Colocá la unidad en su nombre y dejá el formato de ejemplo dentro del campo. La ayuda debe seguir siendo legible cuando hay un valor.

- **Campo de ficha.** Altura mínima de 48 px, relleno horizontal de 16 px, radio de 6 px y texto de 1 rem.
- **Filtro de lista.** Los filtros .filters__search y .filters select usan 44 px como mínimo. Comparten el fondo y el borde del formulario.
- **Foco y error.** El campo enfocado suma borde miel, contorno de 2 px y separación de 2 px. El mensaje de error usa texto coral y explica qué corregir.

```html
<label class="field">
  <span class="field__label">Peso (kg)</span>
  <input name="peso" inputmode="decimal"
         placeholder="75,4">
</label>
```

[tables-and-forms.css](site/portal/styles/tables-and-forms.css) · [staff.css](site/portal/styles/staff.css) · [responsive.css](site/portal/styles/responsive.css)

### Navegación y selección

La ubicación actual y la medida seleccionada deben seguir visibles después de mover el puntero. Reservá el foco para señalar dónde está el teclado.

- **Menú lateral.** .side__link usa radio de 6 px y relleno de 11 × 14 px. La página actual lleva aria-current="page".
- **Mediciones.** Las pestañas usan cápsulas, 36 px de alto mínimo y 4 px entre opciones. La activa usa miel con texto carbón y aria-selected="true".
- **Agenda.** Cada fecha tiene al menos 44 px de alto, con 8 px entre opciones. La elegida lleva aria-current="date" y un borde dorado.

```css
.side__link[aria-current="page"]
.evo__tab[aria-selected="true"]
.days__chip[aria-current="date"]
```

[staff.css](site/portal/styles/staff.css) · [evolution.css](site/portal/styles/evolution.css) · [appointments.css](site/portal/styles/appointments.css)

### Tarjetas e indicadores

Una superficie tinta y una línea de 1 px agrupan los datos. Dentro de un indicador, la etiqueta identifica la medida, la cifra lleva el peso visual y la nota precisa el período.

- **Panel.** .card usa tinta, borde estructural de 1 px y radio de 12 px. El componente interno define el relleno.
- **Indicador.** .kpi usa 22 × 24 px de relleno en escritorio y 4 px entre elementos. La cifra principal usa Anton y números tabulares.
- **Plan.** La tarjeta conserva nombre, importe, moneda y período. La destacada cambia el borde a dorado. El importe del botón se separa con una regla de 1 px.

```css
.card {
  background: var(--ink);
  border: 1px solid var(--line);
  border-radius: var(--radius);
}
```

[base.css](site/portal/styles/base.css) · [staff.css](site/portal/styles/staff.css) · [Programs.module.css](site/components/Programs.module.css) · [globals.css](site/app/globals.css)

### Tablas y estados

En una ficha o un listado, la alineación ayuda a comparar. El texto del estado acompaña al color para que se entienda qué requiere atención.

- **Tabla.** .table usa cifras tabulares y bordes colapsados. Las celdas tienen 16 × 20 px de relleno. Usá .right para alinear cifras a la derecha.
- **Celular.** En tablas estándar, el relleno baja a 14 px hasta 760 px. La tabla se desplaza dentro de .table-wrap.
- **Estados.** El salvia acompaña «Al día», el ámbar «Por vencer» y el coral «Atrasado». Un punto de 8 px acompaña al nombre. Una etiqueta .chip usa radio de 6 px.

```html
<span class="st-dot st--por-vencer"
      aria-hidden="true"></span>
<span>Por vencer</span>
```

[tables-and-forms.css](site/portal/styles/tables-and-forms.css) · [staff.css](site/portal/styles/staff.css) · [responsive.css](site/portal/styles/responsive.css)

### Diálogos y acciones críticas

La pregunta nombra la operación y el texto identifica el registro. Separá la acción que confirma del control para volver. El foco debe quedar dentro del diálogo mientras está abierto.

- **Geometría.** .ask.card mide hasta 460 px de ancho y conserva 16 px por lado en pantallas angostas. Tiene 28 px de relleno y 12 px de radio.
- **Acciones.** .ask__actions deja 10 px entre botones y 24 px respecto del texto. El componente Ask usa una confirmación miel y una salida secundaria.
- **Fondo.** El backdrop usa negro con 80 % de opacidad y blur de 4 px. Usá el diálogo nativo y asociá su título con aria-labelledby.

```css
.ask {
  width: min(460px, calc(100vw - 32px));
  margin: auto;
  padding: 28px;
}
```

[photos-and-dialogs.css](site/portal/styles/photos-and-dialogs.css) · [Form.tsx](site/portal/components/Form.tsx) · [base.css](site/portal/styles/base.css)

### Marca y composición

El logotipo y el arte tipográfico de los planes identifican la marca. Los controles alrededor conservan las mismas reglas de tamaño, foco y radio que en el portal.

- **Identidad.** Tomá el logotipo del archivo de la marca y el arte del componente ProgramArt. Conservá las proporciones de los originales.
- **Oferta.** Poné modalidad, nombre e importe en ese orden. Usá un título corto y mantené la moneda junto a la cifra.
- **Botón con precio.** Combiná .btn--gold y .btn--lg. .btn__price agrega una regla vertical y 0,65 em de relleno al inicio del precio.

```html
<a class="btn btn--gold btn--lg" href="#planes">
  Empezar el reto
  <span class="btn__price">$100.000</span>
</a>
```

[globals.css](site/app/globals.css) · [Programs.module.css](site/components/Programs.module.css) · [ProgramArt.tsx](site/components/ProgramArt.tsx)

## Do's and Don'ts

### Del diseño al CSS

Entregá cada variante con su clase y sus medidas. Una pantalla terminada incluye el comportamiento del componente en distintos anchos y con teclado.

- **Medidas.** Anotá el token del radio, el alto mínimo, el relleno vertical y horizontal, el espacio interno y el borde. Conservá la diferencia entre controles de 44 px y campos de 48 px.
- **Interacción.** Probá reposo, hover, foco, selección y envío cuando correspondan. Comprobá que Tab alcance los controles, el indicador sea visible y los errores se entiendan por escrito.
- **Adaptación.** Revisá el texto en español e inglés a 320 y 390 px, y la composición en escritorio. Con movimiento reducido, los valores y las acciones deben leerse desde el inicio.

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    transition-duration: .001ms !important;
    animation-duration: .001ms !important;
    animation-iteration-count: 1 !important;
  }
}
```

[globals.css](site/app/globals.css) · [tables-and-forms.css](site/portal/styles/tables-and-forms.css) · [responsive.css](site/portal/styles/responsive.css)
