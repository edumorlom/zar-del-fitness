"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function ScrollTable({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      setEdges({ left: el.scrollLeft > 2, right: el.scrollLeft < max - 2 });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, []);

  return (
    <div className="card table-scroll" data-more-left={edges.left || undefined} data-more-right={edges.right || undefined}>
      <div className="table-wrap" ref={ref} tabIndex={edges.left || edges.right ? 0 : undefined}>
        {children}
      </div>
    </div>
  );
}
