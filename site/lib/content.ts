import equipo from "@db/equipo.json";
import gimnasio from "@db/gimnasio.json";
import preguntas from "@db/preguntas.json";
import trayectoria from "@db/trayectoria.json";
import type { IconName } from "@/components/Icon";
import { fill, locales, text, thousands, type Lang } from "./i18n";
import { programContent } from "./programs";
import { openingHours } from "./opening-hours";
import { pagePaths } from "./public-routes";
import { gymAddress, gymStreet, portalUrl, whatsapp } from "./site-address";
import { siteCopy } from "./site-copy";
import { galleryRows } from "./gallery";
import { imageSize } from "./image-size";
import { youtubeId } from "./youtube.mjs";

const { calle, barrio, ciudad, codigoPostal } = gimnasio.direccion;
const mapsQuery = encodeURIComponent(`${calle}, ${barrio}, Buenos Aires`);

export const business = {
  name: gimnasio.nombre,
  gym: gimnasio.gimnasio,
  /** El nombre de la ficha de Google Maps, tal cual: Google cruza el negocio por nombre, dirección y teléfono. */
  googleName: gimnasio.nombreEnGoogle,
  phone: gimnasio.whatsapp.replace(/[^+\d]/g, ""),
  street: calle,
  city: ciudad,
  postalCode: codigoPostal,
  lat: gimnasio.coordenadas.latitud,
  lng: gimnasio.coordenadas.longitud,
  googleMaps: gimnasio.googleMaps,
};

const socialIcons: Record<string, IconName> = {
  Instagram: "ig",
  Facebook: "fb",
  YouTube: "yt",
  TikTok: "tt",
  "X (Twitter)": "x",
};

export const socials = gimnasio.redes.map(({ red, url }) => {
  const icon = socialIcons[red];
  if (!icon) throw new Error(`Falta el ícono de "${red}" (db/gimnasio.json) en site/lib/content.ts`);
  return { label: red, icon, href: url };
});

export const videos = {
  trailer: "QyVRVi3y6IQ",
  historia: "eZF-MLaF45g",
};

export const stats = { peopleEvaluated: gimnasio.personasEvaluadas };

/**
 * Quién es el titular del negocio, para el pie (Res. 270/2020: nombre, CUIT y domicilio antes de contratar), de
 * db/gimnasio.json (legal). Mientras falte el titular o el CUIT, el pie no muestra la línea.
 */
export const legalHolder =
  gimnasio.legal.titular && gimnasio.legal.cuit
    ? { titular: gimnasio.legal.titular, cuit: gimnasio.legal.cuit, domicilio: gymAddress }
    : null;

