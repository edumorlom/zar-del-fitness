"use client";

import { useClerk } from "@clerk/nextjs";
import { useCallback } from "react";
import posthog from "posthog-js";
import { Icon } from "@/components/Icon";

export function usePortalSignOut() {
  const { signOut } = useClerk();
  return useCallback(() => {
    if (posthog.__loaded) posthog.reset();
    void signOut({ redirectUrl: "/portal/ingresar" });
  }, [signOut]);
}

export function SignOut({ label = "Salir" }: { label?: string }) {
  const signOut = usePortalSignOut();
  return (
    <button className="icon-btn" aria-label={label} title={label} onClick={signOut}>
      <Icon name="logout" />
    </button>
  );
}
