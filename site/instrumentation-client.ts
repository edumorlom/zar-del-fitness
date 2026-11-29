import { isPortalPath } from "@/lib/portal-path";
import posthog from "posthog-js";

const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;
const isPortal = isPortalPath(window.location.pathname);

// Los eventos explícitos del portal requieren que también se configure el host.
if (token && (host || !isPortal)) {
  posthog.init(token, {
    api_host: host || "https://us.i.posthog.com",
    defaults: "2026-08-30",
    capture_pageview: isPortal ? false : "history_change",
    capture_pageleave: !isPortal,
    autocapture: false,
    disable_session_recording: true,
    person_profiles: "identified_only",
    capture_exceptions: true,
    debug: process.env.NODE_ENV === "development",
  });
}
