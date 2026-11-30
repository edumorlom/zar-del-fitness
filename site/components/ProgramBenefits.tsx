"use client";

import { useId, useState, type ReactNode } from "react";
import { Icon } from "./Icon";
import styles from "./Programs.module.css";

export function ProgramBenefits({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  const [expanded, setExpanded] = useState(false);

  return (
    <div className={styles.benefits} data-expanded={expanded}>
      <button
        className={styles.benefitsToggle}
        type="button"
        aria-controls={id}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        {label}
        <Icon name="chev-r" />
      </button>
      <div className={styles.benefitsContent} id={id}>
        {children}
      </div>
    </div>
  );
}
