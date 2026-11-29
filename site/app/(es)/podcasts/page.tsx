import { collectionMetadata } from "@/components/CollectionPage";
import { PodcastIndex } from "@/components/PodcastIndex";

export const metadata = collectionMetadata("es", "podcasts");

export default function PodcastsPage() {
  return <PodcastIndex lang="es" />;
}
