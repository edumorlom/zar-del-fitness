import type { CaptureResult } from "posthog-js";
import { isPortalPath } from "./portal-path.ts";
import { replayUrl } from "./replay-url.ts";

const URL_PROPERTIES = [
  "$current_url", "$initial_current_url", "$session_entry_url", "$session_entry_referrer",
  "$referrer", "$initial_referrer", "$external_click_url", "$prev_pageview_pathname",
];

const WEB_VITALS = ["CLS", "FCP", "INP", "LCP", "TTFB"];

const ERROR_TYPES = new Set([
  "Error", "TypeError", "RangeError", "ReferenceError", "SyntaxError", "URIError", "EvalError",
  "AggregateError", "AbortError", "ChunkLoadError", "NetworkError", "TimeoutError",
]);

export function safeErrorType(type: unknown) {
  return typeof type === "string" && ERROR_TYPES.has(type) ? type : "Error";
}

function safeBrowserFrame(value: unknown, origin: string) {
  if (!value || typeof value !== "object") return null;
  const { filename, function: name, lineno, colno, chunk_id } = value as Record<string, unknown>;
  if (typeof filename !== "string") return null;
  const url = replayUrl(filename, origin);
  if (!url || !url.startsWith(`${origin}/_next/static/`)) return null;
  return {
    platform: "web:javascript",
    filename: url,
    function: typeof name === "string" && /^[\w.$<>]{1,100}$/.test(name) ? name : undefined,
    lineno: typeof lineno === "number" ? lineno : undefined,
    colno: typeof colno === "number" ? colno : undefined,
    chunk_id: typeof chunk_id === "string" && /^[\w-]{1,100}$/.test(chunk_id) ? chunk_id : undefined,
    in_app: true,
  };
}

export function sanitizePostHogEvent(event: CaptureResult, currentUrl: string): CaptureResult | null {
  const { origin, pathname } = new URL(currentUrl);
  const portal = isPortalPath(pathname);
  const properties = { ...event.properties };
  for (const key of URL_PROPERTIES) {
    if (typeof properties[key] === "string") {
      const url = replayUrl(properties[key], origin);
      properties[key] = key.endsWith("pathname") && url ? new URL(url).pathname : url;
    }
  }
  if (typeof properties.$pathname === "string") {
    const url = replayUrl(properties.$pathname, origin);
    properties.$pathname = url ? new URL(url).pathname : undefined;
  }

  if (portal) {
    // Titles, search queries and old person properties can include a client's details.
    delete properties.$title;
    delete properties.$prev_pageview_name;
    delete properties.$search_keyword;
    delete properties.$set;
    delete properties.$set_once;
    properties.$geoip_disable = true;
    properties.$process_person_profile = false;
  }

  if (event.event === "$web_vitals") {
    for (const metric of WEB_VITALS) {
      const property = `$web_vitals_${metric}_event`;
      const data = properties[property];
      if (!data || typeof data !== "object") continue;
      const { $current_url: url, navigationURL, ...measurement } = data;
      delete measurement.attribution;
      properties[property] = {
        ...measurement,
        $current_url: typeof url === "string" ? replayUrl(url, origin) : undefined,
        navigationURL: typeof navigationURL === "string" ? replayUrl(navigationURL, origin) : undefined,
      };
    }
  }

  if (event.event === "$exception") {
    const exceptions: unknown[] = Array.isArray(properties.$exception_list) ? properties.$exception_list : [];
    if (!exceptions.length) return null;
    properties.$exception_list = exceptions.map((exception) => {
      const err = (exception ?? {}) as { type?: unknown; stacktrace?: { frames?: unknown[] }; mechanism?: { handled?: boolean } };
      const rawFrames = err.stacktrace?.frames;
      const frames = Array.isArray(rawFrames) ? rawFrames.map((frame) => safeBrowserFrame(frame, origin)).filter(Boolean) : [];
      return {
        type: safeErrorType(err.type),
        value: "Browser exception",
        mechanism: { handled: err.mechanism?.handled === true },
        stacktrace: { type: "raw", frames },
      };
    });
    delete properties.$exception_message;
    delete properties.$exception_stack_trace_raw;
    delete properties.$exception_steps;
    delete properties.$exception_personURL;
    delete properties.$sentry_exception;
    properties.surface = portal ? "portal" : "website";
  }

  return portal ? { uuid: event.uuid, event: event.event, timestamp: event.timestamp, properties } : { ...event, properties };
}
