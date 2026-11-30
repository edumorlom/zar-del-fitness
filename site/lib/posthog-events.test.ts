import assert from "node:assert/strict";
import test from "node:test";
import type { CaptureResult } from "posthog-js";
import { sanitizePostHogEvent } from "./posthog-events.ts";

const origin = "https://gym.example";
const portalUrl = `${origin}/portal/clientes/123/evaluaciones/456?token=private#details`;

function event(name: string, properties: CaptureResult["properties"]): CaptureResult {
  return { uuid: "test", event: name, properties };
}

test("redacts client URLs, page titles and profile properties from portal events", () => {
  const raw = event("$pageview", {
    $current_url: portalUrl,
    $pathname: "/portal/clientes/123/evaluaciones/456",
    $title: "Nombre del cliente",
    $referrer: `${origin}/portal/ingresar/ticket?token=private`,
    $session_id: "anonymous-session",
    $set_once: { name: "Nombre del cliente" },
  });
  raw.$set = { email: "client@example.test" };

  const data = sanitizePostHogEvent(raw, portalUrl);
  const path = "/portal/clientes/:id/evaluaciones/:id";

  assert.deepEqual(data?.properties, {
    $current_url: origin + path,
    $pathname: path,
    $referrer: `${origin}/portal/ingresar`,
    $session_id: "anonymous-session",
    $geoip_disable: true,
    $process_person_profile: false,
  });
  assert.equal(data?.$set, undefined);
});

test("keeps only safe stack frames and generic messages for browser exceptions", () => {
  const data = sanitizePostHogEvent(event("$exception", {
    $exception_list: [{
      type: "TypeError",
      value: "form value",
      stacktrace: { frames: [
        { filename: `${origin}/_next/static/chunks/main.js?t=private`, lineno: 12, colno: 21, vars: { client: "private" } },
        { filename: portalUrl, lineno: 2 },
        { filename: "https://external.example/page?name=private", lineno: 3 },
      ] },
    }],
    $exception_steps: ["private"],
  }), portalUrl);

  assert.equal(data?.properties.surface, "portal");
  assert.equal(data?.properties.$exception_list[0].value, "Browser exception");
  assert.equal(data?.properties.$exception_list[0].stacktrace.frames.length, 1);
  assert.equal(data?.properties.$exception_list[0].stacktrace.frames[0].filename, `${origin}/_next/static/chunks/main.js`);
  assert.doesNotMatch(JSON.stringify(data), /private|form value/);
});

test("redacts URLs inside Web Vitals measurements while keeping the measurements", () => {
  const data = sanitizePostHogEvent(event("$web_vitals", {
    $web_vitals_LCP_event: {
      value: 1200,
      $current_url: portalUrl,
      navigationURL: portalUrl,
      attribution: { target: "private" },
    },
  }), portalUrl);

  assert.deepEqual(data?.properties.$web_vitals_LCP_event, {
    value: 1200,
    $current_url: `${origin}/portal/clientes/:id/evaluaciones/:id`,
    navigationURL: `${origin}/portal/clientes/:id/evaluaciones/:id`,
  });
});
