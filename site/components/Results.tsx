"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import Image from "next/image";
import { Icon } from "./Icon";
import { Lines } from "./Lines";
import { useMarquee } from "@/lib/useMarquee";
import { scroll } from "@/lib/scroll";
import type { Content } from "@/lib/content";
import styles from "./Results.module.css";

type Shot = Content["transformations"][number][number];

function Row({
  shots,
  direction,
  label,
  enlargeLabel,
  onSelect,
}: {
  shots: Content["transformations"][number];
  direction: 1 | -1;
  label: string;
  enlargeLabel: string;
  onSelect: (shot: Shot, trigger: HTMLButtonElement) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useMarquee(ref, `.${styles.track}`, { direction, speed: 1.4, pauseOnHover: true });

  return (
    <div className={styles.row} ref={ref}>
      <div className={styles.track}>
        {[0, 1].map((copy) =>
          shots.map((s) => (
            <button
              key={`${copy}-${s.src}`}
              type="button"
              className={styles.shot}
              style={{ aspectRatio: `${s.w} / ${s.h}` }}
              aria-hidden={copy === 1 || undefined}
              tabIndex={copy === 1 ? -1 : undefined}
              aria-label={copy === 0 ? `${enlargeLabel}: ${s.alt}` : undefined}
              onClick={(e) => onSelect(s, e.currentTarget)}
            >
              <Image src={s.src} alt={s.alt} width={s.w} height={s.h} sizes="(max-width: 700px) 70vw, 30vw" />
              <span className={styles.label} data-label={label} aria-hidden="true" />
            </button>
          ))
        )}
      </div>
    </div>
  );
}

/**
 * Baja y decodifica todas las fotos de la galería cuando la sección está a una pantalla de distancia.
 */
function usePreload(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        el.querySelectorAll("img").forEach((img) => {
          img.loading = "eager";
          img.decode().catch(() => {});
        });
      },
      { rootMargin: "100% 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
}

export function Results({
  t,
  hashtag,
  reviews,
  shots,
}: {
  t: Content["t"]["resultados"];
  hashtag: { text: string; href: string };
  reviews: Content["googleReviews"];
  shots: Content["transformations"];
}) {
  const gallery = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);
  const lastTrigger = useRef<HTMLButtonElement | null>(null);
  const [selected, setSelected] = useState<Shot | null>(null);

  usePreload(gallery);

  useEffect(() => {
    if (!selected) return;
    const unlock = scroll.lock();
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      unlock();
      lastTrigger.current?.focus();
    };
  }, [selected]);

  const handleSelect = (shot: Shot, trigger: HTMLButtonElement) => {
    lastTrigger.current = trigger;
    setSelected(shot);
  };

  return (
    <section className={`section ${styles.results}`} id="resultados">
      <div className="container section-head section-head--row">
        <div>
          <p className="eyebrow" data-reveal>
            <span className="num">04</span> {hashtag.text}
          </p>
          <h2 className="h2" data-lines>
            <Lines lines={t.titulo} />
          </h2>
        </div>

        <a className={styles.trust} href={reviews.href} target="_blank" rel="noopener noreferrer" data-reveal>
          <span className={styles.trustScore}>{reviews.score}</span>
          <div>
            <span className={styles.trustStars} aria-hidden="true">
              ★★★★★
            </span>
            <span className={styles.trustMeta}>
              {reviews.verifiedLabel} <Icon name="arrow-ur" />
            </span>
          </div>
        </a>
      </div>

      <div className={styles.gallery} ref={gallery} data-reveal>
        <Row shots={shots[0]} direction={-1} label={t.antesDespues} enlargeLabel={t.ampliar} onSelect={handleSelect} />
        <Row shots={shots[1]} direction={1} label={t.antesDespues} enlargeLabel={t.ampliar} onSelect={handleSelect} />
      </div>

      <div className={`container ${styles.foot}`}>
        <p className={styles.note}>{t.aclaracion}</p>
        <a className="link-arrow" href={hashtag.href} target="_blank" rel="noopener noreferrer">
          {t.instagram} <Icon name="arrow-ur" />
        </a>
      </div>

      {selected && (
        <div
          className={styles.lightbox}
          role="dialog"
          aria-modal="true"
          aria-label={selected.alt}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div className={styles.lightboxBox}>
            <button
              ref={closeBtn}
              type="button"
              className={styles.lightboxClose}
              aria-label={t.cerrar}
              onClick={() => setSelected(null)}
            >
              <Icon name="close" className="" />
            </button>
            <Image
              src={selected.src}
              alt={selected.alt}
              width={selected.w}
              height={selected.h}
              sizes="90vw"
              className={styles.lightboxImg}
            />
          </div>
        </div>
      )}
    </section>
  );
}
