import posthog from "posthog-js";

// La grabación enmascarada sólo requiere el token. Identificar cuentas y enviar eventos
// explícitos del portal sigue requiriendo el host que habilitaba esos eventos.
export const portalAnalytics = () => process.env.NEXT_PUBLIC_POSTHOG_HOST && posthog.__loaded ? posthog : undefined;
