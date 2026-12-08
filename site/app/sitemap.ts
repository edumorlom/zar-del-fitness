import type { MetadataRoute } from "next";
import { postAlternates, posts, type Post } from "@/lib/blog";
import { abs, portalLogin } from "@/lib/site-address";
import { markdownPath } from "@/lib/markdown";
import { lastCommit } from "@/lib/git";
import { LANGS } from "@/lib/i18n";
import { legalDocs } from "@/lib/legal";
import { LEGAL_IDS, legalPaths, routes } from "@/lib/public-routes";
import { episodePaths, episodes } from "@/lib/podcasts";
import { dateTime, languages, type Alternates } from "@/lib/seo";

export const dynamic = "force-static";

// La fecha de la última vez que cambió cada página (lastmod), del historial de git. Google y Bing la usan para saber
// qué volver a leer, y scripts/indexnow.mjs para avisarle a Bing qué cambió en cada despliegue.
// El inicio cambia con los datos de db/ y con los componentes.
const homeUpdated = lastCommit("../db/*.json", "components");
// Una nota: su archivo, o su fecha si todavía no tiene commit. Nunca antes de su fecha.
const postUpdated = (p: Post) => {
  const commit = lastCommit(markdownPath("blog", p.lang, `${p.slug}.md`));
  return commit && commit.slice(0, 10) > p.date ? commit : p.date;
};
const latest = (dates: string[]) => dates.reduce((a, b) => (new Date(b) > new Date(a) ? b : a));
const podcastsUpdated = lastCommit("../db/podcasts.json") ?? episodes.es[0]?.date;
// El ingreso al portal (servido por este mismo build): cambia con su página y
// los componentes del portal.
const portalUpdated = lastCommit("app/(portal)/portal/ingresar", "portal/components");

// Todas las páginas del sitio, en los dos idiomas, para Google. Cada una dice cuál es su versión en el otro idioma
// (como los links hreflang de la página). Una página nueva tiene que agregarse acá. Al final, el ingreso al portal.
export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, priority: number, alternates?: Alternates, images: string[] = []) => ({
    url: abs(path),
    changeFrequency: "monthly" as const,
    priority,
    images: images.map(abs),
    ...(alternates && {
      alternates: { languages: Object.fromEntries(Object.entries(languages(alternates)).map(([l, p]) => [l, abs(p)])) },
    }),
  });

  const { home, blog, podcasts } = routes;
  const legalUpdated = (id: (typeof LEGAL_IDS)[number]) => lastCommit(...LANGS.map((lang) => markdownPath("legal", lang, `${id}.md`))) ?? legalDocs[id].es.updated;

  const site = LANGS.flatMap((lang) => {
    const articles = posts[lang].map((post) => ({ post, lastModified: postUpdated(post) }));
    const blogDates = articles.filter(({ post }) => post.listed).map(({ lastModified }) => lastModified);
    return [
      {
        ...page(home[lang], lang === "es" ? 1 : 0.9, home, ["/img/ronald-hero.jpg", "/img/ronald-seated.webp"]),
        lastModified: homeUpdated,
      },
      { ...page(blog[lang], 0.7, blog), lastModified: blogDates.length ? latest(blogDates) : undefined, changeFrequency: "weekly" as const },
      ...articles.map(({ post, lastModified }) => ({ ...page(post.path, 0.6, postAlternates(post), [post.image]), lastModified, changeFrequency: "yearly" as const })),
      {
        ...page(podcasts[lang], 0.7, podcasts, episodes[lang].map((e) => e.image)),
        lastModified: podcastsUpdated,
        changeFrequency: "weekly" as const,
      },
      ...episodes[lang].map((e) => ({
        ...page(e.path, 0.6, episodePaths(e.id), [e.image]),
        lastModified: podcastsUpdated,
        videos: [
          {
            title: e.title,
            thumbnail_loc: abs(e.image),
            description: e.description,
            player_loc: e.embedUrl,
            duration: e.seconds,
            publication_date: dateTime(e.date),
          },
        ],
      })),
      ...LEGAL_IDS.map((id) => ({
        ...page(legalPaths[id][lang], 0.3, legalPaths[id]),
        lastModified: legalUpdated(id),
        changeFrequency: "yearly" as const,
      })),
    ];
  });

  return [...site, { url: portalLogin, lastModified: portalUpdated, changeFrequency: "monthly" as const, priority: 0.5 }];
}
