// IndexNow sólo acepta URLs del dominio que publica el archivo de la clave.
import { existsSync, readdirSync, readFileSync } from "node:fs";

import { siteUrl } from "../lib/site-address.ts";

const { origin, host } = new URL(siteUrl);
const args = process.argv.slice(2);
const dryRun = args.includes("--dry-run");
const before = args.find((a) => !a.startsWith("--"));

/** { url: lastmod } de un sitemap.xml. */
function read(file) {
  const xml = readFileSync(file, "utf8");
  const pages = {};
  for (const [, entry] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (loc && new URL(loc).host === host) pages[loc] = entry.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1] ?? "";
  }
  return pages;
}

const now = read(new URL("../.next/server/app/sitemap.xml.body", import.meta.url).pathname);
const old = before && existsSync(before) ? read(before) : {};
const changed = [...Object.keys(now).filter((url) => old[url] !== now[url]), ...Object.keys(old).filter((url) => !(url in now))];

const keyFile = readdirSync(new URL("../public", import.meta.url)).find((f) => /^[0-9a-f]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("Falta la clave de IndexNow: public/<32 caracteres hexadecimales>.txt");
const key = keyFile.replace(/\.txt$/, "");

if (!changed.length) {
  console.log("IndexNow: ninguna página cambió.");
  process.exit(0);
}
console.log(`IndexNow: ${changed.length} página(s)${dryRun ? " (--dry-run, no se avisa)" : ""}:\n${changed.join("\n")}`);
if (dryRun) process.exit(0);

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host, key, keyLocation: `${origin}/${keyFile}`, urlList: changed }),
}).catch((err) => ({ ok: false, status: err.message }));

if (res.ok) console.log(`IndexNow: avisado (${res.status}).`);
else console.log(`::warning::IndexNow no aceptó el aviso (${res.status}). El sitio se publicó igual.`);
