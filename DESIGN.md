# Zar del Fitness · Web design language

[Illustrated edition](docs/design/Zar-del-Fitness-Design-Language.pdf) · [Español](DESIGN.es.md) · December 2, 2026

The public site, member portal and email share black surfaces, metallic gold accents and a three-family type system. This guide describes the published website. Desktop examples were captured at 1440 × 900 and phone examples at 375 × 812.

## The foundations

### The invitation and the identity

A visitor meets the 25-day challenge and the coach in the same frame. The duration is the first gold phrase on the page. Ronald’s portrait gives the offer a recognizable face.

**Read the opening in order.** Local training headline, challenge name, community hashtag, explanation, enrollment. The price belongs inside the enrollment action.

**Keep the identity visible.** The wordmark identifies the site in the header. The arch frames the hero photograph, and the circular 25-day seal overlaps its lower edge.

**Move from interest to evidence.** The introduction leads into Ronald’s biography, program choices, the method and actual client transformations.

[site/components/HomePage.tsx](site/components/HomePage.tsx) · [site/components/Hero.tsx](site/components/Hero.tsx)

### Black, silver and gold

Black gives photography and gold room to stand out. The neutral steps separate page, panel and field. Use the text colors for headings, reading copy and supporting details.

| Token | Value |
| --- | --- |
| `--black` | `#000000` |
| `--ink` | `#131313` |
| `--ink-2` | `#1b1b1b` |
| `--ink-3` | `#242424` |
| `--gold` | `#988858` |
| `--gold-deep` | `#a7892f` |
| `--gold-bright` | `#d6a61d` |
| `--gold-light` | `#e7c152` |
| `--gold-pale` | `#f3e3ad` |
| `--silver` | `#dcdcdc` |
| `--white` | `#ffffff` |
| `--muted` | `#a3a3a3` |
| `--muted-2` | `#7a7a7a` |
| `--line` | `rgba(220, 220, 220, 0.12)` |
| `--line-gold` | `rgba(152, 136, 88, 0.35)` |

**Edges.** A neutral divider uses silver at 12% opacity. A gold edge uses the base gold at 35%. Both depend on the surface underneath.

**Fills.** Primary buttons use the shorter 120° gradient from deep gold through light gold to base gold. Their labels are black. The seven-stop 110° gradient is reserved for metallic text and decorative details.

[site/app/globals.css](site/app/globals.css)

### Three typefaces, three jobs

Anton gives the challenge its scale. Instrument Serif italic changes the cadence of a personal line. Manrope carries the information someone needs to choose a plan or use the portal.

**Campaign.** Desktop hero lettering scales from 3.4rem to 9rem at 8.6vw, with a 0.9 line height. The challenge duration shares the display face and takes the gold gradient.

**Section and reading titles.** Section titles use Anton with an optional natural-case italic line. Inside an article, Manrope at 1.1rem and 1.75 line height carries the prose.

**Labels.** Uppercase Manrope with tracking marks categories, navigation and short actions. Longer instructions and descriptions use sentence case.

[site/lib/fonts.ts](site/lib/fonts.ts) · [site/components/Hero.module.css](site/components/Hero.module.css) · [site/components/Article.module.css](site/components/Article.module.css)

### Shapes and actions

The silhouette distinguishes an action from an image, an editable value or a group of related information. The same gold treatment can carry an enrollment verb or a portal submission.

**Primary.** Use the gold pill for the main action. The base button has a 44px minimum height. On narrow screens, allow a longer translated label to wrap with its price.

**Secondary.** Ghost buttons use a translucent surface and neutral border. Outline buttons use a gold border and light-gold text. Media controls add a play symbol.

**Focus.** The shared keyboard outline is 2px light gold with a 3px offset. Portal form fields use a gold border and a 4px translucent ring on focus.

[site/app/globals.css](site/app/globals.css) · [site/portal/styles/tables-and-forms.css](site/portal/styles/tables-and-forms.css)

### Layout across sizes

A 1320px container and fluid side gutters line up the public sections. Each component changes layout at the width its content needs.

