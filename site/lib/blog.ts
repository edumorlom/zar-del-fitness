// Las notas del blog: un archivo Markdown por nota en db/blog/ (en inglés, en db/blog/en/), con un encabezado entre
// "---" (ver db/README.md). Se leen durante el build. Cada nota se publica en /año/mes/día/archivo/, la misma URL que
// tenía en el sitio anterior, para no perder lo que Google ya había indexado; las de inglés, en /en/año/mes/día/archivo/.

import { readdirSync } from "node:fs";
import { Marked } from "marked";
import { localePath, otherLang, type Lang } from "./i18n";
import { imageSize } from "./image-size";
import { markdownPath, readFrontmatter } from "./markdown";

const KEYS = ["titulo", "fecha", "autor", "categoria", "descripcion", "imagen"] as const;

function blogImageSize(src: string) {
  if (!src.endsWith(".webp")) throw new Error(`${src}: las imágenes del blog van en WebP`);
  return imageSize(src);
}

const marked = new Marked({
  renderer: {
    image({ href, text }) {
      const { w, h } = blogImageSize(href);
      return `<img src="${href}" alt="${text.replace(/"/g, "&quot;")}" width="${w}" height="${h}" loading="lazy" decoding="async">`;
    },
  },
});

export type Post = {
  lang: Lang;
  slug: string;
  title: string;
  date: string;
  author: string;
  category: string;
  description: string;
  listed: boolean;
  image: string;
  imageSize: { w: number; h: number };
  path: string;
  /** En las notas en inglés: el archivo de la nota original en castellano, sin ".md". */
  original?: string;
  html: string;
  words: number;
  minutes: number;
};

function read(lang: Lang, file: string): Post {
  const path = markdownPath("blog", lang, file);
  const { meta, body } = readFrontmatter(path, KEYS, "fecha");
  if (meta.listado !== undefined && meta.listado !== "true" && meta.listado !== "false") {
    throw new Error(`${path}: "listado" debe ser true o false`);
  }
  const slug = file.replace(/\.md$/, "");
  const [year, month, day] = meta.fecha.split("-");
  const words = body.split(/\s+/).filter(Boolean).length;

  return {
    lang,
    slug,
    title: meta.titulo,
    date: meta.fecha,
    author: meta.autor,
    category: meta.categoria,
    description: meta.descripcion,
    listed: meta.listado !== "false",
    image: meta.imagen,
    imageSize: blogImageSize(meta.imagen),
    path: localePath(lang, `/${year}/${month}/${day}/${slug}/`),
    original: meta.original,
    html: marked.parse(body, { async: false }),
    words,
    minutes: Math.max(1, Math.round(words / 200)),
  };
}

const load = (lang: Lang) =>
  readdirSync(markdownPath("blog", lang))
    .filter((f) => f.endsWith(".md"))
    .map((f) => read(lang, f))
    .sort((a, b) => b.date.localeCompare(a.date));

export const posts: Record<Lang, Post[]> = { es: load("es"), en: load("en") };
export const listedPosts = (lang: Lang) => posts[lang].filter((post) => post.listed);

// Cada nota en inglés dice de qué nota en castellano es la traducción ("original" en su encabezado).
const originals = new Map(posts.es.map((post) => [post.slug, post]));
const translations = new Map<Post, Post>();
for (const post of posts.en) {
  const where = `db/blog/en/${post.slug}.md`;
  if (!post.original) throw new Error(`${where}: falta "original" en el encabezado (el archivo de la nota en castellano)`);
  const original = originals.get(post.original);
  if (!original)
    throw new Error(`${where}: "original: ${post.original}" no es ninguna nota de db/blog/`);
  if (translations.has(original))
    throw new Error(`${where}: hay otra nota en inglés con "original: ${post.original}"`);
  translations.set(original, post);
  translations.set(post, original);
}

export type PostParams = { year: string; month: string; day: string; slug: string };

export function postParams(lang: Lang): PostParams[] {
  return posts[lang].map((p) => {
    const [year, month, day] = p.date.split("-");
    return { year, month, day, slug: p.slug };
  });
}

export const findPost = (lang: Lang, { year, month, day, slug }: PostParams) =>
  posts[lang].find((p) => p.slug === slug && p.date === `${year}-${month}-${day}`);

export function postAlternates(post: Post): Record<Lang, string> | undefined {
  const other = translations.get(post);
  return other && ({ [post.lang]: post.path, [otherLang(post.lang)]: other.path } as Record<Lang, string>);
}
