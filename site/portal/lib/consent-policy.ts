import type { Lang } from "../../lib/i18n.ts";

/**
 * - terminos: aceptó los términos y condiciones y leyó la política de privacidad.
 * - transferencia: que sus datos se guarden en proveedores de fuera de Argentina (Estados Unidos, que para la AAIP no
 *   tiene protección "adecuada"): consentimiento expreso y aparte (art. 12 de la Ley 25.326 y su Decreto 1558/2001).
 * - salud: consentimiento expreso para sus datos de salud (art. 7 de la Ley 25.326): ficha médica, medidas, fotos.
 * - huella: usar su huella dactilar para entrar al gimnasio (dato biométrico). Si no, se le da otra forma de entrar.
 * - imagen: usar sus fotos (antes y después) en el sitio y las redes (art. 53 del Código Civil y Comercial).
 * - marketing: recibir novedades y promociones por correo. Se puede dar de baja con el link de cada correo.
 */
export const CONSENT_KINDS = ["terminos", "transferencia", "salud", "huella", "imagen", "marketing"] as const;
export type ConsentKind = (typeof CONSENT_KINDS)[number];

const REQUIRED_CONSENTS = ["terminos", "transferencia", "salud"] as const satisfies readonly ConsentKind[];
export const requiredConsent = (kind: ConsentKind) => REQUIRED_CONSENTS.some((k) => k === kind);

export const CONSENT_TEXT: Record<ConsentKind, Record<Lang, { title: string; text: string }>> = {
  terminos: {
    es: {
      title: "Términos y privacidad",
      text: "Leí y acepto los Términos y condiciones y la Política de privacidad de Zar del Fitness.",
    },
    en: {
      title: "Terms and privacy",
      text: "I have read and accept the Zar del Fitness Terms and Conditions and Privacy Policy.",
    },
  },
  transferencia: {
    es: {
      title: "Mis datos en proveedores del exterior",
      text:
        "Consiento que mis datos, incluidos los de salud, se guarden en los proveedores que nombra la Política de privacidad, varios en Estados Unidos, un país que para la Argentina no tiene un nivel de protección adecuado.",
    },
    en: {
      title: "My data with providers abroad",
      text:
        "I consent to my data, including health data, being stored with the providers listed in the Privacy Policy, several of them in the United States, a country Argentina doesn't consider to have an adequate level of protection.",
    },
  },
  salud: {
    es: {
      title: "Mis datos de salud",
      text:
        "Doy mi consentimiento expreso para que Zar del Fitness guarde y use mis datos de salud (declaración de aptitud física o certificado médico, patologías, medicación, medidas, peso, composición corporal y fotos de progreso) sólo para planificar y seguir mi entrenamiento. Los ven mi coach y el equipo a cargo. Puedo retirarlo cuando quiera.",
    },
    en: {
      title: "My health data",
      text:
        "I expressly consent to Zar del Fitness storing and using my health data (fitness declaration or medical certificate, conditions, medication, measurements, weight, body composition and progress photos) only to plan and track my training. Only my coach and the team in charge see it. I can withdraw this at any time.",
    },
  },
  huella: {
    es: {
      title: "Huella para entrar (opcional)",
      text: "Acepto usar mi huella dactilar para entrar al gimnasio. Si no, me dan otra forma de entrar. Se borra del lector cuando dejo de ser cliente.",
    },
    en: {
      title: "Fingerprint entry (optional)",
      text: "I agree to use my fingerprint to enter the gym. If I don't, I'll be given another way in. It is deleted from the reader when I stop being a client.",
    },
  },
  imagen: {
    es: {
      title: "Mis fotos en el sitio y las redes (opcional)",
      text:
        "Autorizo a Zar del Fitness a publicar mis fotos de antes y después, con mi cara y sin mi nombre completo, en su sitio, sus redes y sus publicidades, mientras no retire este permiso. Puedo retirarlo cuando quiera: dentro de los 7 días las sacan del sitio y de sus redes, y no las vuelven a usar.",
    },
    en: {
      title: "My photos on the website and social media (optional)",
      text:
        "I authorize Zar del Fitness to publish my before and after photos, showing my face but not my full name, on its website, social media and ads, until I withdraw this permission. I can withdraw it at any time: within 7 days they will be removed from the website and social media and not used again.",
    },
  },
  marketing: {
    es: { title: "Novedades por correo (opcional)", text: "Quiero recibir novedades, promociones y contenidos por correo. Me puedo dar de baja desde cualquier correo." },
    en: { title: "News by email (optional)", text: "I want to receive news, offers and content by email. I can unsubscribe from any email." },
  },
};

export const CONSENT_SOURCES = ["portal", "equipo"] as const;
type ConsentSource = (typeof CONSENT_SOURCES)[number];
export type Consent = { granted: boolean; version: string; source: ConsentSource; at: string; recorded_by_name: string | null };
export type Consents = Record<ConsentKind, Consent | null>;

export const needsConsent = (state: Consents, version: string) =>
  REQUIRED_CONSENTS.some((k) => !state[k]?.granted) || state.terminos?.version !== version;

export function consentField(kind: ConsentKind, state: Consents, first: boolean) {
  const now = state[kind];
  const locked = kind === "terminos" && !first;
  return {
    disabled: locked,
    defaultChecked: kind === "terminos" ? locked : Boolean(now?.granted),
    required: first && requiredConsent(kind) && !(kind === "salud" && now),
  };
}

export type ConsentEdit =
  | { kind: "client"; form: FormData }
  | { kind: "staff"; form: FormData; by: number }
  | { kind: "unsubscribe" };

export function consentChanges(current: Consents, version: string, edit: ConsentEdit) {
  const first = needsConsent(current, version);
  const changes: { kind: ConsentKind; granted: boolean }[] = [];
  let missing: ConsentKind | null = null;
  for (const kind of CONSENT_KINDS) {
    const before = current[kind];
    const granted = edit.kind !== "unsubscribe" && edit.form.get(kind) === "on";
    if (edit.kind === "unsubscribe" && kind !== "marketing") continue;
    if (edit.kind === "staff" && !granted && !before) continue;
    if (edit.kind === "client") {
      const field = consentField(kind, current, first);
      if (field.disabled) continue;
      if (field.required && !granted) {
        missing = kind;
        break;
      }
    }
    if (before?.granted !== granted || (kind === "terminos" && granted && before.version !== version)) {
      changes.push({ kind, granted });
    }
  }
  const completed = edit.kind === "client" && first && REQUIRED_CONSENTS.every((k) => edit.form.get(k) === "on");
  return { changes: missing ? [] : changes, missing, completed };
}
