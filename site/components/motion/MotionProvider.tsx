"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { SmoothScroll } from "./SmoothScroll";
import { ScrollProgress } from "./ScrollProgress";
import { VideoModal } from "./VideoModal";

export type VideoPage = { url: string; title: string };

type MotionState = {
  /** Abre un video de YouTube en el modal. Con `page`, la URL pasa a ser la del video mientras está abierto. */
  openVideo: (youtubeId: string, page?: VideoPage) => void;
};

const MotionContext = createContext<MotionState>({ openVideo: () => {} });

export const useMotion = () => useContext(MotionContext);

type MotionLabels = React.ComponentProps<typeof VideoModal>["labels"];

export function MotionProvider({ labels, children, nativeScroll = false }: { labels: MotionLabels; children: React.ReactNode; nativeScroll?: boolean }) {
  const [video, setVideo] = useState<string | null>(null);
  const pageTitle = useRef("");

  // Un video con su página (un episodio del podcast) suma una entrada al historial con su URL: se puede compartir o
  // recargar (va a su página), y "atrás" lo cierra. history.pushState lo integra al router de Next.js.
  const openVideo = useCallback((id: string, page?: VideoPage) => {
    setVideo(id);
    if (!page) return;
    pageTitle.current = document.title;
    history.pushState({ video: id, title: page.title }, "", page.url);
    document.title = page.title;
  }, []);
  const closeVideo = useCallback(() => {
    setVideo(null);
    if (history.state?.video) history.back();
  }, []);
  useEffect(() => {
    // Recargada con un video abierto, la página ya es la del video: su entrada del historial deja de abrirlo.
    if (history.state?.video) history.replaceState({ ...history.state, video: undefined, title: undefined }, "");
    const onPopState = () => {
      const state = history.state;
      if (state?.video) {
        setVideo(state.video);
        document.title = state.title;
      } else if (pageTitle.current) {
        setVideo(null);
        document.title = pageTitle.current;
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const value = useMemo(() => ({ openVideo }), [openVideo]);

  return (
    <MotionContext.Provider value={value}>
      {!nativeScroll && <><SmoothScroll /><ScrollProgress /></>}
      {children}
      <VideoModal id={video} onClose={closeVideo} labels={labels} />
    </MotionContext.Provider>
  );
}
