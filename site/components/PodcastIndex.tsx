import { CollectionPage } from "./CollectionPage";
import { EpisodeCard } from "./EpisodeCard";
import { episodes } from "@/lib/podcasts";
import type { Lang } from "@/lib/i18n";

export function PodcastIndex({ lang }: { lang: Lang }) {
  return (
    <CollectionPage lang={lang} collection="podcasts" items={episodes[lang]}>
      {episodes[lang].map((e, i) => <EpisodeCard key={e.id} episode={e} first={i === 0} />)}
    </CollectionPage>
  );
}
