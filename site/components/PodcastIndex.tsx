import { CollectionPage } from "./CollectionPage";
import { EpisodeCard } from "./EpisodeCard";
import { episodes } from "@/lib/podcasts";
import type { Lang } from "@/lib/i18n";
import { siteCopy } from "@/lib/site-copy";

export function PodcastIndex({ lang }: { lang: Lang }) {
  const cursor = siteCopy(lang).general.cursorVideo;
  return (
    <CollectionPage lang={lang} collection="podcasts" items={episodes[lang]}>
      {episodes[lang].map((e, i) => <EpisodeCard key={e.id} episode={e} cursor={cursor} first={i === 0} />)}
    </CollectionPage>
  );
}
