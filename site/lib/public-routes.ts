import { localeAlternates, type Lang } from "./i18n";

export const legalPaths = {
  terminos: { es: "/terminos/", en: "/en/terms/" },
  privacidad: { es: "/privacidad/", en: "/en/privacy/" },
} as const;
export type LegalId = keyof typeof legalPaths;
export const LEGAL_IDS = Object.keys(legalPaths) as LegalId[];

export const routes = {
  home: localeAlternates("/"),
  blog: localeAlternates("/blog/"),
  podcasts: localeAlternates("/podcasts/"),
  ...legalPaths,
};

export const pagePaths = (lang: Lang) =>
  Object.fromEntries(Object.entries(routes).map(([name, paths]) => [name, paths[lang]])) as Record<keyof typeof routes, string>;
