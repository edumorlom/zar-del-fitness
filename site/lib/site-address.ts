import gimnasio from "../../db/gimnasio.json" with { type: "json" };

export const siteUrl = `https://${gimnasio.sitioWeb}`;
export const portalUrl = `${siteUrl}/portal`;
export const portalLogin = `${portalUrl}/ingresar`;
export const abs = (path: string) => new URL(path, siteUrl).href;

const { calle, barrio, ciudad } = gimnasio.direccion;
export const gymStreet = `${calle}, ${barrio}`;
export const gymAddress = `${gymStreet}, ${ciudad}`;

const waNumber = gimnasio.whatsapp.replace(/\D/g, "");
export const whatsapp = (message?: string) =>
  `https://wa.me/${waNumber}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
