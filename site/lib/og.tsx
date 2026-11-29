// WhatsApp descarta vistas previas de más de unos 300 KB. Las fotos en PNG excedían ese límite.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import sharp from "sharp";
import { findPost, type PostParams } from "./blog";
import { notFound } from "next/navigation";
import { siteUrl } from "./site-address";
import { siteCopy } from "./site-copy";
import { formatDate, type Lang } from "./i18n";
import { findEpisode } from "./podcasts";

export const ogSize = { width: 1200, height: 630 };
export const ogContentType = "image/jpeg";

const fonts = Promise.all([
  readFile(path.join(process.cwd(), "lib/og/Anton-Regular.ttf")),
  readFile(path.join(process.cwd(), "lib/og/InstrumentSerif-Italic.ttf")),
]);
const photo = readFile(path.join(process.cwd(), "../db/img/ronald-hero.jpg"))
  .then((buffer) => `data:image/jpeg;base64,${buffer.toString("base64")}`);

const GOLD = "#E7C152";
const GOLD_DEEP = "#988858";

// Títulos largos más chicos, para que siempre entren en tres líneas.
const titleSize = (text: string) => (text.length <= 18 ? 120 : text.length <= 32 ? 96 : text.length <= 52 ? 76 : 62);

type Card = {
  eyebrow: string;
  title: string;
  accent?: string;
  withPhoto?: boolean;
};

async function ogImage({ eyebrow, title, accent, withPhoto = true }: Card) {
  const [[anton, serif], ronald] = await Promise.all([fonts, photo]);
  const textWidth = withPhoto ? 700 : 1040;

  const png = new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#000", color: "#fff", position: "relative" }}>
        {withPhoto && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={ronald}
            alt=""
            width={560}
            height={630}
            style={{ position: "absolute", right: 0, top: 0, width: 560, height: 630, objectFit: "cover", objectPosition: "center top" }}
          />
        )}
        {withPhoto && (
          <div
            style={{
              position: "absolute",
              right: 0,
              top: 0,
              width: 560,
              height: 630,
              background: "linear-gradient(90deg, #000 0%, rgba(0,0,0,0.6) 22%, rgba(0,0,0,0) 55%)",
            }}
          />
        )}
        <div
          style={{
            position: "absolute",
            left: -160,
            bottom: -220,
            width: 720,
            height: 720,
            borderRadius: 720,
            background: "radial-gradient(circle, rgba(214,166,29,0.28) 0%, rgba(0,0,0,0) 65%)",
          }}
        />

        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", width: textWidth + 144, height: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, fontFamily: "Anton", fontSize: 30, letterSpacing: 6, color: GOLD }}>
            <div style={{ width: 54, height: 54, borderRadius: 54, border: `2px solid ${GOLD}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, letterSpacing: 0 }}>
              Z
            </div>
            ZAR DEL FITNESS
          </div>

          <div style={{ display: "flex", flexDirection: "column", width: textWidth }}>
            <div style={{ display: "flex", fontFamily: "Anton", fontSize: 24, letterSpacing: 5, color: GOLD_DEEP, textTransform: "uppercase", marginBottom: 18 }}>
              {eyebrow}
            </div>
            <div style={{ display: "flex", fontFamily: "Anton", fontSize: titleSize(title), lineHeight: 1.1, textTransform: "uppercase", textWrap: "balance" }}>
              {title}
            </div>
            {accent && (
              <div style={{ display: "flex", fontFamily: "Instrument Serif", fontStyle: "italic", fontSize: 50, color: GOLD, marginTop: 18 }}>
                {accent}
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 16, fontFamily: "Anton", fontSize: 24, letterSpacing: 3, color: "#DCDCDC" }}>
            <div style={{ width: 48, height: 2, background: GOLD }} />
            {new URL(siteUrl).host.toUpperCase()}
          </div>
        </div>
      </div>
    ),
    {
      ...ogSize,
      fonts: [
        { name: "Anton", data: anton, style: "normal", weight: 400 },
        { name: "Instrument Serif", data: serif, style: "italic", weight: 400 },
      ],
    }
  );
  const jpeg = await sharp(Buffer.from(await png.arrayBuffer())).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": ogContentType } });
}

export function sectionImage(lang: Lang, section: "imagenInicio" | "imagenBlog" | "imagenPodcasts") {
  const t = siteCopy(lang).seo[section];
  return { alt: t.alt, render: () => ogImage({ eyebrow: t.antetitulo, title: t.titulo, accent: t.acento }) };
}

export function postImage(lang: Lang) {
  const t = siteCopy(lang);
  return {
    alt: t.seo.imagenNota,
    render: (params: PostParams) => {
      const post = findPost(lang, params);
      if (!post) notFound();
      return ogImage({
        eyebrow: `${post.category} · ${formatDate(post.date, lang)}`,
        title: post.title,
        accent: `${t.blog.por} ${post.author}`,
        withPhoto: false,
      });
    },
  };
}

export function episodeImage(lang: Lang) {
  return {
    alt: siteCopy(lang).seo.imagenPodcasts.alt,
    render: async (id: string) => {
      const episode = findEpisode(lang, id);
      if (!episode) notFound();
      const thumbnail = await readFile(path.join(process.cwd(), "../db/img/podcasts", path.basename(episode.image)));
      const jpeg = await sharp(thumbnail).resize(ogSize.width, ogSize.height, { fit: "cover" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
      return new Response(new Uint8Array(jpeg), { headers: { "Content-Type": ogContentType } });
    },
  };
}
