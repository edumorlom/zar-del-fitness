import { Lines } from "./Lines";
import { ProgramsInteractive } from "./ProgramsInteractive";
import { content } from "@/lib/content";
import type { Lang } from "@/lib/i18n";
import styles from "./Programs.module.css";

export function Programs({ lang }: { lang: Lang }) {
  const { t, programs } = content(lang);
  return (
    <section className={`section ${styles.programs}`} id="programas">
      <div className="container">
        <header className="section-head">
          <p className="eyebrow" data-reveal>
            <span className="num">02</span> {t.programas.antetitulo}
          </p>
          <h2 className="h2" data-lines>
            <Lines lines={t.programas.titulo} />
          </h2>
          <p className="section-head__lead" data-reveal>
            {t.programas.introduccion}
          </p>
        </header>

        <ProgramsInteractive programs={programs} t={t.programas} />
      </div>
    </section>
  );
}
