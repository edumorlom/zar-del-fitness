import { content } from "@/lib/content";
import { otherLang, type Lang } from "@/lib/i18n";
import { siteCopy } from "@/lib/site-copy";

export function headerContent(lang: Lang, alternate: string) {
  const { t, pages, nav, links, onlineOffer } = content(lang);
  const other = otherLang(lang);
  return {
    home: pages.home,
    nav,
    announce: { ...onlineOffer, text: t.encabezado.anuncio, cta: t.encabezado.anuncioBoton },
    waInfo: links.waInfo,
    login: { label: t.encabezado.ingresar, signedInLabel: t.encabezado.miPortal, href: links.portal },
    labels: {
      logo: t.encabezado.logo,
      nav: t.encabezado.menuPrincipal,
      navMobile: t.encabezado.menuMovil,
      open: t.encabezado.abrirMenu,
      close: t.encabezado.cerrarMenu,
      write: t.encabezado.escribinos,
    },
    language: { href: alternate, lang: other, label: siteCopy(other).general.leerEn },
  };
}
