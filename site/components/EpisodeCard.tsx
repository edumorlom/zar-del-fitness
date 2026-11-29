import { CardContent } from "./MediaCard";
import { VideoLink } from "./motion/VideoLink";
import { business } from "@/lib/content";
import type { Episode } from "@/lib/podcasts";
import styles from "./Card.module.css";

export function EpisodeCard({ episode, heading, first }: { episode: Episode; heading?: "h2" | "h3"; first?: boolean }) {
  return (
    <article className={styles.card} data-reveal>
      <VideoLink
        videoId={episode.videoId}
        page={{ url: episode.path, title: `${episode.pageTitle} | ${business.name}` }}
        className={styles.link}
      >
        <CardContent item={episode} tag={episode.guest} heading={heading} priority={first} />
      </VideoLink>
    </article>
  );
}
