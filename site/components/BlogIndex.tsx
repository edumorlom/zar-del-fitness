import { CollectionPage } from "./CollectionPage";
import { PostCard } from "./PostCard";
import { listedPosts } from "@/lib/blog";
import type { Lang } from "@/lib/i18n";

export function BlogIndex({ lang }: { lang: Lang }) {
  const items = listedPosts(lang);
  return (
    <CollectionPage lang={lang} collection="blog" items={items}>
      {items.map((p) => <PostCard key={p.slug} post={p} />)}
    </CollectionPage>
  );
}
