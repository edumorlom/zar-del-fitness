import { collectionMetadata } from "@/components/CollectionPage";
import { BlogIndex } from "@/components/BlogIndex";

export const metadata = collectionMetadata("es", "blog");

export default function BlogPage() {
  return <BlogIndex lang="es" />;
}
