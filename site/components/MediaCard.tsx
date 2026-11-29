import Image from "next/image";
import { formatDate, type Lang } from "@/lib/i18n";
import styles from "./Card.module.css";

export function CardGrid({ children }: { children: React.ReactNode }) {
  return <div className={styles.grid}>{children}</div>;
}

type Media = { title: string; description: string; image: string; date: string; lang: Lang };
export function CardContent({ item, tag, heading: Heading = "h2", priority }: {
  item: Media;
  tag: string;
  heading?: "h2" | "h3";
  priority?: boolean;
}) {
  return (
    <>
      <div className={styles.img}>
        <Image src={item.image} alt={item.title} fill sizes="(max-width: 700px) 90vw, (max-width: 1100px) 45vw, 30vw"
          {...(priority && { loading: "eager", fetchPriority: "high" })} />
      </div>
      <div className={styles.body}>
        <p className={styles.meta}>
          <span className="tag">{tag}</span>
          <time dateTime={item.date}>{formatDate(item.date, item.lang)}</time>
        </p>
        <Heading className={styles.title}>{item.title}</Heading>
        <p className={styles.desc}>{item.description}</p>
      </div>
    </>
  );
}