**1260px and below.** Public destinations move into the menu. The header keeps the language switch and portal entry. The announcement loses its separate sign-up label at 560px.

**1240px and 700px.** Program cards move to two columns at 1240px and one at 700px. The Premium benefits list becomes a disclosure in the one-column layout.

**900px and below.** The homepage hero, biography and FAQ stack. Global gutters scale between 16px and 48px. Public sections use 88–168px of vertical padding where the shared section class applies.

[site/app/globals.css](site/app/globals.css) · [site/components/Header.module.css](site/components/Header.module.css) · [site/components/Programs.module.css](site/components/Programs.module.css)

## The public website

### The homepage on a phone

The challenge name and the price arrive before the portrait. Spanish and English give the gold emphasis to the duration in the order each language needs.

**Language.** Keep “25 días” together in Spanish and the compound “25-day” together in English. Use each language’s own verbs and number formatting.

**Navigation.** The language link leads to the equivalent page. The portal label reflects the visitor’s session. The menu provides the same public destinations in its larger touch layout.

[db/textos.json](db/textos.json) · [site/components/Header.tsx](site/components/Header.tsx) · [site/lib/i18n.ts](site/lib/i18n.ts)

### The coach behind the challenge

The biography gives Ronald’s name, his gym and his credentials a place beside the current photograph. The smaller Funcional Magazine cover adds context to the portrait.

**Photography.** Use the current gym portrait in the biography. Keep the image description specific to Ronald and The VIP. The homepage campaign uses a separate photograph.

**Credentials.** His biography, qualification chips and story video have distinct roles. Follow them with the personal quotation and the figures for evaluations, cycle length and awards.

[site/components/About.tsx](site/components/About.tsx) · [db/textos.json](db/textos.json) · [db/trayectoria.json](db/trayectoria.json)

### Four ways to train

The four program cards share a reading order. A visitor can compare the type of training, price and inclusions before opening enrollment.

**Read a card.** Program artwork, modality, title, amount, billing terms, description, benefits and action. The local and international offers keep their own currency.

**Premium.** A ribbon, stronger gold edge and filled enrollment button identify the featured plan. At 700px and below, “Qué incluye” opens the longer list inside its card.

**Enrollment.** Keep each CTA attached to its own plan and prefilled WhatsApp message. Use the offer data wherever the same price appears elsewhere on the site.

[db/planes.json](db/planes.json) · [site/lib/programs.ts](site/lib/programs.ts) · [site/components/Programs.tsx](site/components/Programs.tsx) · [site/components/ProgramBenefits.tsx](site/components/ProgramBenefits.tsx)

### Six steps in 25 days

The method turns the length of the challenge into a sequence. Large outlined numerals establish order, and the final gold card takes the visitor back to the programs.

**Sequence.** Inscripción, Evaluación, Tu plan, Entrenás, Controles, Resultados. Keep the title and short explanation together in each ordered-list item.

**Desktop motion.** At 960px and above with motion enabled, a pinned horizontal track follows the scroll. The day counter moves from 01 to 25 and the progress rule fills.

**Other layouts.** On smaller screens the steps follow the page vertically. With reduced motion the desktop track wraps and the visitor can read the sequence without the pinned animation.

[site/components/Method.tsx](site/components/Method.tsx) · [site/components/Method.module.css](site/components/Method.module.css) · [db/textos.json](db/textos.json)

### Results and recent activity

Transformation photographs show the two moments side by side. The Instagram section takes visitors to the original posts and reels.

**Results.** Two image tracks move in opposite directions. Hover pauses a track. The section includes Google reviews, the community hashtag and the qualification about individual results.

**Instagram.** Show up to six posts. When the track overflows, its controls advance one item and disable at the ends. The profile link stays available when the feed has no posts.

[site/components/Results.tsx](site/components/Results.tsx) · [site/lib/useMarquee.ts](site/lib/useMarquee.ts) · [site/components/InstagramFeed.tsx](site/components/InstagramFeed.tsx)

### Hours and questions

