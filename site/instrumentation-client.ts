import { isPortalPath } from "@/lib/portal-path";
import { replayUrl } from "@/lib/replay-url";
import posthog from "posthog-js";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
const isPortal = isPortalPath(window.location.pathname);

if (token) {
  posthog.init(token, {
    api_host: host || "https://us.i.posthog.com",
    defaults: "2026-08-30",
    capture_pageview: isPortal ? false : "history_change",
    capture_pageleave: !isPortal,
    autocapture: false,
    respect_dnt: true,
    disable_capture_url_hashes: true,
    mask_personal_data_properties: true,
    custom_personal_data_properties: ["c", "t", "token", "redirect_url", "__clerk_ticket"],
    enable_recording_console_log: false,
    capture_performance: false,
    session_recording: {
      maskAllInputs: true,
      maskTextSelector: "*",
      maskAllElementAttributes: true,
      // Un archivo, una foto, un gráfico o un iframe puede revelar datos sin mostrar texto.
      blockSelector: 'img, picture, video, audio, canvas, svg, iframe, object, embed, script, select, input[type="file"], input[type="checkbox"], input[type="radio"]',
      captureCanvas: { recordCanvas: false },
      recordCrossOriginIframes: false,
      captureJsonLd: false,
      recordHeaders: false,
      recordBody: false,
      maskCapturedNetworkRequestFn: (request) => {
        if (request.method || request.entryType) return null;
        const name = replayUrl(request.name, window.location.origin);
        return name ? { ...request, name } : null;
      },
    },
    person_profiles: "identified_only",
    capture_exceptions: Boolean(host) || !isPortal,
    // Sin el host, el portal sólo envía los datos necesarios para la reproducción.
    before_send: (event) => isPortal && !host && event.event !== "$snapshot" ? null : event,
    debug: process.env.NODE_ENV === "development",
  });
}
