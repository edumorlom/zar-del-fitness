import { Crumbs } from "./Crumbs";
import { CardGrid } from "./MediaCard";
import { FinalCta } from "./FinalCta";
import { JsonLd } from "./JsonLd";
import { Lines } from "./Lines";
import { PageShell } from "./PageShell";
import { otherLang, type Lang } from "@/lib/i18n";
import { routes } from "@/lib/public-routes";
import { breadcrumbLd, pageMetadata, webPageLd } from "@/lib/seo";
import { abs } from "@/lib/site-address";
import { siteCopy } from "@/lib/site-copy";
import styles from "./PageHero.module.css";

type Collection = "blog" | "podcasts";

export function collectionMetadata(lang: Lang, collection: Collection) {
  const { titulo: title, descripcion: description } = siteCopy(lang).seo[collection];
  const alternates = routes[collection];
  return pageMetadata({ lang, title, description, path: alternates[lang], alternates });
}

export function CollectionPage({ lang, collection, items, children }: {
  lang: Lang;
  collection: Collection;
  items: { path: string }[];
  children: React.ReactNode;
}) {
  const t = siteCopy(lang);
  const { titulo: title, descripcion: description } = t.seo[collection];
  const path = routes[collection][lang];
  const crumbs = [{ name: t.menu[collection], path }];
  const header = t[collection];
  return (
    <PageShell lang={lang} alternate={routes[collection][otherLang(lang)]}>
      <JsonLd data={[
        {
          ...webPageLd({ lang, path, name: title, description, type: "CollectionPage" }),
          mainEntity: {
            "@type": "ItemList",
            itemListElement: items.map((item, i) => ({ "@type": "ListItem", position: i + 1, url: abs(item.path) })),
          },
        },
        breadcrumbLd(lang, crumbs),
      ]} />
      <section className={styles.hero} id="top">
        <div className={styles.glow} aria-hidden="true" />
        <div className={`container ${styles.grid}`}>
          <div className={styles.copy}>
            <Crumbs lang={lang} items={crumbs} className={styles.crumbs} />
            <p className="eyebrow"><span className="dot" /> {header.antetitulo}</p>
            <h1 className={styles.title}><Lines lines={header.titulo} /></h1>
            <div className={styles.lead}><p>{header.bajada}</p></div>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container"><CardGrid>{children}</CardGrid></div>
      </section>
      <FinalCta lang={lang} />
    </PageShell>
  );
}
