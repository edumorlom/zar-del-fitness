"use client";

import { useId, useState, type ReactNode } from "react";
import styles from "./About.module.css";

export function AboutBio({
  moreLabel,
  lessLabel,
  children,
}: {
  moreLabel: string;
  lessLabel: string;
  children: ReactNode;
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();

  return (
    <div className={styles.bioDisclosure}>
      <div id={id} className={styles.more} hidden={!expanded}>
        {children}
      </div>
      <button
        type="button"
        className={styles.bioToggle}
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setExpanded((v) => !v)}
      >
        <span>{expanded ? lessLabel : moreLabel}</span>
        <span aria-hidden="true">{expanded ? "↑" : "↓"}</span>
      </button>
    </div>
  );
}
