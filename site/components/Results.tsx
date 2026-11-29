"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Icon } from "./Icon";
import { Lines } from "./Lines";
import type { Content } from "@/lib/content";
import styles from "./Results.module.css";

export function Results({ t, hashtag, reviews, shots }: {
  t: Content["t"]["resultados"];
  hashtag: { text: string; href: string };
  reviews: { text: string; href: string };
  shots: Content["transformations"];
}) {
  const strip = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ first: true, last: false });
  useEffect(() => {
    const el = strip.current!;
    const sync = () => setEdges({ first: el.scrollLeft < 2, last: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    const observer = new ResizeObserver(sync);
    observer.observe(el);
    el.addEventListener("scroll", sync, { passive: true });
    return () => { observer.disconnect(); el.removeEventListener("scroll", sync); };
  }, []);

  function move(direction: number) {
    const el = strip.current!;
    const cards = Array.from(el.children) as HTMLElement[];
    const start = cards[0]?.offsetLeft ?? 0;
    const card = direction > 0
      ? cards.find((item) => item.offsetLeft - start > el.scrollLeft + 2)
      : cards.findLast((item) => item.offsetLeft - start < el.scrollLeft - 2);
    if (card) el.scrollTo({ left: card.offsetLeft - start });
  }

  return (
    <section className={`section ${styles.results}`} id="resultados">
      <div className="container">
        <header className="section-head section-head--row">
          <h2 className="h2"><Lines lines={t.titulo} /></h2>
          <div className={styles.controls}>
            <button aria-label={t.anterior} aria-controls="resultados-fotos" disabled={edges.first} onClick={() => move(-1)}>
              <Icon name="arrow" />
            </button>
            <button aria-label={t.siguiente} aria-controls="resultados-fotos" disabled={edges.last} onClick={() => move(1)}>
              <Icon name="arrow" />
            </button>
          </div>
        </header>
        <ul id="resultados-fotos" ref={strip} className={styles.gallery} tabIndex={0} aria-label={t.antesDespues}>
          {shots.flat().map((photo) => (
            <li key={photo.src} style={{ aspectRatio: `${photo.w} / ${photo.h}` }}>
              <Image src={photo.src} alt={photo.alt} width={photo.w} height={photo.h} sizes="(max-width: 700px) 82vw, 32vw" />
            </li>
          ))}
        </ul>
        <p className={styles.note}>{t.aclaracion}</p>
        <div className={styles.links}>
          <a className="link-arrow" href={reviews.href}>{reviews.text}</a>
          <a className="link-arrow" href={hashtag.href}>{t.instagram}</a>
        </div>
      </div>
    </section>
  );
}
