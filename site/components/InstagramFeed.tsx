"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { ScrollTrigger } from "@/lib/gsap";
import { locales, type Lang } from "@/lib/i18n";
import type { InstagramPost } from "@/lib/instagram";
import type { SiteCopy } from "@/lib/site-copy";
import styles from "./InstagramFeed.module.css";

type Props = {
  profile: { href: string; username: string };
  text: SiteCopy["actividadInstagram"];
  lang: Lang;
  initialPosts: InstagramPost[];
};

export function InstagramFeed({ profile, text, lang, initialPosts }: Props) {
  const [posts, setPosts] = useState(initialPosts);
  const hasPosts = posts.length > 0;
  const hadPosts = useRef(hasPosts);
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ previous: false, next: false });
  const dates = new Intl.DateTimeFormat(locales[lang].intl, {
    day: "numeric", month: "short", year: "numeric", timeZone: "America/Argentina/Buenos_Aires",
  });

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/instagram/", { signal: controller.signal });
        if (response.ok) setPosts(await response.json());
      } catch {
        // El enlace al perfil y la selección manual también funcionan sin conexión a la API.
      }
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void load();
    }, { rootMargin: "1000px" });
    observer.observe(section.current!);
    return () => {
      observer.disconnect();
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (hadPosts.current !== hasPosts) ScrollTrigger.refresh(true);
    hadPosts.current = hasPosts;
  }, [hasPosts]);

  useEffect(() => {
    const list = track.current;
    if (!list) return;
    function updateEdges() {
      if (!list) return;
      const previous = list.scrollLeft > 1;
      const next = list.scrollLeft + list.clientWidth < list.scrollWidth - 1;
      setEdges((old) => old.previous === previous && old.next === next ? old : { previous, next });
    }
    const observer = new ResizeObserver(updateEdges);
    observer.observe(list);
    list.addEventListener("scroll", updateEdges, { passive: true });
    return () => {
      observer.disconnect();
      list.removeEventListener("scroll", updateEdges);
    };
  }, [posts]);

  function advance(direction: number) {
    const list = track.current;
    if (!list || list.children.length < 2) return;
    const first = list.children[0].getBoundingClientRect();
    const second = list.children[1].getBoundingClientRect();
    list.scrollBy({ left: direction * (second.left - first.left) });
  }

  return (
    <section ref={section} className={styles.feed} id="instagram" aria-labelledby="instagram-title">
      <div className="container">
        <header className={styles.header}>
          <h2 id="instagram-title" className="h2 h2--sm">
            {text.titulo} <em className="serif gold-text">Instagram</em>
          </h2>
          <div className={styles.actions}>
            <a className="link-arrow" href={profile.href}><Icon name="ig" /> @{profile.username} <Icon name="arrow-ur" /></a>
            {hasPosts && (edges.previous || edges.next) && (
              <div className={styles.controls}>
                <button type="button" aria-label={text.anterior} aria-controls="instagram-posts" disabled={!edges.previous} onClick={() => advance(-1)}><Icon name="chev-l" /></button>
                <button type="button" aria-label={text.siguiente} aria-controls="instagram-posts" disabled={!edges.next} onClick={() => advance(1)}><Icon name="chev-r" /></button>
              </div>
            )}
          </div>
        </header>
        {hasPosts && (
          <ul id="instagram-posts" className={styles.track} ref={track} aria-labelledby="instagram-title">
            {posts.map((post) => {
              const reel = /\/reels?\//.test(new URL(post.permalink).pathname);
              return (
                <li key={post.permalink}>
                  <a href={post.permalink} className={styles.card}>
                    <span className={styles.cover}>
                      <Icon name={reel ? "play" : "ig"} />
                      {post.image && (
                        <Image src={post.image} alt="" width={480} height={600} unoptimized
                          onError={(event) => { event.currentTarget.hidden = true; }} />
                      )}
                    </span>
                    <span className={styles.meta}>
                      <span>{reel ? "Reel" : text.publicacion}</span>
                      <time dateTime={post.timestamp}>{dates.format(new Date(post.timestamp))}</time>
                    </span>
                    {post.caption && <span className={styles.caption}>{post.caption}</span>}
                  </a>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
