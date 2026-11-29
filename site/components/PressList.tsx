import Image from "next/image";
import { Icon } from "./Icon";
import type { Content } from "@/lib/content";
import styles from "./Press.module.css";

export function PressList({ items }: { items: Content["press"] }) {
  return (
    <ul className={styles.list}>
      {items.map((item) => {
        const story = (
          <>
            <Image className={styles.thumb} src={item.preview} alt="" width={70} height={82} sizes="(max-width: 700px) 46px, 60px" />
            <span className={styles.story}>
              <span className={styles.source}>{item.src}</span>
              <span className={styles.title}>{item.title}</span>
            </span>
            <span className={styles.kind}>{item.kind}</span>
            {item.href && <Icon name="arrow-ur" />}
          </>
        );
        return (
          <li key={item.src}>
            {item.href ? (
              <a className={styles.row} href={item.href} target="_blank" rel="noopener">{story}</a>
            ) : (
              <div className={styles.row}>{story}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
