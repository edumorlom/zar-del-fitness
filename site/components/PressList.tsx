import { Icon } from "./Icon";
import Image from "next/image";
import type { Content } from "@/lib/content";
import styles from "./Press.module.css";

export function PressList({ items: press }: { items: Content["press"] }) {
  return (
    <ul className={styles.list}>
      {press.map((p) => {
        const inner = (
          <>
            <Image className={styles.thumb} src={p.preview} alt="" width={96} height={70} sizes="96px" />
            <span className={styles.src}>{p.src}</span>
            <span className={styles.title}>{p.title}</span>
            <span className={styles.kind}>{p.kind}</span>
            {p.href ? <Icon name="arrow-ur" /> : <span />}
          </>
        );
        return (
          <li key={p.src} data-reveal>
            {p.href ? (
              <a className={styles.row} href={p.href} target="_blank" rel="noopener">
                {inner}
              </a>
            ) : (
              <div className={styles.row}>
                {inner}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
