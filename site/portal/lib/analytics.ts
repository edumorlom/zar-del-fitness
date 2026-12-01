import posthog from "posthog-js";
import type { FormState } from "./form.ts";

export const portalAnalytics = () => posthog.__loaded ? posthog : undefined;

export async function trackFormResult(
  response: Promise<FormState>,
  event: string | undefined,
  eventOnSubmit: boolean,
  capture: (event: string) => void = (name) => portalAnalytics()?.capture(name),
): Promise<FormState> {
  const result = await response;
  if (event && result?.error) capture(`${event}_rejected`);
  else if (event && !eventOnSubmit && result?.ok) capture(event);
  return result;
}
