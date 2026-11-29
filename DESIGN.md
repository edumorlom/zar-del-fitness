---
name: Zar del Fitness
description: The visual language of Ronald Medina’s public site, member portal and staff workspace.
colors:
  black: "#10100f"
  ink: "#191917"
  ink-2: "#232320"
  ink-3: "#31312c"
  white: "#f5f2eb"
  silver: "#dcdcdc"
  muted: "#b6b3aa"
  muted-2: "#a39f94"
  gold: "#b39e70"
  gold-bright: "#d6a61d"
  gold-light: "#dec184"
  gold-pale: "#efdbac"
  line: "#383833"
  line-gold: "#766544"
  control-edge: "#777568"
  selected: "#302c22"
  positive: "#95c7a5"
  warning: "#e5b76b"
  danger: "#f3a193"
typography:
  display:
    fontFamily: "Anton, Impact, sans-serif"
    fontSize: "clamp(4.1rem, 7.4vw, 6rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Anton, Impact, sans-serif"
    fontSize: "clamp(2.5rem, 5.5vw, 5rem)"
    fontWeight: 400
    lineHeight: 0.95
  accent:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontWeight: 400
    letterSpacing: "-0.01em"
  staff-title:
    fontFamily: "Anton, Impact, sans-serif"
    fontSize: "clamp(2.2rem, 5vw, 3.6rem)"
    fontWeight: 400
    lineHeight: 0.95
  body:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.6
  article:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "1.1rem"
    fontWeight: 400
    lineHeight: 1.75
  label:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    letterSpacing: "0.01em"
  button:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 700
    lineHeight: 1.3
rounded:
  control: "6px"
  panel: "12px"
  pill: "999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
components:
  button-primary:
    backgroundColor: "{colors.gold-light}"
    textColor: "{colors.black}"
    rounded: "{rounded.control}"
    typography: "{typography.button}"
    padding: "10px 18px"
  button-primary-hover:
    backgroundColor: "{colors.gold-pale}"
  button-primary-active:
    backgroundColor: "{colors.gold}"
  button-outline:
    textColor: "{colors.white}"
    rounded: "{rounded.control}"
    typography: "{typography.button}"
    padding: "10px 18px"
  button-danger:
    textColor: "{colors.danger}"
    rounded: "{rounded.control}"
    typography: "{typography.button}"
    padding: "10px 18px"
  input:
    backgroundColor: "{colors.ink-2}"
    textColor: "{colors.white}"
    typography: "{typography.body}"
    rounded: "{rounded.control}"
    padding: "0px 16px"
  nav-current:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.gold-light}"
    rounded: "{rounded.control}"
    padding: "11px 14px"
  plan-label:
    backgroundColor: "{colors.selected}"
    textColor: "{colors.gold-light}"
    rounded: "{rounded.pill}"
    padding: "0.5em 1em"
  panel:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.panel}"
    padding: "22px 24px"
  plan-row:
    textColor: "{colors.silver}"
    padding: "clamp(24px, 3vw, 40px) 0"
---

# Zar del Fitness

## Overview

**Creative North Star** · *The 25-day challenge*

Ronald Medina’s portrait sits beside the invitation to train. His name and role appear beneath the photograph. The condensed heading gives the challenge its scale, and the brass italic gives “25 días” its own voice.

Members bring a different question to the same brand. When is my next control? A date, a short status and the action sit together. Staff need to compare records quickly, so rows, column labels and aligned figures carry more of the page. The shared palette, typefaces and controls connect all three settings.

**Key characteristics**

- Warm black grounds the page. Chalk carries headings and brass picks out a phrase, an action or a selection.
- Real photographs identify the coach and show training results. Captions stay beside the image they describe.
- Fine rules separate things people compare. Enclosed panels group things people do together.

The shared values come from the global stylesheet and the three bundled typefaces. [Global styles](site/app/globals.css) · [Fonts](site/lib/fonts.ts)

## Colors

| Role | Application |
| --- | --- |
| Warm black, ink and raised ink | Use black for the page, ink for an enclosed panel and the lighter field surface for editable controls. |
| Chalk, silver and muted text | Chalk names the subject. Silver supports extended reading. Muted text carries dates, descriptions and other context. The secondary muted tone remains legible in placeholders. |
| Brass | Light brass fills a primary action, marks a selected option and colors a short italic accent. Hover lightens the fill and pressing it deepens the fill. |
| Bright gold | Use the brighter original gold on a chart trace, its points and browser text selection. |
| Dividers and control edges | Use the subtle line between records and the stronger edge around an editable field or outlined button. |
| Status | Pair sage with “Al día”, amber with “Por vencer” and coral with overdue or destructive states. Keep the status in text. |

