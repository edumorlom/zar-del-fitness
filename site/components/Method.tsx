import { Lines } from "./Lines";
import type { Content } from "@/lib/content";
import styles from "./Method.module.css";

export function Method({ t }: { t: Content["t"]["metodo"] }) {
  return (
    <section className={`section ${styles.method}`} id="metodo">
      <div className={`container ${styles.layout}`}>
        <div className={styles.heading}>
          <h2 className="h2"><Lines lines={t.titulo} /></h2>
          <a className="btn btn--outline" href="#programas">{t.boton}</a>
        </div>
        <ol className={styles.steps}>
          {t.pasos.map((step) => (
            <li key={step.numero}>
              <span className={styles.number} aria-hidden="true">{step.numero}</span>
              <div><h3>{step.titulo}</h3><p>{step.texto}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
