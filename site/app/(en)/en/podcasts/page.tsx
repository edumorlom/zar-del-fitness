import { collectionMetadata } from "@/components/CollectionPage";
import { PodcastIndex } from "@/components/PodcastIndex";

export const metadata = collectionMetadata("en", "podcasts");

export default function PodcastsPage() {
  return <PodcastIndex lang="en" />;
}
