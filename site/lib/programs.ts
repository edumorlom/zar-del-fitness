import planes from "@db/planes.json";
import { text, thousands, type Lang } from "./i18n";
import { whatsapp } from "./site-address";
import { siteCopy, type SiteCopy } from "./site-copy";

export type ProgramArtVariant = "online" | "premium" | "general" | "reto";

type Txt = string | { es: string; en: string };
type Txts = string[] | { es: string[]; en: string[] };

type Plan = {
  id: string;
  nombre: Txt;
  nombreEnInicio?: Txt;
  etiqueta: Txt;
  precios: { monto: number; moneda: string }[];
  periodo?: string;
  resumen: Txt;
  descripcion?: Txt;
  destacados?: Txts;
  incluye?: { titulo: Txt; texto?: Txt }[];
};

const plans = planes as Plan[];

function plan(id: string) {
  const found = plans.find((p) => p.id === id);
  if (!found) throw new Error(`No existe el plan "${id}" en db/planes.json`);
  return found;
}

const cards: {
  id: string;
  art: ProgramArtVariant;
  cta: "inscribirme" | "quieroEmpezar";
  message: keyof SiteCopy["whatsapp"];
  featured?: boolean;
}[] = [
  { id: "reto-online", art: "online", cta: "inscribirme", message: "retoOnline" },
  { id: "premium", art: "premium", cta: "inscribirme", message: "premium", featured: true },
  { id: "general", art: "general", cta: "inscribirme", message: "general" },
  { id: "reto-internacional", art: "reto", cta: "quieroEmpezar", message: "internacional" },
];

export function programContent(lang: Lang) {
  const t = siteCopy(lang);
  const where = (p: Plan, field: string) => `db/planes.json (plan "${p.id}", ${field})`;

  const programs = cards.map(({ id, art, cta, message, featured }) => {
    const p = plan(id);
    const { monto, moneda } = p.precios[0];
    const pesos = moneda === "ARS";
    const price = thousands(monto, lang);
    const amountWithCode = `${moneda} ${price}`;
    return {
      id,
      homeLabel: text(p.nombreEnInicio ?? p.nombre, lang, where(p, p.nombreEnInicio ? "nombreEnInicio" : "nombre")),
      shortPrice: pesos && lang === "es" ? `$${price}` : amountWithCode,
      displayPrice: pesos ? `$${price} ARS` : amountWithCode,
      tag: text(p.etiqueta, lang, where(p, "etiqueta")),
      title: text(p.nombre, lang, where(p, "nombre")),
      amount: monto,
      currencyCode: moneda,
      currency: pesos ? "$" : moneda,
      price,
      suffix: pesos ? moneda : undefined,
      monthly: p.periodo === "por mes",
      desc: text(p.resumen, lang, where(p, "resumen")),
      features: p.destacados ? text(p.destacados, lang, where(p, "destacados")) : [],
      art: { variant: art, label: t.programas.ilustraciones[art] },
      cta: { label: t.programas[cta], href: whatsapp(t.whatsapp[message]) },
      featured,
    };
  });

  const premium = plan("premium");
  const vipNote = premium.descripcion ? text(premium.descripcion, lang, where(premium, "descripcion")) : "";
  const perks = (premium.incluye ?? []).map(({ titulo, texto }, i) => ({
    title: text(titulo, lang, where(premium, `incluye[${i}].titulo`)),
    text: texto ? text(texto, lang, where(premium, `incluye[${i}].texto`)) : "",
  }));

  const online = programs.find((p) => p.id === "reto-online")!;
  return {
    programs,
    vipNote,
    perks,
    onlineOffer: { price: online.shortPrice, href: online.cta.href },
    heroChips: programs.map((p) => ({ label: p.homeLabel, value: p.shortPrice })),
  };
}