function build(lang: Lang) {
  const t = siteCopy(lang);
  const pages = pagePaths(lang);
  const home = pages.home;
  const links = {
    hashtag: `https://www.instagram.com/explore/tags/${gimnasio.hashtag.replace(/^#/, "").toLowerCase()}/`,
    directions: `https://www.google.com/maps/dir/?api=1&destination=${mapsQuery}`,
    // Centrado en las coordenadas y sin el marcador de Google: el pin dorado del centro marca el gimnasio.
    mapEmbed: `https://www.google.com/maps?ll=${business.lat},${business.lng}&z=15&output=embed`,
    googleMaps: gimnasio.googleMaps,
    waInfo: whatsapp(t.whatsapp.informacion),
    waPresencial: whatsapp(t.whatsapp.presencial),
    waDudas: whatsapp(t.whatsapp.dudas),
    // Por /idioma/: el portal queda en el idioma de la página de donde se entró (app/(portal)/portal/idioma/[lang]).
    portal: `${portalUrl}/idioma/${lang}`,
    // El formulario de reclamos de la Ventanilla Única Federal (Res. 274/2021) y Defensa al Consumidor de la Ciudad (Ley 2244).
    consumidor: "https://www.argentina.gob.ar/produccion/defensadelconsumidor/formulario",
    consumidorCaba: "https://buenosaires.gob.ar/defensaconsumidor",
    /** El QR del formulario 960/D de ARCA (db/gimnasio.json, legal.dataFiscal): si no está, el pie no lo muestra. */
    dataFiscal: gimnasio.legal.dataFiscal || null,
  };

  const contact = {
    phone: gimnasio.whatsapp,
    phoneHref: whatsapp(),
    street: gymStreet,
    address: gymAddress,
    gym: `${gimnasio.gimnasio} · ${t.general.gimnasioExclusivo}`,
  };

  // Con el inicio adelante ("/#faq") para que también funcionen desde las otras páginas. El mismo menú lo usa el
  // portal de socios (portal/components/SiteHeader.tsx).
  const nav = [
    { href: `${home}#top`, label: t.menu.principal },
    { href: `${home}#faq`, label: t.menu.faq },
    { href: pages.blog, label: t.menu.blog },
    { href: pages.podcasts, label: t.menu.podcasts },
  ];

  const press = trayectoria.prensa.map((p, i) => ({
    src: p.medio,
    title: text(p.titulo, lang, `db/trayectoria.json prensa[${i}].titulo`),
    kind: text(p.tipo, lang, `db/trayectoria.json prensa[${i}].tipo`),
    isAward: p.premio === true,
    href: p.link,
  }));

  const featured = trayectoria.prensa.find((p) => p.destacadoEnInicio);
  const featuredPress = featured && {
    label: text(featured.destacadoEnInicio, lang, "db/trayectoria.json prensa.destacadoEnInicio"),
    title: text(featured.titulo, lang, "db/trayectoria.json prensa.titulo"),
    href: featured.link,
    videoId: featured.link ? youtubeId(featured.link) : undefined,
  };

  const team = equipo.map((m) => {
    const field = (f: string) => `db/equipo.json (${m.id}, ${f})`;
    return {
      id: m.id,
      nickname: "apodo" in m ? text(m.apodo, lang, field("apodo")) : undefined,
      certifications: "certificaciones" in m ? text(m.certificaciones, lang, field("certificaciones")) : undefined,
      credentials: ("credenciales" in m ? m.credenciales : []).map((c, i) => ({
        title: text(c.titulo, lang, field(`credenciales[${i}].titulo`)),
        issuer: "otorgadaPor" in c ? c.otorgadaPor : undefined,
      })),
      role: text(m.rol, lang, field("rol")),
      name: m.nombre,
      bio: text(m.bio, lang, field("bio")),
      img: { src: m.imagen, ...imageSize(m.imagen) },
      handle: m.instagram,
      handleHref: m.instagram && `https://www.instagram.com/${m.instagram.replace(/^@/, "")}/`,
    };
  });

  const faqs = preguntas.map(({ pregunta, respuesta }, i) => ({
    q: text(pregunta, lang, `db/preguntas.json [${i}].pregunta`),
    a: text(respuesta, lang, `db/preguntas.json [${i}].respuesta`),
  }));

  return {
    lang,
    locale: locales[lang],
    t,
    pages,
    links,
    hashtag: { text: gimnasio.hashtag, href: links.hashtag },
    googleReviews: {
      score: gimnasio.resenasGoogle.puntaje.toLocaleString(locales[lang].intl),
      count: gimnasio.resenasGoogle.cantidad,
      verifiedLabel: fill(t.resultados.googleEtiqueta, {
        cantidad: gimnasio.resenasGoogle.cantidad,
      }),
      text: fill(t.resultados.google, {
        puntaje: gimnasio.resenasGoogle.puntaje.toLocaleString(locales[lang].intl),
        cantidad: gimnasio.resenasGoogle.cantidad,
      }),
      href: gimnasio.googleMaps,
    },
    contact,
    nav,
    ...programContent(lang),
    transformations: galleryRows(t.resultados),
    schedule: openingHours(lang, t.horario),
    press,
    featuredPress,
    team,
    faqs,
    peopleEvaluated: thousands(gimnasio.personasEvaluadas, lang),
  };
}

export type Content = ReturnType<typeof build>;

const built = new Map<Lang, Content>();

export function content(lang: Lang): Content {
  if (!built.has(lang)) built.set(lang, build(lang));
  return built.get(lang)!;
}