The schedule and FAQ answer two different questions before a visitor sends a message. The schedule explains when to come in. The FAQ lets someone open the detail they need.

**Opening hours.** The timeline marks the opening intervals. Its status uses Buenos Aires time and refreshes each minute. Show the last admission alongside class length, since the doors stay open beyond the last entry.

**Getting there.** The street address stays in text beside the map. The map surface opens the gym’s Google Maps listing, and the directions action remains available.

**Questions.** Each question is a button with an expanded state and a reference to its answer. Opening another question closes the previous answer. A separate WhatsApp action handles follow-up questions.

[site/components/OpeningTimeline.tsx](site/components/OpeningTimeline.tsx) · [site/components/Visit.tsx](site/components/Visit.tsx) · [site/components/Faq.tsx](site/components/Faq.tsx) · [db/horarios.json](db/horarios.json)

### From cover to article

A reader can recognize the same story in the index and on its own page. The index fits the cover to a card. The article gives the image a wider measure and brings the text back to a readable column.

**Index.** Use 16:10 covers, 24px grid gaps and a preferred minimum column width of 340px. Cards can shrink to the available width on a phone.

**Article and legal.** Article covers can extend to 1000px and prose to 760px. Legal documents share the reading layout, show an update date and add a section index when there are at least three indexed headings.

[site/components/Card.module.css](site/components/Card.module.css) · [site/components/Article.module.css](site/components/Article.module.css) · [site/components/LegalPage.tsx](site/components/LegalPage.tsx)

### Episodes and playback

A podcast card identifies an episode by its cover, guest, date and title. The episode has its own address so a listener can return to it or share it.

**From the collection.** Activating an episode opens its video in a dialog and updates the URL. The close control and Escape dismiss the dialog.

**From a shared link.** Opening the episode address directly shows the full page, player and summary. Preserve the episode metadata and its alternate-language route.

**Playback.** Give the embedded player a title. Keep an accessible name on the close button. The dialog holds the page still while it is open.

[site/components/PodcastEpisode.tsx](site/components/PodcastEpisode.tsx) · [site/components/motion/VideoLink.tsx](site/components/motion/VideoLink.tsx) · [site/components/motion/VideoModal.tsx](site/components/motion/VideoModal.tsx) · [db/podcasts.json](db/podcasts.json)

## The portal, chat and email

### The website receptionist

The website chat keeps the gym’s identity visible as the visitor moves from the page into a conversation. On a phone, the open chat fills the screen.

**Entry point.** Keep the launcher reachable above the page and allow room for the other mobile controls. The same integration serves public visitors and portal members.

**Ownership.** The gym website loads the Digui widget. Its script and the embedded conversation provide the launcher, message layout and composer. The website supplies the receptionist configuration and, where applicable, member identity.

[site/components/PublicChat.tsx](site/components/PublicChat.tsx) · [site/portal/components/DiguiWidget.tsx](site/portal/components/DiguiWidget.tsx) · [site/portal/lib/digui-config.ts](site/portal/lib/digui-config.ts)

### Entering the portal

The sign-in screen carries the public wordmark into the member experience. A narrow form panel sits in the center of a dark background, with a fine gold line marking its top edge.

**The panel.** The panel is up to 420px wide, with a 22px radius and a translucent ink fill. At least 300px is reserved for the authentication form while it initializes.

**Hierarchy.** The greeting combines the display face and serif accent. Account identification, provider entry and the continue action sit in one column beneath it.

**Short screens.** The secondary motto disappears when viewport height is 860px or less. The space goes to the form.

[site/portal/styles/login.css](site/portal/styles/login.css) · [site/portal/styles/base.css](site/portal/styles/base.css)

### A member’s next check-in

The member overview starts with the person’s name, plan and training history. Current facts and the action they support belong together.

**Upcoming control.** Show a booked date and time, or the coordination message and booking link. A requested appointment explicitly says that confirmation is pending.

**Personal progress.** Show each measurement with its unit. The evolution chart uses a bright-gold line and tabular axis labels. The evaluation table keeps precise values available by date.

