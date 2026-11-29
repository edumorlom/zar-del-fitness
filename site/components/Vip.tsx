import { Lines } from "./Lines";
import { content } from "@/lib/content";
import type { Lang } from "@/lib/i18n";
import styles from "./Vip.module.css";

export function Vip({ lang }: { lang: Lang }) {
  const { t, perks, vipNote } = content(lang);
  return (
    <section className={`section ${styles.vip}`} id="gym">
      <div className={`container ${styles.grid}`}>
        <aside className={styles.aside}>
          <div className={styles.sticky}>
            <h2 className="h2">
              <Lines lines={t.vip.titulo} />
            </h2>
            <p className={styles.note}>
              {vipNote}
            </p>
          </div>
        </aside>

        <ul className={styles.perks}>
          {perks.map(({ title, text }) => (
            <li key={title} className={styles.perk}>
              <div>
                <strong className={styles.title}>{title}</strong>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
