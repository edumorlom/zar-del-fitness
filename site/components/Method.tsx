"use client";

import { useState } from "react";
import { Icon } from "./Icon";
import { Lines } from "./Lines";
import type { Content } from "@/lib/content";
import styles from "./Method.module.css";

const STEP_DAYS = ["01", "02", "03", "08", "15", "25"];

export function Method({ t }: { t: Content["t"]["metodo"] }) {
  const steps = t.pasos;
  const [active, setActive] = useState(0);
  const currentDay = STEP_DAYS[active] ?? steps[active]?.numero ?? "01";
  const progress = ((active + 1) / steps.length) * 100;

  return (
    <section className={`section ${styles.method}`} id="metodo">
      <div className="container">
        <div className={styles.head}>
          <div>
            <p className="eyebrow" data-reveal>
              <span className="num">03</span> {t.antetitulo}
            </p>
            <h2 className="h2" data-lines>
              <Lines lines={t.titulo} />
            </h2>
          </div>

          <div className={styles.day} aria-live="polite">
            <span className={styles.dayLabel}>{t.dia}</span>
            <span className={styles.dayNum}>{currentDay}</span>
          </div>
        </div>

        <div className={styles.rail} aria-hidden="true">
          <div className={styles.railFill} style={{ width: `${progress}%` }} />
        </div>

        <ol className={styles.grid} data-reveal-stagger>
          {steps.map((s, i) => {
            const final = i === steps.length - 1;
            const isActive = active === i;
            const stageLabel = t.etapas[i] ?? `${t.dia} ${s.numero}`;
            return (
              <li
                key={s.numero}
                className={`${styles.step} ${final ? styles.final : ""} ${isActive ? styles.active : ""}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
              >
                <div className={styles.stepTop}>
                  <span className={styles.num}>{s.numero}</span>
                  <span className={styles.pill}>{stageLabel}</span>
                </div>
                <div>
                  <strong className={styles.title}>{s.titulo}</strong>
                  <p>{s.texto}</p>
                </div>
                {final && (
                  <a className={`btn ${styles.finalBtn}`} href="#programas">
                    <span>{t.boton}</span>
                    <Icon name="arrow" />
                  </a>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
