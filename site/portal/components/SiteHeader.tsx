import { Header, type PortalMenu } from "@/components/Header";
import { headerContent } from "@/components/header-content";
import { abs } from "@/lib/site-address";
import { routes } from "@/lib/public-routes";
import { otherLang, type Lang } from "@/lib/i18n";

/**
 * El mismo menú que el sitio (components/Header.tsx, con sus textos de db/), con el botón del portal. Con `lang` (lo que
 * ve el cliente), en ese idioma y el ES/EN cambia el del portal; sin él (el equipo), en castellano y EN lleva al sitio en inglés.
 */
export function SiteHeader({ login, portal, lang }: { login?: { label: string; href: string }; portal?: PortalMenu; lang?: Lang }) {
  const language = lang ?? "es";
  const alternate = lang ? `/portal/idioma/${otherLang(lang)}` : abs(routes.home.en);
  const header = headerContent(language, alternate);
  const nav = header.nav.map((item) => ({ ...item, href: abs(item.href) }));
  return <Header {...header} announce={undefined} home={abs(header.home)} nav={nav} login={login} portal={portal} />;
}
