import { unstable_cache } from "next/cache";
import { z } from "zod";
import curated from "@db/instagram.json";
import { instagramProfile, latestInstagramPosts } from "@/lib/instagram";

const media = z.object({
  data: z.array(z.object({
    permalink: z.string(),
    timestamp: z.string(),
    caption: z.string().optional(),
    media_type: z.string(),
    media_url: z.string().optional(),
    thumbnail_url: z.string().optional(),
  })),
});

const account = z.object({ username: z.string(), media });
const fields = "username,media.limit(6){permalink,timestamp,caption,media_type,media_url,thumbnail_url}";

const livePosts = unstable_cache(async (username: string, discoveryAccountId: string) => {
  const url = discoveryAccountId
    ? new URL(`https://graph.facebook.com/v27.0/${encodeURIComponent(discoveryAccountId)}`)
    : new URL("https://graph.instagram.com/v27.0/me");
  url.searchParams.set("fields", discoveryAccountId ? `business_discovery.username(${username}){${fields}}` : fields);
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${process.env.INSTAGRAM_ACCESS_TOKEN}` },
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Instagram HTTP ${response.status}`);
  const payload = await response.json();
  const profile = account.parse(discoveryAccountId ? payload.business_discovery : payload);
  if (profile.username.toLowerCase() !== username.toLowerCase()) throw new Error("Unexpected Instagram account");
  const { data } = profile.media;
  const posts = latestInstagramPosts(data.map((item) => ({
    permalink: item.permalink,
    timestamp: item.timestamp,
    caption: item.caption,
    image: item.media_type === "VIDEO" ? item.thumbnail_url : item.media_url,
  })));
  if (data.length && !posts.length) throw new Error("Instagram returned no usable posts");
  return posts;
}, ["instagram-feed-v1"], { revalidate: 3600 });

export async function GET() {
  let posts = latestInstagramPosts(curated);
  if (instagramProfile && process.env.INSTAGRAM_ACCESS_TOKEN) {
    try {
      posts = await livePosts(instagramProfile.username, process.env.INSTAGRAM_ACCOUNT_ID || "");
    } catch (error) {
      console.warn("Instagram feed unavailable", error instanceof Error ? error.name : "Error");
    }
  }
  return Response.json(posts, { headers: { "Cache-Control": "private, max-age=60" } });
}
