"use client";

import Script from "next/script";
import { useEffect } from "react";
import { CHAT_PASS_PATH, DIGUI_ORIGIN, DIGUI_RECEPTIONIST } from "~/lib/digui-config";
import { syncChatIdentity, type ChatIdentity } from "~/lib/digui-widget";

export function DiguiWidget({ customerId, exp, signature, embedIdentity = true }: ChatIdentity & { embedIdentity?: boolean }) {
  useEffect(() => syncChatIdentity(window, { customerId, exp, signature }), [customerId, exp, signature]);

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
    />
  );
}
