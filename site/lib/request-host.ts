import { siteUrl } from "./site-address.ts";

// Railway entrega el dominio original en x-forwarded-host, delante de los proxies intermedios.
export function requestHost(headers: Pick<Headers, "get">) {
  const host = headers.get("x-forwarded-host") ?? headers.get("host") ?? "";
  return host.split(",")[0].trim().toLowerCase();
}

export const isLocalhost = (host: string) => /^localhost(:\d+)?$/.test(host);
export const siteOrigin = (host: string) => isLocalhost(host) ? `http://${host}` : siteUrl;

export function isSiteAlias(host: string) {
  const name = host.replace(/:\d+$/, "");
  return name.startsWith("www.") || name === "zardelfitness.com";
}
