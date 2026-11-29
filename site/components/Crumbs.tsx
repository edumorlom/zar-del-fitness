import type { Lang } from "@/lib/i18n";
import { routes } from "@/lib/public-routes";
import { siteCopy } from "@/lib/site-copy";

export type Crumb = { name: string; path: string };

export function Crumbs({ lang, items, className }: { lang: Lang; items: Crumb[]; className: string }) {
  const { general } = siteCopy(lang);
  return (
    <nav aria-label={general.migasDePan} className={className}>
      <ol>
        <li>
          <a href={routes.home[lang]}>{general.inicio}</a>
        </li>
        {items.map((c, i) =>
          i === items.length - 1 ? (
            <li key={c.path} aria-current="page">
              {c.name}
            </li>
          ) : (
            <li key={c.path}>
              <a href={c.path}>{c.name}</a>
            </li>
          )
        )}
      </ol>
    </nav>
  );
}
