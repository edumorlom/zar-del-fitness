"use client";

import { useId, useState } from "react";
import { Icon } from "./Icon";
import { ProgramBenefits } from "./ProgramBenefits";
import { TiltCard } from "./TiltCard";
import type { Content } from "@/lib/content";
import styles from "./Programs.module.css";

type Filter = "all" | "presencial" | "online";

function BenefitsList({ features }: { features: string[] }) {
  return (
    <ul className={styles.list}>
      {features.map((feature) => (
        <li key={feature}>
          <Icon name="check" />
          {feature}
        </li>
      ))}
    </ul>
  );
}

export function ProgramsInteractive({
  programs,
  t,
}: {
  programs: Content["programs"];
  t: Content["t"]["programas"];
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [comparing, setComparing] = useState(false);
  const compareId = useId();

  const visible = filter === "all" ? programs : programs.filter((p) => p.modality === filter);

  return (
    <>
      <div className={styles.controls} data-reveal>
        <div className={styles.seg} role="group" aria-label={t.filtros.etiqueta}>
          {(
            [
              ["all", t.filtros.todos],
              ["presencial", t.filtros.presencial],
              ["online", t.filtros.online],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={styles.segBtn}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={styles.compareBtn}
          aria-expanded={comparing}
          aria-controls={compareId}
          onClick={() => setComparing((v) => !v)}
        >
          <span>{comparing ? t.cerrarComparar : t.comparar}</span>
          <Icon name={comparing ? "close" : "arrow"} />
        </button>
      </div>

      <div className={`${styles.cards} ${filter !== "all" ? styles.filtered : ""}`} data-reveal-stagger>
        {visible.map((p, index) => (
          <div key={p.id} className={styles.cell}>
            <TiltCard className={`${styles.card} ${p.featured ? styles.featured : ""}`}>
              <div className={styles.glow} aria-hidden="true" />
              <div className={styles.body}>
                <div className={styles.cardTop}>
                  <p className="tag">{p.tag}</p>
                  {p.featured ? (
                    <span className={styles.badge}>{t.destacado}</span>
                  ) : (
                    <span className={styles.index} aria-hidden="true">
                      0{index + 1}
                    </span>
                  )}
                </div>

                <h3 className={styles.title}>{p.title}</h3>

                <p className={styles.price}>
                  <span className={styles.cur}>{p.currency}</span>
                  {p.price}
                  {p.suffix && <small>{p.suffix}</small>}
                  {p.monthly && <small>{t.porMes}</small>}
                </p>

                <p className={styles.desc}>{p.desc}</p>

                {p.featured ? (
                  <ProgramBenefits label={t.verBeneficios}>
                    <BenefitsList features={p.features} />
                  </ProgramBenefits>
                ) : (
                  <BenefitsList features={p.features} />
                )}

                <div className={styles.ctas}>
                  <a
                    className={`btn ${p.featured ? "btn--gold" : "btn--outline"}`}
                    href={p.cta.href}
                    data-magnetic={p.featured || undefined}
                  >
                    <span>{p.cta.label}</span>
                    <Icon name="arrow" />
                  </a>
                </div>
              </div>
            </TiltCard>
          </div>
        ))}
      </div>

      <div id={compareId} className={styles.comparePanel} hidden={!comparing}>
        <table className={styles.compareTable}>
          <thead>
            <tr>
              <th scope="col">{t.comparacion.caracteristica}</th>
              {programs.map((p) => (
                <th key={p.id} scope="col">
                  <span>{p.homeLabel}</span>
                  <small>{p.shortPrice}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.comparacion.filas.map((row) => (
              <tr key={row.etiqueta}>
                <th scope="row">{row.etiqueta}</th>
                {row.valores.map((val, idx) => (
                  <td
                    key={`${row.etiqueta}-${idx}`}
                    className={val === "—" ? styles.cmpMuted : idx === 0 ? styles.cmpAccent : undefined}
                  >
                    {val}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
