// /archivos sigue sirviendo los enlaces guardados por el portal anterior.
export const isPortalPath = (path: string) => /^\/(?:portal|archivos)(?:\/|$)/.test(path);
export const SIGN_OUT = { label: "Cerrar sesión", href: "/portal/salir" };
