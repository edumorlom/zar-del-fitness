import textos from "@db/textos.json";
import { checkTranslated, localize, type Lang } from "./i18n";

checkTranslated(textos, "db/textos.json", ["numero"]);
const translations = {
  es: localize(textos, "es", "db/textos.json"),
  en: localize(textos, "en", "db/textos.json"),
};
export type SiteCopy = (typeof translations)[Lang];
export const siteCopy = (lang: Lang) => translations[lang];
