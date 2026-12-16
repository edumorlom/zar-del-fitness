"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

export function Filters({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(typing.current), []);
  return (
    <form
      className="filters"
      role="search"
      onChange={(e) => {
        const form = e.currentTarget;
        clearTimeout(typing.current);
        if ((e.target as HTMLElement).tagName === "SELECT") return form.requestSubmit();
        // Navegación del lado del cliente: el campo no se recarga, así no pierde el foco ni lo que se está escribiendo
        typing.current = setTimeout(() => {
          const params = new URLSearchParams(new FormData(form) as unknown as string[][]);
          router.replace(`?${params}`, { scroll: false });
        }, 300);
      }}
    >
      {children}
    </form>
  );
}
