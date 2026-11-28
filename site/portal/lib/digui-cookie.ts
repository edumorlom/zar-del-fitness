/** Indicio para el menú mientras carga Clerk. La identidad del chat se verifica en el servidor. */
export const signedIn = (cookies: string) => /(?:^|;\s*)__client_uat(?:_[\w-]+)?=[1-9]/.test(cookies);

/** Incluye la cookie de sesión con sufijo que usa Clerk en algunos entornos. */
export const hasClerkSession = (jar: { name: string; value: string }[]) =>
  jar.some(({ name, value }) => /^__session(?:_|$)/.test(name) && value);
