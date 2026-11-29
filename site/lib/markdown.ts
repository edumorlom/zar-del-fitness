// Los archivos Markdown de db/ (las notas del blog, los términos y la privacidad): un encabezado entre "---" con una
// línea "clave: valor" por dato, y después el texto. Se leen durante el build; si falta algo, el build avisa cuál.

import { readFileSync } from "node:fs";
import path from "node:path";
import type { Lang } from "./i18n";

export const markdownPath = (collection: "blog" | "legal", lang: Lang, file = "") =>
  path.join("..", "db", collection, lang === "en" ? "en" : "", file);

type Frontmatter<K extends string> = { meta: Record<K, string> & Partial<Record<string, string>>; body: string };

export function readFrontmatter<K extends string>(file: string, keys: readonly K[], dateKey: K): Frontmatter<K> {
  const where = file.replace(/^\.\.[/\\]/, "");
  const raw = readFileSync(file, "utf-8").replace(/\r\n/g, "\n");
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw new Error(`${where}: falta el encabezado entre "---"`);

  const meta: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  for (const key of keys) if (!meta[key]) throw new Error(`${where}: falta "${key}" en el encabezado`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta[dateKey])) throw new Error(`${where}: la fecha va como 2026-10-03`);

  return { meta: meta as Frontmatter<K>["meta"], body: match[2] };
}