**The keyboard focus rule.** The visible keyboard outline is 2px brass. Buttons use a 3px offset. Standard form fields use 2px. The stronger field edge has 3.40:1 contrast against the field surface, and dark text on a brass action has 10.94:1 contrast.

## Typography

Anton at weight 400 carries short uppercase headings. Instrument Serif italic at 400 gives one meaningful phrase a different cadence. Keep the italic phrase in its natural case and preserve accents in both languages. In a portal greeting, the member’s name can take that accent. Manrope handles instructions, actions, navigation and values.

| Use | Treatment |
| --- | --- |
| Campaign title | Up to 6rem on a wide screen. At 700px and below it scales from 3.2rem to 4.5rem and the translated words can wrap naturally. |
| Public section or staff page | Public headings scale up to 5rem. Staff page titles stop at 3.6rem to leave room for the task and its actions. |
| Article | Manrope at 1.1rem with a 1.75 line height, in a reading column up to 760px wide. |
| Form and table | Use Manrope for field labels, dates and column headings. Use tabular figures when people compare prices, weights or measurements. Keep units with values. |

## Layout

The shared container stops at 1320px with side gutters from 16px to 56px. Use 4px or 8px between closely related details, 16px between controls and 24px or 32px between groups. Public sections have 56–104px of vertical space.

| Surface | Composition and responsive behavior |
| --- | --- |
| Home and programs | Pair the invitation with a captioned portrait. A short price index links to each full plan. At 760px and below each comparison row stacks, with its price and action together. |
| Blog, podcasts and legal | Keep breadcrumbs, title, author or date, and reading text on a consistent left edge. Give the cover its own wider measure where the image benefits from it. |
| Member portal | Lead with the member’s greeting, current facts and next action. The coach column joins the main stack at 920px. On the sign-in page the form stays first and the accompanying portrait drops out at 760px. |
| Staff portal | Keep filters and actions near the page title. The 248px navigation rail gives way to the shared header menu at 900px. A wide table scrolls inside its own region, with its labels and values staying in columns. |

## Elevation & Depth

Use a change in surface tone and one fine rule to give content its place. Price and editorial rows sit directly on the page. An appointment form, chart or payment detail can occupy an ink panel. Dialog backdrops, chart tooltips and the scroll edge of a wide table use depth to explain which surface is in front or which content continues.

## Shapes

Give buttons and editable fields the same 6px corner. A 12px radius groups a panel or frames an image where it is enclosed. The main coach portrait uses a plain rectangular crop with a separate caption. Rounded plan labels and circular avatar initials have specific meanings in the portal.

## Components

- **Actions.** Use a 44px minimum height for standard buttons and 48px for large actions. “Empezar el reto” carries the live price after a fine separator. The nearby “Ver trailer” action uses a small play icon and text. In the portal, “Guardar cambios” uses the same primary treatment.
- **Fields and feedback.** Put the visible label immediately above a 48px field. Keep hints close to the input, and put the result of submission beside the action. Coral identifies error text and the outline of a destructive action such as “Anular”. The sign-in form inherits the same colors and control shape.
- **Navigation.** The public header pairs the existing wordmark with destination links, the language switch and portal entry. The staff menu identifies the current destination with a tinted fill and a programmatic current-page state. Use the same destination names in the mobile menu.
- **Plan comparison.** Each row has a name and modality, a description and inclusions, and an offer. Align price and enrollment on the right on desktop. Keep the tier name visible when several actions say “Inscribirme”.
- **Progress and appointments.** Pair each measurement with its unit. Give chart points a keyboard-accessible detail view and retain the dated table for exact comparison. When a check-in has no date, “A coordinar” and “Lo arreglás con tu coach” explain the next step.
- **Images and motion.** Frame faces inside the crop. Show both halves of each progress photograph in the gallery. Visitors can advance the gallery themselves with buttons or scrolling. Honor reduced motion for scrolling and transitions.

## Do's and Don'ts

- **Do** pair each plan price with its currency and billing period where the plan supplies them.
- **Do** preserve the coach’s name, role and portrait caption in both languages.
- **Do** use the same action verb and control shape when a task moves from desktop to mobile.
- **Don't** crop a result image in a way that removes either half of the comparison.
- **Don't** assign a status through color alone. Name the state in the row or legend.
- **Don't** add a promotional strip to an appointment form or a staff workspace.
