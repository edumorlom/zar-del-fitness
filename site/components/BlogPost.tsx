import { CardGrid } from "./MediaCard";

import Image from "next/image";
import { notFound } from "next/navigation";
import { Icon } from "./Icon";
import { JsonLd } from "./JsonLd";
import { ArticleHeader } from "./ArticleHeader";
import { PageShell } from "./PageShell";
import { PostCard } from "./PostCard";
import { Rich } from "./Rich";
import { findPost, listedPosts, postAlternates, type PostParams } from "@/lib/blog";
import { content } from "@/lib/content";
import { routes } from "@/lib/public-routes";
import { fill, formatDate, otherLang, type Lang } from "@/lib/i18n";
import { articleLd, breadcrumbLd, pageMetadata, webPageLd } from "@/lib/seo";
import styles from "./Article.module.css";

export function postMetadata(lang: Lang, params: PostParams) {
  const post = findPost(lang, params);
  if (!post) return {};
  return pageMetadata({
    lang,
    title: post.title,
    description: post.description,
    path: post.path,
    alternates: postAlternates(post),
    article: { publishedTime: post.date, authors: [post.author], section: post.category },
  });
}

export function BlogPost({ lang, params }: { lang: Lang; params: PostParams }) {
  const post = findPost(lang, params);
  if (!post) notFound();
  const { t, pages, team, onlineOffer } = content(lang);
  const ronald = team.find((m) => m.id === "ronald")!;
  const more = listedPosts(lang).filter((p) => p !== post).slice(0, 3);
  const byRonald = post.author === ronald.name;
  const other = otherLang(lang);
  const alternate = postAlternates(post)?.[other] ?? routes.blog[other];

  const crumbs = [
    { name: t.menu.blog, path: pages.blog },
    { name: post.title, path: post.path },
  ];
  return (
    <PageShell lang={lang} alternate={alternate}>
      <JsonLd
        data={[
          webPageLd({ lang, path: post.path, name: post.title, description: post.description }),
          breadcrumbLd(lang, crumbs),
          articleLd(post),
        ]}
      />

      <article>
        <ArticleHeader lang={lang} crumbs={crumbs} title={post.title} meta={<>
            <span className="tag">{post.category}</span>
            <time dateTime={post.date}>{formatDate(post.date, lang)}</time>
            <span>{fill(t.blog.lectura, { minutos: post.minutes })}</span>
          </>}>
          <p className={styles.byline}>
            {t.blog.por}{" "}
            {byRonald ? (
              <a href={`${pages.home}#zar`} rel="author">
                {post.author}
              </a>
            ) : (
              post.author
            )}
          </p>
        </ArticleHeader>

        <div className={styles.wide}>
          <figure className={styles.cover}>
            <Image src={post.image} alt={post.title} width={post.imageSize.w} height={post.imageSize.h} sizes="(max-width: 1000px) 92vw, 960px" fetchPriority="high" />
          </figure>
        </div>

        <div className={styles.narrow}>
          <div className={styles.prose} dangerouslySetInnerHTML={{ __html: post.html }} />

          {byRonald && (
            <aside className={styles.author}>
              <Image src={ronald.img.src} alt={ronald.name} width={ronald.img.w} height={ronald.img.h} sizes="88px" />
              <div>
                <p className="tag">{t.blog.sobreElAutor}</p>
                <p className={styles.authorName}>
                  <a href={`${pages.home}#zar`}>{ronald.name}</a>
                </p>
                <p>{ronald.bio}</p>
                {/* Sus certificaciones: quién escribe sobre salud y con qué formación (E-E-A-T). */}
                {ronald.certifications && <p>{ronald.certifications}</p>}
              </div>
            </aside>
          )}

          <aside className={styles.cta}>
            <p className={styles.ctaTitle}>
              <Rich text={t.blog.planTitulo} emClass="serif gold-text" />
            </p>
            <p>{t.blog.planTexto}</p>
            <div className={styles.ctaLinks}>
              <a className="btn btn--gold" href={onlineOffer.href}>
                <span>{t.blog.planBoton}</span>
                <span className="btn__price">{onlineOffer.price}</span>
              </a>
              <a className="link-arrow" href={`${pages.home}#programas`}>
                {t.blog.verProgramas} <Icon name="arrow" />
              </a>
            </div>
          </aside>
        </div>
      </article>

      {more.length > 0 && (
        <section className="section">
          <div className="container">
            <h2 className={`h2 h2--sm ${styles.moreTitle}`}>
              <Rich text={t.blog.masNotas} emClass="serif gold-text" />
            </h2>
            <CardGrid>
              {more.map((p) => (
                <PostCard key={p.slug} post={p} heading="h3" />
              ))}
            </CardGrid>
          </div>
        </section>
      )}
    </PageShell>
  );
}
