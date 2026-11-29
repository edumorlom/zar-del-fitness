"use client";

import { Component, createContext, lazy, Suspense, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { signedIn } from "~/lib/clerk-cookies";

// Clerk se carga después de la página. Mientras responde o si falla, el menú usa __client_uat.
// Se consulta incluso sin esa cookie porque puede faltar con una sesión iniciada.
const KEY = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

// undefined mientras responde Clerk, null sin sesión y el id de la sesión activa en los demás casos.
const ClerkSession = createContext<string | null | undefined>(undefined);

const noop = () => () => {};
const cookieSays = () => signedIn(document.cookie);

const SessionClerk = lazy(() => import("./SessionClerk"));

class ClerkFallback extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function SiteSession({ children }: { children: React.ReactNode }) {
  const [sessionId, setSessionId] = useState<string | null>();
  const [load, setLoad] = useState(false);

  useEffect(() => {
    if (!KEY) return;
    let live = true;
    const start = () => (window.requestIdleCallback ?? window.setTimeout)(() => live && setLoad(true));
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      live = false;
      window.removeEventListener("load", start);
    };
  }, []);

  return (
    <ClerkSession.Provider value={sessionId}>
      {children}
      {load && (
        <ClerkFallback>
          <Suspense fallback={null}>
            <SessionClerk onChange={setSessionId} />
          </Suspense>
        </ClerkFallback>
      )}
    </ClerkSession.Provider>
  );
}

export function useSiteSessionKey() {
  const sessionId = useContext(ClerkSession);
  const cookie = useSyncExternalStore(noop, cookieSays, () => false);
  return sessionId === undefined ? (cookie ? "pending" : null) : sessionId;
}

export function useSignedIn() {
  return Boolean(useSiteSessionKey());
}
