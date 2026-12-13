"use client";

import { useEffect, useState } from "react";
import { DiguiWidget } from "~/components/DiguiWidget";
import { CHAT_HOST } from "~/lib/digui-config";
import type { ChatIdentity } from "~/lib/digui-widget";
import { useSiteSessionKey } from "./Session";

export function PublicChat() {
  const session = useSiteSessionKey();
  // Al salir se retira la identidad anterior mientras se consulta la sesión nueva.
  return <WidgetSession key={session ?? "guest"} />;
}

function WidgetSession() {
  const [identity, setIdentity] = useState<ChatIdentity | null>(null);

  useEffect(() => {
    if (window.location.host !== CHAT_HOST) return;
    let pending: AbortController;
    async function refresh() {
      pending?.abort();
      const request = new AbortController();
      pending = request;
      try {
        const response = await fetch("/digui/chat-identity/", { cache: "no-store", signal: request.signal });
        const value: ChatIdentity | null = response.ok ? await response.json() : {};
        if (!request.signal.aborted) setIdentity(value);
      } catch {
        if (!request.signal.aborted) setIdentity({});
      }
    }
    // Al volver de otra pestaña o del historial puede haber cambiado la cuenta.
    const recheck = () => {
      setIdentity(null);
      void refresh();
    };
    const onVisible = () => { if (document.visibilityState === "visible") recheck(); };
    const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) recheck(); };
    void refresh();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      pending.abort();
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  // Sólo la sesión vigente le pasa su identidad al chat, nunca el script que queda en la página.
  return identity && <DiguiWidget {...identity} embedIdentity={false} />;
}
