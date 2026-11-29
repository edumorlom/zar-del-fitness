import { CardContent } from "./MediaCard";
import type { Post } from "@/lib/blog";
import styles from "./Card.module.css";

export function PostCard({ post, heading }: { post: Post; heading?: "h2" | "h3" }) {
  return (
    <article className={styles.card} data-reveal>
      <a href={post.path} className={styles.link}>
        <CardContent item={post} tag={post.category} heading={heading} />
      </a>
    </article>
  );
}
