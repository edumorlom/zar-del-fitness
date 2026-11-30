import { isPortalPath } from "./portal-path";

const isLogin = (path: string) => /^\/portal\/ingresar(?:\/|$)/.test(path);
const signInLabels = new Set([
  "Correo electrónico", "Email address", "Contraseña", "Password", "Continuar", "Continue",
  "Continuar con Google", "Continue with Google", "Iniciar sesión", "Sign in", "o", "or",
]);

export function maskReplayText(text: string, element?: HTMLElement): string {
  if (!element || element.closest("input, textarea, select, [contenteditable], .ph-mask, .ph-no-capture")) return "";

  // Clerk también muestra correos y nombres de cuentas guardadas dentro del formulario.
  if (element.closest(".signin")) return signInLabels.has(text.trim()) ? text : "";
  return element.closest("[data-replay-public], [data-public-site] main, [data-public-site] footer, main.login, .side__nav") ? text : "";
}

// En las fichas privadas algunas clases incluyen sexo, estado de pago o de salud.
const portalLayoutClasses = new Set([
  "admin", "admin-header", "admin__main", "side", "container", "portal", "portal-bar",
  "page-head", "page-head__title", "page-head__sub", "page-head__actions", "site-backdrop",
  "card", "panel", "btn", "btn--ghost", "btn--gold", "btn--sm", "label", "field",
  "eyebrow", "muted", "strong", "chip", "pill", "mono", "sr-only",
]);

export function maskReplayAttribute(name: string, value: string, element?: Element): string {
  if (name === "class") {
    const path = window.location.pathname;
    if (!isPortalPath(path) || isLogin(path)) return value;
    return value.split(/\s+/).filter((token) => portalLayoutClasses.has(token)).join(" ");
  }

  // rrweb guarda el CSS en _cssText, o conserva el enlace si no pudo leer la hoja.
  if (element instanceof HTMLLinkElement && element.rel === "stylesheet") {
    const href = element.href.split(/[?#]/, 1)[0];
    const origin = window.location.origin;
    if (href.startsWith(origin + "/") && /^\/_next\/static\/(?:chunks|css)\/[\w.-]+\.css$/.test(href.slice(origin.length))) {
      if (name === "_cssText" && !element.hasAttribute(name)) return value;
      if (name === "rel") return "stylesheet";
      if (name === "href") return href;
    }
  }

  if ((name === "rr_width" || name === "rr_height") && /^\d+(?:\.\d+)?px$/.test(value)) return value;
  if (["data-open", "data-hidden", "data-scrolled", "aria-expanded", "aria-hidden"].includes(name) && (value === "true" || value === "false")) return value;
  return "";
}