**Layout.** A 340px coach column sits beside the main overview on desktop. At 920px the two become a single column. A plan pill stays close to the member’s name.

[site/portal/components/Progress.tsx](site/portal/components/Progress.tsx) · [site/portal/components/EvaluationsTable.tsx](site/portal/components/EvaluationsTable.tsx) · [site/portal/styles/member.css](site/portal/styles/member.css) · [site/portal/styles/evolution.css](site/portal/styles/evolution.css)

### Working with records

In the staff workspace, a stable navigation rail gives the table room. Filters belong near the records they change. Editors group fields and keep the result of a submission near its action.

**Navigation.** The 248px staff rail identifies the selected destination with a gold edge, a tinted fill and a current-page state. At 900px the shared header menu carries the staff destinations.

**Tables.** Use tabular figures and aligned units. Keep the row and column headings with the data. A wide table scrolls horizontally within its own region on a phone.

**Fields.** Standard inputs have a 48px minimum height, 14px corners and an ink-2 fill. On coarse pointers or screens up to 760px, inputs use 16px text. Keep field labels visible above their controls.

[site/portal/styles/staff.css](site/portal/styles/staff.css) · [site/portal/styles/tables-and-forms.css](site/portal/styles/tables-and-forms.css) · [site/portal/styles/responsive.css](site/portal/styles/responsive.css) · [site/portal/components/EvaluationsTable.tsx](site/portal/components/EvaluationsTable.tsx)

### A reminder in the inbox

The appointment reminder borrows the site’s black ground, photographic heading and gold button. It gives the member a reason to return and links directly to the booking task.

**Email dimensions.** The email container is up to 600px wide. Body text is 17px on a 28px line. Side padding drops from 40px to 24px on screens up to 480px.

**Rendering.** The photographic header and gold button are attached images. Their text alternatives and the surrounding HTML carry the message when images are unavailable.

[site/portal/lib/email-layout.ts](site/portal/lib/email-layout.ts) · [site/portal/lib/reminder-email.ts](site/portal/lib/reminder-email.ts)

## Implementation reference

### Writing for the task

The public site speaks to visitors in Argentine Spanish and English. The same task should stay recognizable when the language changes or a visitor enters the portal.

**Spanish.** Use the site’s voseo in direct instructions, including “Comenzá”, “elegí” and “Pedí tu turno”. Keep an infinitive where the existing control uses one, as in “Empezar el reto”.

**English.** Translate the action and the word order naturally. Give longer labels room to wrap and preserve the date, currency, quantity and unit.

**Names and claims.** Keep Ronald Medina, The VIP, the challenge name and the community hashtag recognizable. Source program details from the plan record and credentials from the biography.

**Empty states.** Explain what the user can do next. For an unscheduled control, the overview pairs “A coordinar” with “Lo arreglás con tu coach” and the booking link.

[db/textos.json](db/textos.json) · [db/planes.json](db/planes.json) · [site/lib/i18n.ts](site/lib/i18n.ts) · [site/portal/components/Progress.tsx](site/portal/components/Progress.tsx)

### Reviewing a change

Run through a real visitor’s path in both languages. These checks link a visual decision to something a person should still be able to do.

**At 375px.** Read the hero, locate the price, open the menu and switch languages. Verify that the document stays within the viewport and the enrollment control keeps its price.

**With a keyboard.** Tab to the skip link, open and escape the menu, open a FAQ answer and dismiss the trailer. Check that focus returns to the menu trigger and expanded states follow the controls.

**With reduced motion.** Read the six steps, scroll the results manually and open a plan’s benefits. Check that the content remains available without the entrance and scroll animations.

**When content changes.** Update the bilingual source, capture affected routes again and check each illustrated rule against the component. Use the PDF for visual comparison and DESIGN.md for file references.

[site/components/Header.tsx](site/components/Header.tsx) · [site/components/Faq.tsx](site/components/Faq.tsx) · [site/components/Method.module.css](site/components/Method.module.css) · [site/components/Results.module.css](site/components/Results.module.css)
