import type Lenis from "lenis";

let lenis: Lenis | null = null;
const locks = new Set<symbol>();

// El navegador intenta saltar al fragmento durante el parseo, antes de que GSAP mida las secciones fijas.
export const scrollTopScript =
  'history.scrollRestoration="manual";if(location.hash){document.documentElement.dataset.initialHash=location.hash;history.replaceState(null,"",location.pathname+location.search)}';

export function anchorTarget(hash: string) {
  if (!hash || hash === "#" || hash === "#top") return 0;
  const id = hash.slice(1);
  try {
    return document.getElementById(decodeURIComponent(id));
  } catch (error) {
    if (error instanceof URIError) return document.getElementById(id);
    throw error;
  }
}

export const scroll = {
  set(instance: Lenis | null) {
    lenis = instance;
    if (locks.size) lenis?.stop();
  },
  lock() {
    const owner = Symbol();
    locks.add(owner);
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    return () => {
      if (!locks.delete(owner) || locks.size) return;
      lenis?.start();
      document.documentElement.style.overflow = "";
    };
  },
  to(target: HTMLElement | number) {
    if (lenis) lenis.scrollTo(target, { duration: 1.4 });
    else if (typeof target === "number") window.scrollTo({ top: target, behavior: "instant" });
    else target.scrollIntoView({ behavior: "instant", block: "start" });
  },
};

export function restoreInitialAnchor() {
  const { dataset } = document.documentElement;
  if (!dataset.initialHash) return;
  let active = true;
  let frame = 0;
  document.fonts.ready.then(() => {
    if (!active) return;
    frame = requestAnimationFrame(() => {
      const target = anchorTarget(dataset.initialHash!);
      delete dataset.initialHash;
      if (target !== null) scroll.to(target);
    });
  });
  return () => {
    active = false;
    cancelAnimationFrame(frame);
  };
}
