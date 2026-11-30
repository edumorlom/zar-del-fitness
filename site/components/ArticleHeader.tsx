import { Crumbs, type Crumb } from "./Crumbs";
import type { Lang } from "@/lib/i18n";
import styles from "./Article.module.css";

export function ArticleHeader({ lang, crumbs, title, meta, children }: {
  lang: Lang;
  crumbs: Crumb[];
  title: string;
  meta: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <header className={styles.head} id="top">
      <div className={styles.glow} aria-hidden="true" />
      <div className={styles.narrow}>
        <Crumbs lang={lang} items={crumbs} className={styles.crumbs} />
        <p className={styles.meta}>{meta}</p>
        <h1 className={styles.title}>{title}</h1>
        {children}
      </div>
    </header>
  );
}
