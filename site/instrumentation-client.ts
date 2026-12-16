import { isPortalPath } from "@/lib/portal-path";
import { sanitizePostHogEvent } from "@/lib/posthog-events";
import { maskReplayAttribute, maskReplayText } from "@/lib/replay-masking";
import { replayUrl } from "@/lib/replay-url";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
const isPortal = isPortalPath(window.location.pathname);

async function initialize(token: string) {
  const { default: posthog } = await import("posthog-js");
  posthog.init(token, {
    api_host: host || "https://us.i.posthog.com",
    defaults: "2026-08-30",
    capture_pageview: "history_change",
    capture_pageleave: true,
    autocapture: isPortal ? false : { dom_event_allowlist: ["click"], capture_value_css_selector_allowlist: [] },
    mask_all_element_attributes: true,
    mask_all_text: true,
    capture_heatmaps: !isPortal,
    capture_dead_clicks: !isPortal,
    rageclick: !isPortal,
    save_referrer: !isPortal,
    save_campaign_params: !isPortal,
    disable_surveys: isPortal,
    disable_product_tours: isPortal,
    disable_web_experiments: isPortal,
    disable_conversations: true,
    respect_dnt: true,
    disable_capture_url_hashes: true,
    mask_personal_data_properties: true,
    custom_personal_data_properties: ["c", "t", "token", "redirect_url", "__clerk_ticket"],
    enable_recording_console_log: false,
    capture_performance: { web_vitals: true, web_vitals_attribution: false, network_timing: !isPortal },
    session_recording: {
      maskAllInputs: true,
      maskInputFn: () => "",
      maskTextSelector: "*",
      maskTextFn: maskReplayText,
      maskAllElementAttributes: false,
      maskAttributeFn: maskReplayAttribute,
      // Un archivo, una foto, un gráfico o un iframe puede revelar datos sin mostrar texto.
      blockSelector: 'img, picture, video, audio, canvas, svg, iframe, object, embed, script, select, input[type="file"], input[type="checkbox"], input[type="radio"]',
      captureCanvas: { recordCanvas: false },
      recordCrossOriginIframes: false,
      captureJsonLd: false,
      recordHeaders: false,
      recordBody: false,
      maskCapturedNetworkRequestFn: (request) => {
        if (isPortal && (request.method || request.entryType)) return null;
        const name = replayUrl(request.name, window.location.origin);
        return name ? { ...request, name } : null;
      },
    },
    person_profiles: "never",
    capture_exceptions: true,
    loaded: (sdk) => {
      // Las sesiones anteriores guardaban como identificador el ID numérico del portal.
      if (/^\d+$/.test(sdk.get_distinct_id())) sdk.reset(true);
    },
    before_send: (event) => sanitizePostHogEvent(event, window.location.href),
    debug: process.env.NODE_ENV === "development",
  });
}

// El portal necesita la analítica desde el ingreso. En el sitio no competir con la foto del hero ni la hidratación.
if (token && navigator.doNotTrack !== "1") {
  const start = () => void initialize(token).catch(() => console.warn("No se pudo iniciar la analítica"));
  if (isPortal || document.readyState === "complete") start();
  else window.addEventListener("load", start, { once: true });
}
