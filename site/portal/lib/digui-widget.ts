export type ChatIdentity = { customerId?: string; exp?: number; signature?: string };

type ChatHost = EventTarget & {
  diguiChat?: { identify(params: Record<string, string>, exp: number, signature: string): void };
};

// Clerk puede cambiar la sesión mientras Next descarga chat.js una sola vez para toda la página.
// El aviso de Digui le llega al widget de la sesión actual aunque otro haya iniciado la descarga.
export function syncChatIdentity(host: ChatHost, { customerId, exp, signature }: ChatIdentity) {
  const identify = () => host.diguiChat?.identify(customerId ? { customer_id: customerId } : {}, exp ?? 0, signature ?? "");
  if (host.diguiChat) identify();
  else host.addEventListener("digui:chat-ready", identify, { once: true });

  return () => {
    host.removeEventListener("digui:chat-ready", identify);
    host.diguiChat?.identify({}, 0, "");
  };
}
