// El portal usa identificadores de clientes en la ruta y firmas de un solo uso en la query.
export function replayUrl(value: string, origin: string): string | undefined {
  let url: URL;
  try {
    url = new URL(value, origin);
  } catch {
    return undefined;
  }
  if (url.origin !== origin) return undefined;
  const path = url.pathname
    .replace(/^(\/(?:portal\/)?archivos)(?:\/.*)?$/, "$1")
    .replace(/^(\/portal\/ingresar)(?:\/.*)?$/, "$1")
    .replace(/(\/portal\/clientes\/)(?!nuevo(?:\/|$))[^/]+/, "$1:id")
    .replace(/(\/evaluaciones\/)[^/]+/, "$1:id");
  return origin + path;
}
