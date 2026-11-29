import Image from "next/image";
import { Icon } from "./Icon";
import { VideoButton } from "./motion/VideoButton";
import { Lines } from "./Lines";
import { Rich } from "./Rich";
import type { Content } from "@/lib/content";
import styles from "./Hero.module.css";

type HeroProps = {
  t: Content["t"]["inicio"];
  hashtag: { text: string; href: string };
  cta: { price: string; href: string };
  trailer: string;
  featuredPress: Content["featuredPress"];
  chips: Content["heroChips"];
};

export function Hero({ t, hashtag, cta, trailer, featuredPress, chips }: HeroProps) {
  return (
    <section className={styles.hero} id="top">
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <p className={styles.location}>{t.antetitulo}</p>
          <h1 className={styles.title}><Lines lines={t.titulo} accent="gold" /></h1>
          <p className={styles.script}>{t.sumate} <a href={hashtag.href}>{hashtag.text}</a></p>
          <p className={styles.lead}><Rich text={t.descripcion} /></p>
          <div className={styles.ctas}>
            <a className="btn btn--gold btn--lg" href={cta.href}>
              {t.boton}<span className="btn__price">{cta.price}</span>
            </a>
            <VideoButton videoId={trailer} className="btn btn--ghost btn--lg">
              <Icon name="play" /><span>{t.trailer}</span>
            </VideoButton>
          </div>
        </div>
        <figure className={styles.visual}>
          <Image src="/img/ronald-seated.webp" alt={t.foto} width={841} height={1024}
            sizes="(max-width: 700px) 100vw, (max-width: 1100px) 44vw, 530px" preload />
          <figcaption>
            <strong>Ronald Medina</strong>
            {featuredPress && (featuredPress.videoId ? (
              <VideoButton videoId={featuredPress.videoId} className={styles.credit}>
                {featuredPress.label}<Icon name="arrow-ur" />
                <span className={styles.creditTitle}>{featuredPress.title}</span>
              </VideoButton>
            ) : (
              <a className={styles.credit} href={featuredPress.href} target="_blank" rel="noopener noreferrer">
                {featuredPress.label}<Icon name="arrow-ur" />
                <span className={styles.creditTitle}>{featuredPress.title}</span>
              </a>
            ))}
          </figcaption>
        </figure>
        <ul className={styles.prices}>
          {chips.map((c) => <li key={c.label}><a href="#programas">{c.label}<strong>{c.value}</strong></a></li>)}
        </ul>
      </div>
    </section>
  );
}
