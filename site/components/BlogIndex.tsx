import { CollectionPage } from "./CollectionPage";
import { PostCard } from "./PostCard";
import { posts } from "@/lib/blog";
import type { Lang } from "@/lib/i18n";

export function BlogIndex({ lang }: { lang: Lang }) {
  return (
    <CollectionPage lang={lang} collection="blog" items={posts[lang]}>
      {posts[lang].map((p) => <PostCard key={p.slug} post={p} />)}
    </CollectionPage>
  );
}
