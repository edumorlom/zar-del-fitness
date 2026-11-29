"use client";

import { gymYear } from "@/lib/gym-time";
import { useSyncExternalStore } from "react";

/** Año actual en Buenos Aires (no en la zona de quien mira), calculado en el cliente (evita Date durante el prerender). */
const noop = () => () => {};
export function Year({ fallback }: { fallback: string }) {
  const year = useSyncExternalStore(noop, gymYear, () => fallback);
  return <>{year}</>;
}
