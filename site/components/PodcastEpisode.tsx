import { CardGrid } from "./MediaCard";
import { notFound } from "next/navigation";
import { EpisodeCard } from "./EpisodeCard";
import { FinalCta } from "./FinalCta";
import { JsonLd } from "./JsonLd";
import { ArticleHeader } from "./ArticleHeader";
import { PageShell } from "./PageShell";
import { Rich } from "./Rich";
import { content } from "@/lib/content";
import { fill, formatDate, otherLang, type Lang } from "@/lib/i18n";
import { episodePaths, episodes, findEpisode } from "@/lib/podcasts";
import { breadcrumbLd, pageMetadata, videoLd, webPageLd } from "@/lib/seo";
import post from "./Article.module.css";
import styles from "./PodcastEpisode.module.css";

export function episodeMetadata(lang: Lang, id: string) {
  const episode = findEpisode(lang, id);
  if (!episode) return {};
  return pageMetadata({ lang, title: episode.pageTitle, description: episode.description, path: episode.path, alternates: episodePaths(episode.id) });
}

/**
 * La página de un episodio (/podcasts/<id>/): el video arriba, a la vista apenas carga (Google sólo muestra en sus
 * resultados de video las páginas cuyo contenido principal es el video), su resumen y los otros episodios.
 */
export function PodcastEpisode({ lang, id }: { lang: Lang; id: string }) {
  const episode = findEpisode(lang, id);
  if (!episode) notFound();
  const { t, pages } = content(lang);
  const more = episodes[lang].filter((e) => e !== episode);

  const video = videoLd(episode);
  const crumbs = [
    { name: t.menu.podcasts, path: pages.podcasts },
    { name: episode.title, path: episode.path },
  ];
  return (
    <PageShell lang={lang} alternate={episodePaths(episode.id)[otherLang(lang)]}>
      <JsonLd
        data={[
          // La página trata del video: Google y los buscadores con IA lo toman como lo principal.
          { ...webPageLd({ lang, path: episode.path, name: episode.pageTitle, description: episode.description }), mainEntity: { "@id": video["@id"] } },
          breadcrumbLd(lang, crumbs),
          video,
        ]}
      />

      <article>
        <ArticleHeader lang={lang} crumbs={crumbs} title={episode.title} meta={<>
            <span className="tag">{t.podcasts.antetitulo}</span>
            <time dateTime={episode.date}>{formatDate(episode.date, lang)}</time>
            <span>{fill(t.podcasts.duracion, { minutos: Math.round(episode.seconds / 60) })}</span>
            <span>{t.podcasts.idioma}</span>
          </>}>
          <p className={styles.guest}>{fill(t.podcasts.con, { invitado: episode.guest })}</p>
        </ArticleHeader>

        <div className={post.wide}>
          <div className={styles.video}>
            <iframe
              src={`${episode.embedUrl}?rel=0`}
              title={episode.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        </div>

        <div className={`${post.narrow} ${styles.summary}`}>
          {episode.summary.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
      </article>

      {more.length > 0 && (
        <section className="section">
          <div className="container">
            <h2 className={`h2 h2--sm ${post.moreTitle}`}>
              <Rich text={t.podcasts.masEpisodios} emClass="serif gold-text" />
            </h2>
            <CardGrid>
              {more.map((e) => (
                <EpisodeCard key={e.id} episode={e} cursor={t.general.cursorVideo} heading="h3" />
              ))}
            </CardGrid>
          </div>
        </section>
      )}

      <FinalCta lang={lang} />
    </PageShell>
  );
}
