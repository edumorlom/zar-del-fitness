import { CardContent } from "./MediaCard";
import { VideoLink } from "./motion/VideoLink";
import { business } from "@/lib/content";
import type { Episode } from "@/lib/podcasts";
import styles from "./Card.module.css";

export function EpisodeCard({ episode, cursor, heading, first }: { episode: Episode; cursor: string; heading?: "h2" | "h3"; first?: boolean }) {
  return (
    <article className={styles.card} data-reveal>
      <VideoLink
        videoId={episode.videoId}
        page={{ url: episode.path, title: `${episode.pageTitle} | ${business.name}` }}
        cursor={cursor}
        className={styles.link}
      >
        <CardContent item={episode} tag={episode.guest} heading={heading} priority={first} />
      </VideoLink>
    </article>
  );
}
