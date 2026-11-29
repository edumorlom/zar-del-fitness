"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { CHAT_PASS_PATH, DIGUI_ORIGIN, DIGUI_RECEPTIONIST } from "~/lib/digui-config";

type Chat = { identify(params: Record<string, string>, exp: number, signature: string): void };
type Identity = { customerId?: string; exp?: number; signature?: string };

export function DiguiWidget({ customerId, exp, signature }: Identity) {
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
      data-params={customerId ? JSON.stringify({ customer_id: customerId }) : undefined}
      data-exp={exp}
      data-signature={signature}
      data-pass-url={CHAT_PASS_PATH}
      async
      strategy={signature ? "afterInteractive" : "lazyOnload"}
      onReady={() => setReady(true)}
    />
  );
}
