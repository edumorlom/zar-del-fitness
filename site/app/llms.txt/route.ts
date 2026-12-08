import { posts } from "@/lib/blog";
import { brandLogo } from "@/lib/brand";
import { content, socials } from "@/lib/content";
import { fill, type Lang } from "@/lib/i18n";
import { LEGAL_IDS } from "@/lib/public-routes";
import { legalDocs } from "@/lib/legal";
import { episodes } from "@/lib/podcasts";
import { abs } from "@/lib/site-address";

export const dynamic = "force-static";

function programLines(lang: Lang, withTag = false) {
  const { programs, pages, t } = content(lang);
  return programs.map((p) => {
    const monthly = p.monthly ? ` ${t.seo.llms.porMes}` : "";
    const includes = p.features.length ? ` ${t.seo.llms.incluye}: ${p.features.join("; ")}.` : "";
    const mobileBenefits = p.featured ? ` ${fill(t.seo.llms.beneficiosMovil, { boton: t.programas.verBeneficios })}` : "";
    return `- [${p.title}](${abs(`${pages.home}#programas`)})${withTag ? ` (${p.tag})` : ""}: ${p.displayPrice}${monthly}. ${p.desc}${includes}${mobileBenefits}`;
  });
}

function gymLines(lang: Lang) {
  const { t, contact, pages, schedule } = content(lang);
  return [
    `- [${t.menu.gym}: ${t.visita.antetitulo}](${abs(`${pages.home}#gym`)}): ${contact.address}.`,
    `- ${fill(t.seo.llms.horario, {
      dias: schedule.daysLabel,
      franjas: schedule.slots.map((s) => s.label).join(` ${t.horario.y} `),
      duracion: schedule.classLength,
      ultimoIngreso: schedule.lastEntries,
    })}`,
  ];
}

const plain = (text: string) => text.replace(/\*+([^*]+)\*+/g, "$1");

// Quién es Ronald, sus premios y el equipo, en un idioma: es lo que la gente le pregunta a un asistente
// ("¿quién es el Zar del Fitness?", "¿es bueno?"). `h` es el nivel de los títulos ("##" o "###").
function ronaldLines(lang: Lang, h: string) {
  const { t, press, team } = content(lang);
  const pressLine = (p: (typeof press)[number]) => {
    const name = `${p.src}: ${p.title}`;
    return `- ${p.href ? `[${name}](${p.href})` : name} (${p.kind})`;
  };
  return [
    `${h} ${t.seo.llms.ronald}`,
    "",
    t.elZar.parrafos.map(plain).join("\n\n"),
    "",
    `${h}# ${t.seo.llms.premios}`,
    "",
    ...press.filter((p) => p.isAward).map(pressLine),
    "",
    `${h}# ${t.equipo.antetitulo}`,
    "",
    ...team.map((m) => `- ${m.name} (${m.role}): ${m.certifications ?? m.bio}`),
  ];
}

function legalLines(lang: Lang) {
  return LEGAL_IDS.map((id) => `- [${legalDocs[id][lang].title}](${abs(legalDocs[id][lang].path)}): ${legalDocs[id][lang].description}`);
}

// /llms.txt (llmstxt.org): el sitio resumido en Markdown para ChatGPT, Claude y otros asistentes.
// Sale de db/, como el resto del sitio (los textos en inglés también): no hay que editarlo a mano.
export function GET() {
  const { t, contact, faqs, pages } = content("es");
  const en = content("en");
  const resumen = (lang: Lang) =>
    fill(content(lang).t.seo.llms.resumen, { direccion: contact.address, telefono: contact.phone, link: contact.phoneHref });
  const text = [
    "# Zar del Fitness",
    "",
    `> ${t.inicio.descripcion}`,
    "",
    resumen("es"),
    "",
    t.seo.llms.lgbt,
    "",
    `## ${t.seo.llms.servicios}`,
    "",
    `- ${t.seo.llms.pagos}`,
    `- ${t.seo.llms.condiciones}`,
    `- ${t.seo.llms.supervision}`,
    `- ${t.seo.llms.visitas}`,
    `- ${t.seo.llms.turnos}`,
    "",
    ...programLines("es"),
    "",
    `[${t.seo.llms.instagram}](${abs(`${pages.home}#instagram`)})`,
    "",
    `## ${t.seo.llms.gimnasio}`,
    "",
    ...gymLines("es"),
    "",
    ...ronaldLines("es", "##"),
    "",
    `## ${t.seo.llms.preguntas}`,
    "",
    ...faqs.map(({ q, a }) => `- ${q} ${a}`),
    "",
    `## ${t.menu.blog}`,
    "",
    `- [${t.menu.blog}](${abs(pages.blog)}): ${t.seo.llms.blog}`,
    ...posts.es.map((p) => `- [${p.title}](${abs(p.path)}): ${p.description}`),
    "",
    `## ${t.menu.podcasts}`,
    "",
    `- [${t.menu.podcasts}](${abs(pages.podcasts)}): ${t.seo.llms.podcasts}`,
    ...episodes.es.map((e) => `- [${e.title}](${abs(e.path)}) (${e.guest}): ${e.description}`),
    "",
    `## ${t.seo.llms.legal}`,
    "",
    ...legalLines("es"),
    "",
    // Para los asistentes que buscan en inglés aunque les pregunten en español.
    "## In English",
    "",
    `${plain(en.t.inicio.descripcion)} ${resumen("en")}`,
    "",
    en.t.seo.llms.lgbt,
    "",
    `- [${en.t.seo.llms.otroIdioma}](${abs(en.pages.home)}): ${en.t.seo.inicio.descripcion}`,
    "",
    `### ${en.t.seo.llms.servicios}`,
    "",
    `- ${en.t.seo.llms.pagos}`,
    `- ${en.t.seo.llms.condiciones}`,
    `- ${en.t.seo.llms.supervision}`,
    `- ${en.t.seo.llms.visitas}`,
    `- ${en.t.seo.llms.turnos}`,
    "",
    ...programLines("en", true),
    "",
    `- [${en.t.seo.llms.instagram}](${abs(`${en.pages.home}#instagram`)})`,
    ...gymLines("en"),
    `- [${en.t.menu.blog}](${abs(en.pages.blog)}): ${en.t.seo.llms.blog}`,
    // Estas notas tienen URL propia y no se pueden encontrar en el índice del blog.
    ...posts.en.filter((p) => !p.listed).map((p) => `- [${p.title}](${abs(p.path)}): ${p.description}`),
    `- [${en.t.menu.podcasts}](${abs(en.pages.podcasts)}): ${en.t.seo.llms.podcasts}`,
    ...legalLines("en"),
    "",
    ...ronaldLines("en", "###"),
    "",
    "## Optional",
    "",
    `- [${t.seo.llms.logo} / ${en.t.seo.llms.logo}](${abs(brandLogo.src)})`,
    ...socials.map((s) => `- [${s.label}](${s.href})`),
    "",
  ].join("\n");

  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
