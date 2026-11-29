"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { CHAT_PASS_PATH, DIGUI_ORIGIN, DIGUI_RECEPTIONIST } from "~/lib/digui-config";

type Chat = { identify(params: Record<string, string>, exp: number, signature: string): void };
export type ChatIdentity = { customerId?: string; exp?: number; signature?: string };

export function DiguiWidget({ customerId, exp, signature, embedIdentity = true }: ChatIdentity & { embedIdentity?: boolean }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const chat = (window as Window & { diguiChat?: Chat }).diguiChat;
    chat?.identify(customerId ? { customer_id: customerId } : {}, exp ?? 0, signature ?? "");
    return () => chat?.identify({}, 0, "");
  }, [ready, customerId, exp, signature]);

  return (
    <Script
      src={`${DIGUI_ORIGIN}/chat.js`}
      data-receptionist={DIGUI_RECEPTIONIST}
      data-params={embedIdentity && customerId ? JSON.stringify({ customer_id: customerId }) : undefined}
      data-exp={embedIdentity ? exp : undefined}
      data-signature={embedIdentity ? signature : undefined}
      data-pass-url={CHAT_PASS_PATH}
      async
      strategy={signature ? "afterInteractive" : "lazyOnload"}
      onReady={() => setReady(true)}
    />
  );
}
