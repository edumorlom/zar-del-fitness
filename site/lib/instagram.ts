import gimnasio from "../../db/gimnasio.json" with { type: "json" };

const profileUrl = gimnasio.redes.find((social) => social.red === "Instagram")?.url;
export const instagramProfile = profileUrl ? {
  href: profileUrl,
  username: new URL(profileUrl).pathname.split("/")[1],
} : null;

export type InstagramPost = {
  permalink: string;
  timestamp: string;
  caption?: string;
  image?: string;
};

export function latestInstagramPosts(posts: InstagramPost[]) {
  return posts
    .filter((post) => /^https:\/\/(?:www\.)?instagram\.com\/(?:[\w.]+\/)?(?:p|reels?|tv)\/[\w-]+\/?(?:\?.*)?$/.test(post.permalink)
      && Number.isFinite(Date.parse(post.timestamp)))
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, 6)
    .map((post) => ({
      ...post,
      timestamp: new Date(post.timestamp).toISOString(),
      caption: post.caption?.trim().slice(0, 200),
    }));
}
