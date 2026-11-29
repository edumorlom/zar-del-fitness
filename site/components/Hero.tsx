import Image from "next/image";
import { Icon } from "./Icon";
import { Lines } from "./Lines";
import { Rich } from "./Rich";
import { VideoButton } from "./motion/VideoButton";
import { content, videos } from "@/lib/content";
import type { Lang } from "@/lib/i18n";
import styles from "./Hero.module.css";

export function Hero({ lang }: { lang: Lang }) {
  const { t, programs, onlineOffer, featuredPress, team } = content(lang);
  const coach = team.find((person) => person.id === "ronald");
  const hero = t.inicio;
  return (
    <section className={styles.hero} id="top">
      <div className="container">
        <div className={styles.spread}>
          <div className={styles.copy}>
            <h1 className={styles.title}><Lines lines={hero.titulo} /></h1>
            <p className={styles.lead}><Rich text={hero.descripcion} /></p>
            <div className={styles.actions}>
              <a className="btn btn--gold btn--lg" href={onlineOffer.href}>
                {hero.boton} <span className="btn__price">{onlineOffer.price}</span>
              </a>
              <VideoButton videoId={videos.trailer} className={styles.trailer}>
                <Icon name="play" /> {hero.trailer}
              </VideoButton>
            </div>
          </div>
          <figure className={styles.portrait}>
            <Image src="/img/ronald-seated.webp" alt={hero.foto} width={841} height={1024}
              sizes="(max-width: 700px) 92vw, (max-width: 1320px) 44vw, 555px" preload />
            {coach && <figcaption><strong>{coach.name}</strong><span>{coach.role}</span></figcaption>}
          </figure>
        </div>
        <div className={styles.index}>
          <a className={styles.indexTitle} href="#programas">{t.menu.programas}</a>
          <ul className={styles.plans}>
            {programs.map((plan) => (
              <li key={plan.id}><a href={`#plan-${plan.id}`}><span>{plan.homeLabel}</span><strong>{plan.shortPrice}</strong></a></li>
            ))}
          </ul>
        </div>
        {featuredPress && (
          <div className={styles.press}>
            {featuredPress.videoId ? (
              <VideoButton videoId={featuredPress.videoId}>
                <Icon name="play" /> <strong>{featuredPress.label}</strong> {featuredPress.title}
              </VideoButton>
            ) : <a href={featuredPress.href} target="_blank" rel="noopener noreferrer"><strong>{featuredPress.label}</strong> {featuredPress.title}</a>}
          </div>
        )}
      </div>
    </section>
  );
}
