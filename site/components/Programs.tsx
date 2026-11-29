import { Lines } from "./Lines";
import { content } from "@/lib/content";
import type { Lang } from "@/lib/i18n";
import styles from "./Programs.module.css";

export function Programs({ lang }: { lang: Lang }) {
  const { t, programs } = content(lang);
  return (
    <section className="section" id="programas">
      <div className="container">
        <header className="section-head">
          <h2 className="h2"><Lines lines={t.programas.titulo} /></h2>
          <p className="section-head__lead">{t.programas.introduccion}</p>
        </header>
        <div className={styles.list}>
          {programs.map((p) => (
            <article key={p.id} id={`plan-${p.id}`} className={styles.plan}>
              <div>
                <h3 className={styles.title}>{p.title}</h3>
                <p className={styles.meta}>{p.tag}{p.featured && <> · <strong>{t.programas.destacado}</strong></>}</p>
              </div>
              <div className={styles.details}>
                <p>{p.desc}</p>
                {p.features.length > 0 && <ul>{p.features.map((feature) => <li key={feature}>{feature}</li>)}</ul>}
              </div>
              <div className={styles.offer}>
                <p className={styles.price}>
                  <span>{p.currency}</span> {p.price} {p.suffix && <small>{p.suffix}</small>}
                  {p.monthly && <small> {t.programas.porMes}</small>}
                </p>
                <a className={`btn ${p.featured ? "btn--gold" : "btn--outline"}`} href={p.cta.href}
                  aria-label={`${p.cta.label} · ${p.title}`}>{p.cta.label}</a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
