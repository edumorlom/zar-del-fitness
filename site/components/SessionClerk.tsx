"use client";

import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { useEffect } from "react";

function Report({ onChange }: { onChange: (sessionId: string | null) => void }) {
  const { isLoaded, isSignedIn, sessionId } = useAuth();
  useEffect(() => {
    if (isLoaded) onChange(isSignedIn ? sessionId : null);
  }, [isLoaded, isSignedIn, sessionId, onChange]);
  return null;
}

export default function SessionClerk({ onChange }: { onChange: (sessionId: string | null) => void }) {
  return (
    // Sin los formularios de Clerk (prefetchUI), que en el sitio no se muestran
    <ClerkProvider prefetchUI={false} signInUrl="/portal/ingresar" signUpUrl="/portal/ingresar">
      <Report onChange={onChange} />
    </ClerkProvider>
  );
}
