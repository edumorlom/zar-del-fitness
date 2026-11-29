import { collectionMetadata } from "@/components/CollectionPage";
import { BlogIndex } from "@/components/BlogIndex";

export const metadata = collectionMetadata("en", "blog");

export default function BlogPage() {
  return <BlogIndex lang="en" />;
}
