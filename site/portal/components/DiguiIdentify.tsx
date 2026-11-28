"use client";

import { useClerk } from "@clerk/nextjs";
import { useEffect } from "react";
import posthog from "posthog-js";
import { Icon } from "@/components/Icon";

type Chat = { identify: (params: Record<string, string>, exp: number, signature: string) => void };
/** El script se carga una sola vez. Al cambiar de cuenta, Digui recibe la identidad de la nueva sesión. */
export function DiguiIdentify({ customerId, exp, signature }: { customerId?: string; exp?: number; signature?: string }) {
  useEffect(() => {
    const chat = () => (window as { diguiChat?: Chat }).diguiChat;
    const send = () => chat()?.identify(customerId ? { customer_id: customerId } : {}, exp ?? 0, signature ?? "");
    const wait = setInterval(() => chat() && (send(), clearInterval(wait)), 300);
    send();
    return () => {
      clearInterval(wait);
      chat()?.identify({}, 0, "");
    };
  }, [customerId, exp, signature]);
  return null;
}

export function PostHogIdentify({ userId, name, email, role }: { userId: number; name: string; email: string; role: string }) {
  useEffect(() => {
    if (posthog.__loaded) posthog.identify(String(userId), { name, email, role });
  }, [userId, name, email, role]);
  return null;
}

export function PostHogSignOut({ label = "Salir" }: { label?: string }) {
  const { signOut } = useClerk();
  const handleSignOut = () => {
    if (posthog.__loaded) posthog.reset();
    void signOut({ redirectUrl: "/portal/ingresar" });
  };

  return (
    <button className="icon-btn" aria-label={label} title={label} onClick={handleSignOut}>
      <Icon name="logout" />
    </button>
  );
}
